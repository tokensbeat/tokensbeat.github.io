// @vitest-environment node
import { describe, expect, it } from "vitest";
import { checkMembers, HEADER_VALUE, MAX_FILES, MAX_SITE_BYTES, MIN_SITE_BYTES, pageHeaders, releaseText, TAG } from "./release-pack.mjs";

const CSP = "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com 'sha256-AbC+/9='; connect-src 'self' https://api.tokensbeat.com";
const page = (csp = CSP, referrer = "strict-origin-when-cross-origin") =>
  `<head><meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />\n    <meta name="referrer" content="${referrer}" /></head>`;
const COMMIT = "bf694b775a0a975512a33193e0148008a0738674";

describe("the release archive's headers", () => {
  it("are the policy and the referrer policy every page carries", () => {
    expect(pageHeaders(new Map([["index.html", page()], ["zh/index.html", page()], ["404.html", page()]]))).toEqual({ csp: CSP, referrer: "strict-origin-when-cross-origin" });
  });

  it("refuse a page with other headers, none, or two", () => {
    expect(() => pageHeaders(new Map([["index.html", page()], ["404.html", page(`${CSP}; img-src *`)]]))).toThrow(/404.html carries other headers than index.html/);
    expect(() => pageHeaders(new Map([["index.html", page()], ["zh/index.html", page(CSP, "no-referrer")]]))).toThrow(/other headers/);
    expect(() => pageHeaders(new Map([["index.html", "<head></head>"]]))).toThrow(/0 policies/);
    expect(() => pageHeaders(new Map([["index.html", page() + page()]]))).toThrow(/2 policies/);
    expect(() => pageHeaders(new Map())).toThrow(/no pages/);
  });

  it("refuse what nginx would read as more than a value (the host writes them between double quotes)", () => {
    for (const bad of ['a"b', "a\\b", "a$b", "a{b", "a}b", "a\nb", ""]) expect(HEADER_VALUE.test(bad), bad).toBe(false);
    expect(() => pageHeaders(new Map([["index.html", page("default-src 'self' $host")]]))).toThrow(/a character the host does not take/);
  });
});

describe("release.txt", () => {
  it("names the tag, the commit, the time and both headers", () => {
    expect(releaseText({ tag: "site-20261211T093000Z-bf694b7", commit: COMMIT, builtAt: "2026-12-11T09:30:00Z", csp: CSP, referrer: "strict-origin-when-cross-origin" })).toBe(
      `tag=site-20261211T093000Z-bf694b7\ncommit=${COMMIT}\nbuilt_at=2026-12-11T09:30:00Z\ncsp=${CSP}\nreferrer=strict-origin-when-cross-origin\n`,
    );
  });

  it("refuses a tag of another shape or of another commit", () => {
    const r = { commit: COMMIT, builtAt: "x", csp: CSP, referrer: "r" };
    expect(() => releaseText({ ...r, tag: "v1.0.0" })).toThrow(/is not site-/);
    expect(() => releaseText({ ...r, tag: "site-20261211T093000Z-0000000" })).toThrow(/is not of commit/);
    expect(() => releaseText({ ...r, tag: "site-20261211T093000Z-bf694b7", commit: "bf694b7" })).toThrow(/not a full sha/);
    expect(TAG.test("site-20261211T093000Z-bf694b7")).toBe(true);
  });
});

describe("what the host takes", () => {
  const file = (/** @type {string} */ name, size = 10) => ({ name, kind: /** @type {const} */ ("file"), size });
  it("is files and folders with plain names", () => {
    expect(() => checkMembers([{ name: "assets", kind: "dir", size: 0 }, file("assets/index-B2x_Ab-9.js", MIN_SITE_BYTES), file("zh/docs/codex/index.html"), file("og/home.png")])).not.toThrow();
  });

  it("refuses a link, a name the host refuses, too many entries, too many bytes or too few", () => {
    expect(() => checkMembers([{ name: "passwd.txt", kind: "other", size: 0 }])).toThrow(/neither a file nor a folder/);
    for (const name of ["a b.html", "x/../y", "é.html", "a\nb"]) expect(() => checkMembers([file(name)]), name).toThrow(/refuses the name/);
    expect(() => checkMembers(Array.from({ length: MAX_FILES }, (_, i) => file(`f${i}`)))).toThrow(/entries/);
    expect(() => checkMembers([file("big.bin", MAX_SITE_BYTES + 1)])).toThrow(/bytes/);
    expect(() => checkMembers([file("index.html", MIN_SITE_BYTES - 1)])).toThrow(/bytes/);
  });
});
