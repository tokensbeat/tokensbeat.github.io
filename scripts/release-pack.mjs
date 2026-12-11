#!/usr/bin/env node
/**
 * Packs a checked build (dist/, with its status.json) into the archive the Singapore host serves
 * (.github/workflows/release.yml publishes it as a GitHub Release; deploy/singapore/home-release installs it):
 *
 *   <out>/home.tar.gz          site/          the build, as it is
 *                              release.txt    tag=, commit=, built_at=, and the two headers every page carries in its
 *                                             head, which the host also sends as HTTP headers: csp= (the
 *                                             Content-Security-Policy) and referrer= (the Referrer-Policy)
 *   <out>/home.tar.gz.sha256   its sha256, as sha256sum writes it
 *
 * The headers are read from the pages themselves (scripts/prerender.mjs writes the same policy into every page), so
 * the host's headers follow whatever the build carries; the pack fails when two pages carry different ones.
 *
 *   node scripts/release-pack.mjs --dist dist --out release --tag site-<UTC time>-<sha7> --commit <sha>
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

/** A release's tag: when it was built (UTC) and the commit it was built from. The host checks the same shape. */
export const TAG = /^site-[0-9]{8}T[0-9]{6}Z-[0-9a-f]{7}$/;
/**
 * The characters a header value may hold. The host writes the values into nginx's configuration between double
 * quotes, so quotes, backslashes, "$" (a variable), braces and line breaks are refused here and there.
 */
export const HEADER_VALUE = /^[A-Za-z0-9 ;:'/.+=_*-]+$/;

/** What the host unpacks (deploy/singapore/home-release checks the same): files and folders, at most this many. */
export const MAX_FILES = 20000;
export const MAX_SITE_BYTES = 600 * 1024 * 1024;
export const MIN_SITE_BYTES = 100 * 1024;
export const MAX_ARCHIVE_BYTES = 200 * 1024 * 1024;
const NAME_PART = /^[A-Za-z0-9._@+-]+$/;

const CSP_META = /<meta http-equiv="Content-Security-Policy" content="([^"]*)" \/>/g;
const REFERRER_META = /<meta name="referrer" content="([^"]*)" \/>/g;

/**
 * The policy and the referrer policy the pages carry: the same in every page, else an error naming one that differs.
 * @param {Map<string, string>} pages file name -> HTML
 * @returns {{ csp: string; referrer: string }}
 */
export function pageHeaders(pages) {
  /** @type {{ csp: string; referrer: string } | null} */
  let first = null;
  let firstName = "";
  for (const [name, html] of pages) {
    const csp = [...html.matchAll(CSP_META)].map((m) => m[1]);
    const referrer = [...html.matchAll(REFERRER_META)].map((m) => m[1]);
    if (csp.length !== 1 || referrer.length !== 1) throw new Error(`release-pack: ${name} carries ${csp.length} policies and ${referrer.length} referrer policies, not one of each`);
    const these = { csp: csp[0], referrer: referrer[0] };
    for (const [key, value] of Object.entries(these)) {
      if (!HEADER_VALUE.test(value)) throw new Error(`release-pack: ${name}: its ${key} has a character the host does not take: ${value}`);
    }
    if (!first) {
      first = these;
      firstName = name;
    } else if (these.csp !== first.csp || these.referrer !== first.referrer) {
      throw new Error(`release-pack: ${name} carries other headers than ${firstName}`);
    }
  }
  if (!first) throw new Error("release-pack: the build has no pages");
  return first;
}

/**
 * release.txt: one key=value a line.
 * @param {{ tag: string; commit: string; builtAt: string; csp: string; referrer: string }} r
 */
export function releaseText(r) {
  if (!TAG.test(r.tag)) throw new Error(`release-pack: the tag ${r.tag} is not site-<yyyymmddThhmmssZ>-<sha7>`);
  if (!/^[0-9a-f]{40}$/.test(r.commit)) throw new Error(`release-pack: the commit ${r.commit} is not a full sha`);
  if (!r.tag.endsWith(`-${r.commit.slice(0, 7)}`)) throw new Error(`release-pack: the tag ${r.tag} is not of commit ${r.commit}`);
  return `tag=${r.tag}\ncommit=${r.commit}\nbuilt_at=${r.builtAt}\ncsp=${r.csp}\nreferrer=${r.referrer}\n`;
}

/**
 * The build as the host will take it, else an error: only files and folders (no link), each name of letters, digits
 * and ._@+- (never "." or ".."), at most MAX_FILES entries, from MIN_SITE_BYTES to MAX_SITE_BYTES, so a build the host
 * would refuse is never published.
 * @param {{ name: string; kind: "file" | "dir" | "other"; size: number }[]} entries names relative to the build, with "/"
 */
export function checkMembers(entries) {
  // The host counts release.txt and site/ too.
  if (entries.length + 2 > MAX_FILES) throw new Error(`release-pack: the build has ${entries.length} entries (the host takes ${MAX_FILES - 2})`);
  let bytes = 0;
  for (const e of entries) {
    if (e.kind === "other") throw new Error(`release-pack: ${e.name} is neither a file nor a folder (a link?): the host takes files and folders only`);
    if (!e.name.split("/").every((part) => NAME_PART.test(part) && part !== "." && part !== "..")) throw new Error(`release-pack: the host refuses the name ${e.name}`);
    bytes += e.size;
  }
  if (bytes > MAX_SITE_BYTES || bytes < MIN_SITE_BYTES) throw new Error(`release-pack: the build is ${bytes} bytes (the host takes ${MIN_SITE_BYTES} to ${MAX_SITE_BYTES})`);
}

/** @param {string} dir every file, folder and other entry under `dir`, relative, with "/", by name */
function entriesUnder(dir) {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .map((e) => {
      const full = path.join(e.parentPath, e.name);
      /** @type {"file" | "dir" | "other"} */
      const kind = e.isFile() ? "file" : e.isDirectory() ? "dir" : "other";
      return { name: path.relative(dir, full).split(path.sep).join("/"), kind, size: kind === "file" ? statSync(full).size : 0 };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  /** @param {string} name */
  const opt = (name) => {
    const i = args.indexOf(`--${name}`);
    const value = i >= 0 ? args[i + 1] : undefined;
    if (!value) throw new Error(`release-pack: --${name} is required`);
    return value;
  };
  const dist = path.resolve(opt("dist"));
  const out = path.resolve(opt("out"));
  const tag = opt("tag");
  const commit = opt("commit");

  const entries = entriesUnder(dist);
  checkMembers(entries);
  const all = entries.filter((e) => e.kind === "file").map((e) => e.name);
  for (const f of ["index.html", "404.html"]) if (!all.includes(f) || statSync(path.join(dist, f)).size === 0) throw new Error(`release-pack: the build has no ${f}`);
  const pages = new Map(all.filter((f) => f.endsWith(".html")).map((f) => [f, readFileSync(path.join(dist, f), "utf8")]));
  const { csp, referrer } = pageHeaders(pages);
  const text = releaseText({ tag, commit, builtAt: new Date().toISOString().replace(/\.\d+Z$/, "Z"), csp, referrer });

  // release.txt from a staging folder, the build as site/ (its "./" renamed), in name order with neutral owners. The
  // files keep the build's times: nginx's ETag is the time and the size, so a file whose bytes change (status.json on
  // every six-hourly build) must get a new time too.
  const stage = path.join(out, "stage");
  rmSync(stage, { recursive: true, force: true });
  mkdirSync(stage, { recursive: true });
  writeFileSync(path.join(stage, "release.txt"), text);
  const archive = path.join(out, "home.tar.gz");
  const tar = spawnSync("tar", ["--sort=name", "--owner=0", "--group=0", "--numeric-owner", "--hard-dereference", "--transform", "s,^\\.,site,", "-czf", archive, "-C", stage, "release.txt", "-C", dist, "."], { stdio: "inherit" });
  if (tar.status !== 0) throw new Error(`release-pack: tar exited ${tar.status}`);
  rmSync(stage, { recursive: true, force: true });
  const size = statSync(archive).size;
  if (size > MAX_ARCHIVE_BYTES) throw new Error(`release-pack: home.tar.gz is ${size} bytes (the host fetches at most ${MAX_ARCHIVE_BYTES})`);
  const sha = createHash("sha256").update(readFileSync(archive)).digest("hex");
  writeFileSync(`${archive}.sha256`, `${sha}  home.tar.gz\n`);
  console.log(`release-pack: ${tag}: ${all.length} files, ${pages.size} pages, ${statSync(archive).size} bytes, sha256 ${sha}`);
}
