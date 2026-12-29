/**
 * What the site is built from (src/home/facts.ts Facts): the public price list, for the names of the supported models
 * and what opens the top ones, and the address and size of Aha Work's installer and of Aha's Android app. A build reads
 * them now; when an answer can't be had, or the page can't be made from it, the build takes the last good ones: those the
 * published site was built from (it carries them as /facts.json), else the ones in the repository (src/home/facts.json).
 * A build that had to fall back says why, on GitHub as a warning on the run; so does one whose list says nothing of the
 * top models, which then takes only that from the repository. Nothing is ever filled in.
 *
 *   HOME_FACTS=saved    takes the repository's, without asking anybody (a build that is the same every time)
 *   node scripts/facts.mjs    reads them now and writes src/home/facts.json (to commit)
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** @typedef {{ read: string; windows: { url: string; size: number }; android: { url: string; size: number }; groups: unknown[]; top_models: unknown }} Facts */

const SAVED = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "home", "facts.json");
const LIST = "https://api.tokensbeat.com/api/v1/model-plaza/prices";
const WINDOWS = "https://dl.tokensbeat.com/aha-work/win/latest.yml";
const ANDROID = "https://dl.tokensbeat.com/latest-android.json";

/** The repository's. @returns {Promise<Facts>} */
const saved = async () => JSON.parse(await readFile(SAVED, "utf8"));

/** @param {string} url */
async function get(url) {
  const answer = await fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(20_000) });
  if (!answer.ok) throw new Error(`${url} answered ${answer.status}`);
  return answer;
}

/** @param {string} url @returns {Promise<any>} */
const json = async (url) => (await get(url)).json();

/** The facts as they are now. @returns {Promise<Facts>} */
async function readNow() {
  const [list, windows, android] = await Promise.all([json(LIST), get(WINDOWS).then((r) => r.text()), json(ANDROID)]);
  // latest.yml, as the installer's own updater reads it: the file's name beside it, and its size.
  const file = /^\s*- url: (\S+)$/m.exec(windows)?.[1];
  const size = Number(/^\s+size: (\d+)$/m.exec(windows)?.[1]);
  if (!file || !size) throw new Error(`${WINDOWS} names no installer`);
  return {
    read: new Date().toISOString().replace(/:\d\d\.\d+Z$/, "Z"),
    windows: { url: new URL(file, WINDOWS).href, size },
    android: { url: android.url, size: android.size },
    groups: list.data.groups,
    top_models: list.data.top_models,
  };
}

/** @param {string} message */
function warn(message) {
  if (process.env.GITHUB_ACTIONS) console.log(`::warning title=The home page's models::${message}`);
  else console.warn(`facts: ${message}`);
}

/** The facts with what opens the top models, which a list may not say. @param {string} name @param {Facts} facts @returns {Promise<Facts>} */
async function whole(name, facts) {
  if (facts.top_models) return facts;
  warn(`${name}: doesn't say what opens the top models, so that is the repository's`);
  return { ...facts, top_models: (await saved()).top_models };
}

/**
 * The newest facts the page can be made from: `make` makes it, and throws when it can't.
 * @param {{ site: string; make: (facts: Facts) => void }} options
 * @returns {Promise<Facts>}
 */
export async function goodFacts({ site, make }) {
  /** @type {[string, () => Promise<Facts>][]} */
  const sources = [
    ["the price list as it is now", readNow],
    ["the published site's", () => json(`${site}/facts.json`)],
    ["the repository's", saved],
  ];
  for (const [name, read] of process.env.HOME_FACTS === "saved" ? sources.slice(2) : sources) {
    try {
      const facts = await whole(name, await read());
      make(facts);
      console.log(`facts: ${name}, read ${facts.read}`);
      return facts;
    } catch (error) {
      warn(`${name}: can't be used (${error instanceof Error ? error.message : error})`);
    }
  }
  throw new Error("facts: the home page can't be made from any price list");
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await writeFile(SAVED, `${JSON.stringify(await whole("the price list", await readNow()), null, 1)}\n`);
  console.log(`wrote ${path.relative(process.cwd(), SAVED)}`);
}
