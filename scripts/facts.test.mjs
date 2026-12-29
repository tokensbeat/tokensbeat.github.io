// @vitest-environment node
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { goodFacts } from "./facts.mjs";

const SAVED = JSON.parse(readFileSync(new URL("../src/home/facts.json", import.meta.url), "utf8"));
const PUBLISHED = { ...SAVED, read: "2026-12-21T06:00Z" };
const LIST = "https://api.tokensbeat.com/api/v1/model-plaza/prices";
const SITE = "https://site.example";

/** What each address answers; an address that isn't there answers 526, as an origin without a server does. @type {Record<string, unknown>} */
let web = {};
beforeEach(() => {
  web = {
    [LIST]: { code: 0, data: { groups: SAVED.groups, top_models: { ...SAVED.top_models, balance_usd: 40 } } },
    "https://dl.tokensbeat.com/aha-work/win/latest.yml": "version: 9.9.9\nfiles:\n  - url: aha-work-9.9.9-windows-x64-setup.exe\n    sha512: x\n    size: 123456789\npath: aha-work-9.9.9-windows-x64-setup.exe\n",
    "https://dl.tokensbeat.com/latest-android.json": { version: "9.9.9", url: "https://dl.tokensbeat.com/Aha-9.9.9-android.apk", size: 70000000 },
    [`${SITE}/facts.json`]: PUBLISHED,
  };
  vi.stubGlobal("fetch", async (/** @type {string} */ url) => {
    const body = web[url];
    if (body === undefined) return new Response("", { status: 526 });
    return typeof body === "string" ? new Response(body) : Response.json(body);
  });
  vi.stubEnv("HOME_FACTS", "");
  vi.stubEnv("GITHUB_ACTIONS", "");
  vi.spyOn(console, "log").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

/** Makes a page from any list that has groups. @param {{ groups: unknown }} facts */
const make = ({ groups }) => {
  if (!Array.isArray(groups) || !groups.length) throw new Error("no prices");
};

describe("the facts the home page is built from", () => {
  it("are read now: the price list, and the newest downloads", async () => {
    const facts = await goodFacts({ site: SITE, make });
    expect(facts.groups).toEqual(SAVED.groups);
    expect(facts.top_models).toEqual({ ...SAVED.top_models, balance_usd: 40 });
    expect(facts.windows).toEqual({ url: "https://dl.tokensbeat.com/aha-work/win/aha-work-9.9.9-windows-x64-setup.exe", size: 123456789 });
    expect(facts.android).toEqual({ url: "https://dl.tokensbeat.com/Aha-9.9.9-android.apk", size: 70000000 });
    expect(facts.read).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\dZ$/);
    expect(console.warn).not.toHaveBeenCalled();
  });

  it.each([
    ["the list can't be read", () => delete web[LIST]],
    ["the list is empty", () => (web[LIST] = { code: 0, data: { groups: [], top_models: SAVED.top_models } })],
    ["the list is closed", () => (web[LIST] = { code: 403, message: "closed" })],
    ["a download feed names nothing", () => (web["https://dl.tokensbeat.com/aha-work/win/latest.yml"] = "version: 1\n")],
  ])("are the published site's when %s, with the day they were read, and the build says so", async (_, change) => {
    change();
    expect(await goodFacts({ site: SITE, make })).toEqual(PUBLISHED);
    expect(console.warn).toHaveBeenCalledTimes(1);
  });

  it("take only what opens the top models from the repository when the list doesn't say it, and the build says so", async () => {
    web[LIST] = { code: 0, data: { groups: SAVED.groups } };
    const facts = await goodFacts({ site: SITE, make });
    expect(facts.top_models).toEqual(SAVED.top_models);
    expect(facts.windows.size).toBe(123456789);
    expect(console.warn).toHaveBeenCalledTimes(1);
  });

  it("take only that from the repository, too, when the published site's have to do and don't say it", async () => {
    delete web[LIST];
    web[`${SITE}/facts.json`] = { ...PUBLISHED, top_models: undefined };
    expect(await goodFacts({ site: SITE, make })).toEqual(PUBLISHED);
    expect(console.warn).toHaveBeenCalledTimes(2);
  });

  it("are the repository's when the published site has none either", async () => {
    web = {};
    expect(await goodFacts({ site: SITE, make })).toEqual(SAVED);
    expect(console.warn).toHaveBeenCalledTimes(2);
  });

  it("are a warning on the run when GitHub builds", async () => {
    vi.stubEnv("GITHUB_ACTIONS", "true");
    delete web[LIST];
    await goodFacts({ site: SITE, make });
    expect(console.log).toHaveBeenCalledWith(expect.stringMatching(/^::warning title=[^:]*::the price list as it is now: can't be used \(.*526\)$/));
  });

  it("are never made up: without any usable ones the build fails", async () => {
    await expect(goodFacts({ site: SITE, make: () => { throw new Error("no page"); } })).rejects.toThrow(/any price list/);
  });

  it("ask nobody with HOME_FACTS=saved", async () => {
    vi.stubEnv("HOME_FACTS", "saved");
    vi.stubGlobal("fetch", () => {
      throw new Error("asked");
    });
    expect(await goodFacts({ site: SITE, make })).toEqual(SAVED);
  });
});
