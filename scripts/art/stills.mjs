#!/usr/bin/env node
/**
 * Photographs the sky of the built home page, once the sky or the first screen has changed:
 *   src/home/img/still-<light|dark>-<wide|tall>.webp   for visitors without scripts, or whose computer draws too slowly
 *   public/og/home.jpg, home-zh.jpg                    the picture a link to the site shows
 * The page is read from dist/ at its own address; nothing is asked from outside. Build again afterwards.
 *
 *   npm run build && node scripts/art/stills.mjs [folder]     into the two places above, or all into the folder
 *   CHROME=/path/to/chrome                                    another browser than the installed Google Chrome
 *   needs ffmpeg
 */
/// <reference lib="dom" />
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "../..");
const to = (/** @type {string} */ folder) => path.resolve(process.argv[2] ?? path.join(ROOT, folder));
const SITE = /<link rel="canonical" href="(https:\/\/[^/"]+)\/"/.exec(readFileSync(path.join(ROOT, "dist/index.html"), "utf8"))?.[1];
if (!SITE) throw new Error("dist/ has no home page: build first");
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" }), args: ["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"] });

/** The page draws in software only when told to: on a visitor's computer it would be too slow. */
function anyGraphics() {
  const get = HTMLCanvasElement.prototype.getContext;
  // @ts-expect-error: every kind of context passes through one function.
  HTMLCanvasElement.prototype.getContext = function (kind, options) {
    if (options) delete options.failIfMajorPerformanceCaveat;
    return get.call(this, kind, options);
  };
}

/** @param {string} at @param {[number, number, number]} size and the pixels to a point @param {"light" | "dark"} colorScheme @param {string} css @param {string[]} how ffmpeg's options @param {string} file @param {string} [part] of the page; else what the window shows */
async function take(at, [width, height, deviceScaleFactor], colorScheme, css, how, file, part) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor, colorScheme, reducedMotion: "reduce", isMobile: width < 500, bypassCSP: true });
  await context.addInitScript(anyGraphics);
  await context.route("**/*", (route) => {
    const { origin, pathname } = new URL(route.request().url());
    return origin === SITE ? route.fulfill({ path: path.join(ROOT, "dist", pathname, pathname.endsWith("/") ? "index.html" : "") }) : route.abort();
  });
  const page = await context.newPage();
  await page.goto(SITE + at);
  await page.addStyleTag({ content: css });
  await page.locator("#art.lit").waitFor();
  await page.waitForTimeout(900);
  mkdirSync(path.dirname(file), { recursive: true });
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", "-", ...how, file], { input: await (part ? page.locator(part) : page).screenshot() });
  console.log(path.relative(process.cwd(), file));
  await context.close();
}

for (const light of /** @type {const} */ (["light", "dark"])) {
  for (const [shape, size] of /** @type {[string, [number, number, number]][]} */ ([["wide", [1600, 1000, 1.25]], ["tall", [390, 844, 2]]])) {
    await take("/", size, light, ".row::before, .row::after { display: none }", ["-c:v", "libwebp", "-quality", "62", "-compression_level", "6"], path.join(to("src/home/img"), `still-${light}-${shape}.webp`), "#art");
  }
}
for (const [at, name] of [["/", "home"], ["/zh/", "home-zh"]]) {
  await take(at, [1200, 630, 1], "light", ".top { visibility: hidden; height: 0; padding: 0 } :root { --head: 0px }", ["-q:v", "3"], path.join(to("public/og"), `${name}.jpg`));
}
await browser.close();
