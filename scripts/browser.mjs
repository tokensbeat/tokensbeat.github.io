#!/usr/bin/env node
/**
 * Opens a build (dist/) in a real Chrome, as a visitor does:
 *   - every page, by day and at night, on a computer and on a phone: no script error, nothing the page's own policy
 *     refuses, no request that leaves the site but the API's, nothing wider than the window, no words cut off, and the
 *     rules of axe-core (WCAG 2.2 AA and good practice). The home page and the letter's pages at more sizes, the
 *     letter's in each of their states;
 *   - what a visitor can do: turn the sky, switch day and night, walk through the tour, copy a request, follow the bar
 *     under the head, sign up for the letter. While sign-up is closed: the form asks for nothing and says so.
 * Nothing is asked from outside. The build is read from the disk at its own address, and the API answers with the prices
 * the build was made from.
 *
 *   node scripts/browser.mjs [--dist dist] [words…]    only the checks whose name has all the words
 *   CHROME=/path/to/chrome                             another browser than the installed Google Chrome
 */
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

/** @typedef {import("playwright-core").Page} Page */
/** @typedef {[number, number]} Size */
/**
 * @typedef {object} Visit
 * @property {string} at      the address the visit begins at; "" for a check that goes there itself
 * @property {Size} [size]
 * @property {boolean} [drawn]  the sky is drawn; otherwise this browser has no graphics
 * @property {import("playwright-core").BrowserContextOptions} [as]  who comes: by night, with a finger, without scripts
 */
/** @typedef {{ page: Page; wrong: string[]; asked: string[] }} Open */

const args = process.argv.slice(2);
const given = args.indexOf("--dist");
const DIST = path.resolve(given >= 0 ? (args.splice(given, 2)[1] ?? "") : path.join(path.dirname(fileURLToPath(import.meta.url)), "../dist"));
const read = (/** @type {string} */ file) => readFileSync(path.join(DIST, file), "utf8");
const HOME = read("index.html");
const SITE = /<link rel="canonical" href="(https:\/\/[^/"]+)\/"/.exec(HOME)?.[1] ?? "";
assert.ok(SITE, `no home page of a site in ${DIST}`);

/** Where the letter's form sends; "" while sign-up is closed. */
const LETTER = /<form[^>]* data-post="([^"]+)"/.exec(HOME)?.[1] ?? "";
const API = {
  "/api/v1/model-plaza/prices": { code: 0, data: { groups: JSON.parse(read("facts.json")).groups } },
  "/api/v1/settings/public": { code: 0, data: { payment_enabled: true } },
  "/health": { status: "ok" },
};
const NOW = new Date().toISOString();
const STATUS = { version: 1, generated_at: NOW, probes: { api: { ok: true, status: 200, checked_at: NOW }, aha: { ok: true, status: 200, checked_at: NOW } } };
const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

/* ------------------------------------------------------------------ a visit */

const launch = (/** @type {string[]} */ flags) => chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" }), args: flags });
const plain = await launch([]);
const drawing = await launch(["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"]);
/** Looks at pictures for the checks below: a page without a policy. */
const eye = await plain.newPage();

/** What the site answers for an address, as GitHub Pages does. @param {string} pathname */
function answer(pathname) {
  const file = path.join(DIST, decodeURIComponent(pathname), pathname.endsWith("/") ? "index.html" : "");
  if (existsSync(file)) return { path: file };
  // The publishing workflow writes the status page's snapshot after this check.
  if (pathname === "/status.json") return { json: STATUS };
  return { path: path.join(DIST, "404.html"), status: 404 };
}

/** Before the page's own scripts: no graphics at all, as on many computers. */
function withoutGraphics() {
  const get = HTMLCanvasElement.prototype.getContext;
  // @ts-expect-error: every kind of context passes through one function.
  HTMLCanvasElement.prototype.getContext = function (kind, options) {
    return kind === "webgl2" ? null : get.call(this, kind, options);
  };
}
/** Or graphics in software, which the page refuses for a visitor's sake; and a count of the frames it asks for. */
function withGraphics() {
  const get = HTMLCanvasElement.prototype.getContext;
  // @ts-expect-error: as above.
  HTMLCanvasElement.prototype.getContext = function (kind, options) {
    if (options) delete options.failIfMajorPerformanceCaveat;
    return get.call(this, kind, options);
  };
  const ask = window.requestAnimationFrame;
  Object.assign(window, { framesDrawn: 0 });
  window.requestAnimationFrame = (draw) =>
    ask((time) => {
      // @ts-expect-error: the count just made.
      window.framesDrawn++;
      draw(time);
    });
}

/** @param {Visit} visit @returns {Promise<Open>} */
async function open({ at, size: [width, height] = [1440, 900], drawn = false, as }) {
  const context = await (drawn ? drawing : plain).newContext({ viewport: { width, height }, reducedMotion: "reduce", permissions: ["clipboard-read", "clipboard-write"], ...as });
  /** @type {string[]} */
  const wrong = [];
  /** @type {string[]} */
  const asked = [];
  await context.addInitScript(drawn ? withGraphics : withoutGraphics);
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === SITE) return route.fulfill(answer(url.pathname));
    if (url.pathname in API) return route.fulfill({ json: API[/** @type {keyof typeof API} */ (url.pathname)], headers: { "access-control-allow-origin": "*" } });
    wrong.push(`it asks outside: ${url.href}`);
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  // Every request, whoever answers it: "/assets/x.js", or "POST /x" for what isn't a plain read.
  page.on("request", (request) => {
    const { pathname, search } = new URL(request.url());
    asked.push(`${request.method() === "GET" ? "" : `${request.method()} `}${pathname}${search}`);
  });
  page.on("pageerror", (error) => wrong.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") wrong.push(message.text());
  });
  if (at) await page.goto(SITE + at);
  return { page, wrong, asked };
}

/* ------------------------------------------------------------------ the checks */

/** @type {{ name: string; visit: Visit; run: (open: Open) => Promise<unknown> }[]} */
const checks = [];
/** @param {string} name @param {Visit} visit @param {(open: Open) => Promise<unknown>} run */
const check = (name, visit, run) => checks.push({ name, visit, run });

const RULES = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
/** @param {Page} page */
async function axe(page) {
  await page.evaluate(AXE);
  const broken = await page.evaluate(async (runOnly) => {
    // @ts-expect-error: axe-core has just put itself there.
    const { violations } = await window.axe.run(document, { runOnly });
    return violations.flatMap((/** @type {any} */ v) => {
      // The price map draws a stop's name and its price as two texts, which this rule reads as one word; the stop's
      // spoken name begins with the drawn one.
      const nodes = v.nodes.filter((/** @type {any} */ n) => v.id !== "label-content-name-mismatch" || !document.querySelector(n.target.join(" "))?.matches(".s1-metro__station"));
      return nodes.length ? [`${v.id}: ${nodes.slice(0, 3).map((/** @type {any} */ n) => `${n.target.join(" ")} ${n.any[0]?.data?.contrastRatio ?? ""}`).join(" | ")}`] : [];
    });
  }, RULES);
  assert.deepEqual(broken, []);
}

/** Nothing runs over the side, no words are cut off. @param {Page} page */
async function fits(page) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(wide <= 0, `it runs ${wide} px over the side`);
  const cut = await page.evaluate(() =>
    [...document.querySelectorAll("h1, h2, h3, p, li, td, th, a, button, label, summary")]
      .filter((e) => e instanceof HTMLElement && e.offsetParent && e.clientWidth > 1 && e.scrollWidth > e.clientWidth + 1)
      .filter((e) => [...e.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim()))
      .filter((e) => getComputedStyle(e).display !== "inline" && !/auto|scroll/.test(getComputedStyle(e).overflowX) && !e.matches(".track"))
      .map((e) => `${e.tagName} ${e.className}: ${e.textContent?.trim().slice(0, 40)}`),
  );
  assert.deepEqual(cut, [], "words are cut off");
}

/** Scrolls through the page once, so that what loads late has loaded. @param {Page} page */
async function readThrough(page) {
  await page.waitForLoadState("networkidle");
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) {
      scrollTo({ top: y, behavior: "instant" });
      await new Promise((done) => setTimeout(done, 60));
    }
    scrollTo({ top: 0, behavior: "instant" });
  });
  await page.waitForLoadState("networkidle");
}

const PAGES = readdirSync(DIST, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".html"))
  .map((file) => (file === "404.html" ? "/no-such-page/" : `/${file.split(path.sep).join("/").replace(/index\.html$/, "")}`))
  .sort();
/** @type {Size[]} */
const MOST = [[1440, 900], [390, 844]];
/** @type {Size[]} */
const SMALL = [[1440, 900], [390, 844], [844, 390], [320, 640]];
/** @type {Size[]} */
const ALL = [[1440, 900], [1920, 1080], [2560, 1300], [1024, 768], [768, 1024], [390, 844], [844, 390], [320, 640]];

for (const at of PAGES) {
  const letter = at.includes("/letter/");
  const sizes = at === "/" || at === "/zh/" ? ALL : letter ? SMALL : MOST;
  for (const size of sizes) {
    for (const colorScheme of /** @type {const} */ (["light", "dark"])) {
      check(`page ${at} ${size.join("x")} ${colorScheme}`, { at, size, as: { colorScheme, hasTouch: size[0] < 900 } }, async ({ page, wrong }) => {
        await readThrough(page);
        assert.equal(await page.locator("html").getAttribute("data-theme"), colorScheme);
        for (const state of letter ? ["ask", "wait", "done", "old", "fail"] : [""]) {
          if (state) await page.locator("#slip").evaluate((slip, to) => (slip.dataset.state = to), state);
          assert.equal(await page.locator("h1:visible").count(), 1, `${state} has one title`);
          await fits(page);
          await axe(page);
        }
        // The answer itself is a 404 here, which the browser's console mentions.
        if (at === "/no-such-page/") wrong.splice(0, wrong.length, ...wrong.filter((line) => !/status of 404/.test(line)));
      });
    }
  }
}

/* ---- the sky */

/** @param {Page} page */
const skyShown = (page) => page.locator("#art.lit").waitFor();
/** @param {Page} page */
const turned = async (page) => Number(await page.locator("#art").getAttribute("aria-valuenow"));
/** @param {Page} page */
const framesDrawn = (page) => page.evaluate(() => /** @type {any} */ (window).framesDrawn);
/** The sky's pictures asked for, by name, in order. @param {string[]} asked */
const skies = (asked) => asked.flatMap((file) => /\/((?:sky|still)-[a-z-]+?)-[\w-]{8}\.webp$/.exec(file)?.[1] ?? []);
/** The opening's mean colour, red green blue. @param {Page} page */
async function colour(page) {
  const png = (await page.locator("#art").screenshot()).toString("base64");
  return eye.evaluate(async (data) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
    const small = new OffscreenCanvas(40, 20).getContext("2d");
    if (!small) throw new Error("no canvas");
    small.drawImage(image, 0, 0, 40, 20);
    const sum = [0, 0, 0];
    small.getImageData(0, 0, 40, 20).data.forEach((v, k) => {
      if (k % 4 < 3) sum[k % 4] += v / 800;
    });
    return sum;
  }, png);
}
/** @param {Page} page */
async function blue(page) {
  const [red, , b] = await colour(page);
  assert.ok(b > red * 1.5, `not the blue sky of the day: ${red} red, ${b} blue`);
}
/** @param {Page} page */
async function warm(page) {
  const [red, , b] = await colour(page);
  assert.ok(red > b * 1.3, `not the warm sky of the night: ${red} red, ${b} blue`);
}
/** Waits until the sky has come to rest. @param {Page} page */
async function atRest(page) {
  let before = -1;
  for (let i = 0; i < 75; i++) {
    const now = await framesDrawn(page);
    if (now === before) return;
    before = now;
    await page.waitForTimeout(400);
  }
  assert.fail(`the sky doesn't come to rest: ${before} frames`);
}
/** @param {Page} page @param {number} dx @param {number} steps */
async function drag(page, dx, steps) {
  await page.mouse.move(720, 300);
  await page.mouse.down();
  await page.mouse.move(720 + dx, 300, { steps });
  await page.mouse.up();
}
const button = "#light";

check("sky: only the light that is shown is fetched; blue by day, warm at night; nothing runs at rest", { at: "/", drawn: true }, async ({ page, asked }) => {
  await skyShown(page);
  await atRest(page);
  assert.deepEqual(skies(asked), ["sky-light"]);
  await blue(page);
  const frames = await framesDrawn(page);
  await page.waitForTimeout(1200);
  assert.equal(await framesDrawn(page), frames, "it runs at rest");
  await page.locator(button).hover();
  await page.waitForTimeout(300);
  assert.equal(skies(asked).length, 1, "fetched for hovering");
  await page.locator(button).click();
  await page.waitForTimeout(300);
  await atRest(page);
  assert.deepEqual(skies(asked), ["sky-light", "sky-dark"]);
  await warm(page);
  await page.locator(button).click();
  await atRest(page);
  await blue(page);
  assert.equal(skies(asked).length, 2, "fetched again");
});

check("sky: a drag turns it, it swings on and comes to rest", { at: "/", drawn: true, as: { reducedMotion: "no-preference" } }, async ({ page }) => {
  await skyShown(page);
  await drag(page, 200, 5);
  await atRest(page);
  assert.ok((await turned(page)) < -5, `it did not turn: ${await turned(page)}`);
  assert.equal(await page.locator("#art[data-held]").count(), 0);
  // Its end is where lie() (src/home/sky.ts) stops it: dragged on, it stays there.
  for (let i = 0; i < 5; i++) await drag(page, 700, 3);
  await atRest(page);
  assert.equal(await turned(page), Number(await page.locator("#art").getAttribute("aria-valuemin")));
});

check("sky: a tap brings the place to the middle; the arrow keys turn it, Home brings it back, down still scrolls", { at: "/", drawn: true, as: { hasTouch: true } }, async ({ page }) => {
  await skyShown(page);
  const art = page.locator("#art");
  assert.equal(await art.getAttribute("role"), "slider");
  await page.touchscreen.tap(1185, 504);
  await atRest(page);
  assert.ok((await turned(page)) > 10, `the tapped place did not come: ${await turned(page)}`);
  await art.focus();
  for (const [key, turn] of /** @type {const} */ ([["Home", 0], ["ArrowLeft", -10], ["ArrowRight", 0]])) {
    await page.keyboard.press(key);
    await atRest(page);
    assert.equal(await turned(page), turn, key);
  }
  await page.keyboard.press("ArrowDown");
  await page.waitForFunction(() => scrollY > 0);
});

check("sky: under a finger, sideways it turns, up and down the page scrolls; a second finger changes nothing", { at: "/", size: [390, 844], drawn: true, as: { isMobile: true, hasTouch: true } }, async ({ page }) => {
  await skyShown(page);
  const session = await page.context().newCDPSession(page);
  const touch = (/** @type {"touchStart" | "touchMove" | "touchEnd"} */ type, /** @type {Size[]} */ ...fingers) => session.send("Input.dispatchTouchEvent", { type, touchPoints: fingers.map(([x, y], id) => ({ x, y, id })) });
  const swipe = async (/** @type {number} */ dx, /** @type {number} */ dy) => {
    await touch("touchStart", [200, 300]);
    for (let k = 1; k <= 8; k++) {
      await touch("touchMove", [200 + (dx * k) / 8, 300 + (dy * k) / 8]);
      await page.waitForTimeout(16);
    }
    await touch("touchEnd");
    await page.waitForTimeout(400);
    await atRest(page);
  };
  await swipe(-120, 0);
  const turn = await turned(page);
  assert.ok(turn > 3, `it did not turn: ${turn}`);
  assert.equal(await page.evaluate(() => scrollY), 0);
  await touch("touchStart", [200, 300]);
  await touch("touchStart", [200, 300], [100, 300]);
  await touch("touchMove", [200, 300], [300, 300]);
  await touch("touchEnd");
  await page.waitForTimeout(400);
  await atRest(page);
  assert.ok(Math.abs((await turned(page)) - turn) < 12, "the second finger turned it");
  assert.equal(await page.locator("#art[data-held]").count(), 0);
  const before = await turned(page);
  await swipe(0, -200);
  assert.ok((await page.evaluate(() => scrollY)) > 100, "the page did not scroll");
  assert.equal(await turned(page), before, "it turned while the page scrolled");
});

check("sky: without graphics a finished picture stands there, for the theme and the shape", { at: "/", as: { colorScheme: "dark" } }, async ({ page, asked }) => {
  await skyShown(page);
  assert.deepEqual(skies(asked), ["still-dark-wide"]);
  await warm(page);
  await page.locator(button).click();
  await page.locator(".still img[src*=still-light]").waitFor();
  await blue(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  assert.equal(skies(asked).at(-1), "still-light-tall");
});

check("sky: when the graphics are taken away the finished picture takes over", { at: "/", drawn: true }, async ({ page }) => {
  await skyShown(page);
  await page.evaluate(() => document.querySelector("canvas")?.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext());
  await page.locator(".still img[src*=still-light]").waitFor();
  await blue(page);
  assert.equal(await page.locator("#art").getAttribute("role"), null, "it can't be turned any more");
  await page.locator(button).click();
  await page.locator(".still img[src*=still-dark]").waitFor();
});

check("sky: when its light doesn't load the picture stands in, without that the plain colour; later it comes back", { at: "", drawn: true }, async ({ page, wrong }) => {
  await page.route(/\/sky-/, (route) => route.abort());
  await page.goto(`${SITE}/`);
  await page.locator(".still img[src*=still-light]").waitFor();
  await blue(page);
  await page.route(/\/still-/, (route) => route.abort());
  await page.locator(button).click();
  await page.locator("#art:not(.lit)").waitFor();
  const [red] = await colour(page);
  assert.ok(red < 40, "not the plain colour of the night");
  await page.unroute(/\/sky-/);
  await page.locator(button).click();
  await skyShown(page);
  assert.equal(await page.locator(".still").count(), 0);
  await blue(page);
  wrong.splice(0, wrong.length, ...wrong.filter((line) => !/ERR_FAILED/.test(line)));
});

check("sky: switched before the first light has come, only the later choice shows", { at: "", drawn: true }, async ({ page }) => {
  /** @type {(value?: unknown) => void} */
  let go = () => undefined;
  const held = new Promise((done) => (go = done));
  await page.route(/\/sky-light/, async (route) => {
    await held;
    await route.fallback();
  });
  await page.goto(`${SITE}/`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);
  await page.locator(button).click();
  go();
  await skyShown(page);
  await atRest(page);
  await warm(page);
});

/* ---- day and night */

check("day to night is one fade of 0.9 seconds, none with reduced motion, and quick clicks end in order", { at: "/", as: { reducedMotion: "no-preference" } }, async ({ page }) => {
  await skyShown(page);
  const fades = () =>
    page.evaluate(async () => {
      document.querySelector("#light")?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      for (let i = 0; i < 90; i++) {
        await new Promise((done) => setTimeout(done, 20));
        const running = document.getAnimations().flatMap((a) => (a.effect instanceof KeyframeEffect && a.effect.pseudoElement?.startsWith("::view-transition-new") ? [a.effect.getTiming().duration] : []));
        if (running.length) return [...new Set(running)];
      }
      return [];
    });
  const theme = () => page.locator("html").getAttribute("data-theme");
  assert.deepEqual(await fades(), [900]);
  await page.waitForTimeout(1200);
  assert.equal(await theme(), "dark");
  await page.evaluate(() => {
    for (let i = 0; i < 3; i++) document.querySelector("#light")?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  });
  await page.waitForTimeout(2500);
  assert.equal(await theme(), "light");
  await page.locator(button).dblclick({ delay: 5 });
  await page.waitForTimeout(2500);
  assert.equal(await theme(), "light", "two quick clicks count as one");
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.deepEqual(await fades(), []);
  assert.equal(await theme(), "dark");
});

check("the foot: the name runs from the head's left end to its right one on every width, and its button turns day to night", { at: "/docs/" }, async ({ page }) => {
  for (const width of [2560, 1440, 961, 760, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const [left, right, end] = await page.evaluate(async () => {
      await document.fonts.ready;
      const name = /** @type {HTMLElement} */ (document.querySelector(".name"));
      const letters = document.createRange();
      letters.selectNodeContents(name);
      const { left, right } = letters.getBoundingClientRect();
      // The first letter's and the last one's own room, and the spacing after the last, in em.
      const em = parseFloat(getComputedStyle(name).fontSize);
      return [left + 0.02 * em, document.documentElement.clientWidth - (right - 0.0203 * em + 0.045 * em), name.getBoundingClientRect().bottom + scrollY - document.documentElement.scrollHeight];
    });
    const edge = width > 760 ? 32 : 24;
    for (const [side, room] of /** @type {const} */ ([["left", left], ["right", right]])) assert.ok(Math.abs(room - edge) < 2, `${width}: ${room} px ${side} of the name, not ${edge}`);
    assert.ok(Math.abs(end) < 1, `${width}: ${end} px under the name`);
  }
  await page.locator(".foot .light").click();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
});

check("day and night: the system's choice until the visitor makes one, which every page and visit keeps", { at: "/docs/", as: { colorScheme: "dark" } }, async ({ page }) => {
  const theme = () => page.locator("html").getAttribute("data-theme");
  assert.equal(await theme(), "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await page.locator("html[data-theme=light]").waitFor();
  await page.locator(button).click();
  assert.equal(await theme(), "dark");
  await page.locator("header .brand").click();
  await page.waitForURL(`${SITE}/`);
  assert.equal(await theme(), "dark");
  await page.locator("#other").click();
  await page.waitForURL(`${SITE}/zh/`);
  assert.deepEqual([await theme(), await page.locator("html").getAttribute("lang")], ["dark", "zh-CN"]);
  await page.reload();
  assert.equal(await theme(), "dark");
});

/* ---- the home page's figures */

check("the file before and after, and the request in both formats, copied", { at: "/" }, async ({ page }) => {
  await page.locator(".turn input").focus();
  await page.keyboard.press("Home");
  assert.equal(await page.locator(".turn").evaluate((turn) => turn instanceof HTMLElement && turn.style.getPropertyValue("--s")), "0%");
  const code = async () => (await page.locator("#ask-code").textContent()) ?? "";
  const model = (await page.locator("#ask-model option").last().getAttribute("value")) ?? "";
  await page.locator("#ask-model").selectOption(model);
  assert.match(await code(), /v1\/chat\/completions/);
  assert.ok((await code()).includes(`"model": "${model}"`), await code());
  await page.locator("[name=format][value=anthropic]").check({ force: true });
  assert.match(await code(), /v1\/messages[\s\S]*anthropic-version/);
  assert.ok((await code()).includes(`"model": "${model}"`), await code());
  const copy = page.locator("#ask-copy");
  const label = (await copy.textContent()) ?? "";
  await copy.click();
  await copy.filter({ hasNotText: new RegExp(`^${label}$`) }).waitFor();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await code());
  // Copied again while it still says so, it finds back to its own word.
  await copy.click();
  await copy.filter({ hasText: new RegExp(`^${label}$`) }).waitFor();
});

check("the tour goes round, stops for a visitor who steps, and closes with Escape where it was opened", { at: "/" }, async ({ page }) => {
  const count = page.locator("#tour .count");
  await page.locator("#tour-open").click();
  assert.equal(await count.textContent(), "01 / 06");
  await page.locator("[data-step='1']").click();
  assert.equal(await count.textContent(), "02 / 06");
  for (let i = 0; i < 2; i++) await page.locator("[data-step='-1']").click();
  assert.equal(await count.textContent(), "06 / 06");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#tour").isHidden(), true);
  assert.equal(await page.evaluate(() => document.activeElement?.id), "tour-open");
});

check("the bar under the head names the chapter that is read and leads to the others", { at: "/" }, async ({ page }) => {
  const bar = page.locator("#here button");
  assert.equal(await page.locator("#here").isHidden(), true);
  await page.evaluate(() => document.querySelector("#key")?.scrollIntoView({ behavior: "instant" }));
  await bar.filter({ hasText: /03.*Your own key/ }).waitFor();
  await bar.click();
  await page.locator("#here-list a[href='#letter']").click();
  await bar.filter({ hasText: "06" }).waitFor();
  assert.equal(await page.locator("#here-list").isHidden(), true);
});

check("without scripts everything can be read, and nothing that needs them shows", { at: "/", as: { javaScriptEnabled: false } }, async ({ page }) => {
  assert.equal(await page.locator(".still img").evaluate((image) => image instanceof HTMLImageElement && image.naturalWidth > 1000), true);
  await blue(page);
  for (const control of ["#tour-open", button, ".ask-head", ".signup form"]) assert.equal(await page.locator(control).isVisible(), false, `${control} does nothing here`);
  assert.equal(await page.locator(".makers li li").first().isVisible(), true);
});

check("the price map on /pricing/ charges by the rules, and its list opens", { at: "" }, async ({ page }) => {
  const token = { billing_mode: "token", input_price: 1e-6, output_price: 8e-6 };
  const models = [
    { name: "gpt-9", pricing: token },
    { name: "claude-9", pricing: token, rate_multiplier: 2 },
    { name: "gpt-9-tts", pricing: token },
    { name: "gpt-image-9", pricing: { billing_mode: "image", per_request_price: 0.2 } },
    { name: "wan-9", pricing: { billing_mode: "video", intervals: [{ tier_label: "480p", per_request_price: 0.1 }, { tier_label: "1080p", per_request_price: 0.4 }] } },
  ];
  await page.context().route("**/model-plaza/prices", (route) => route.fulfill({ json: { code: 0, data: { groups: [{ id: 1, name: "Chat", rate_multiplier: 0.5, models }] } }, headers: { "access-control-allow-origin": "*" } }));
  await page.goto(`${SITE}/pricing/`);
  await page.locator(".s1-metro__station").first().waitFor();
  await page.locator("#pricing-map-list summary").click();
  assert.deepEqual((await page.locator("#pricing-map-list li li:visible").allTextContents()).sort(), [
    "claude-9, 2.00 / 16.00",
    "gpt-9, 0.50 / 4.00",
    "gpt-image-9, 0.20 / image",
    "wan-9, 0.05 / s, 480p 0.05, 1080p 0.20",
  ]);
});

/* ---- the letter */

const TOKEN = `${"aZ09_-".repeat(7)}x`;

if (!LETTER) {
  check("the letter: while sign-up is closed the form asks for nothing and says so", { at: "/" }, async ({ page, asked }) => {
    for (const field of ["#mail", "#signup [type=submit]", "#signup [name=edition]"]) assert.equal(await page.locator(field).first().isDisabled(), true, field);
    assert.match((await page.locator("#mail-note").textContent()) ?? "", /soon/);
    await page.locator("#signup [type=submit]").click({ force: true });
    await page.waitForTimeout(200);
    // The page itself, once; its own files may still come.
    assert.deepEqual(asked.filter((file) => file === "/" || !existsSync(path.join(DIST, file))), ["/"]);
  });
  check("the letter: while sign-up is closed its pages say that the link doesn't work, and send nothing", { at: `/letter/confirm/#t=${TOKEN}` }, async ({ page, asked }) => {
    assert.equal(await page.locator("#slip").getAttribute("data-state"), "old");
    assert.equal(await page.locator("#go").isVisible(), false);
    assert.ok(!asked.some((request) => request.startsWith("POST") || request.includes(TOKEN)), asked.join(" "));
  });
} else {
  /** Answers for the letter's server. @param {Page} page @param {() => { status?: number; abort?: boolean }} how */
  async function serve(page, how) {
    /** @type {{ to: string; body: unknown }[]} */
    const posts = [];
    await page.context().route(`${LETTER}/**`, (route) => {
      const request = route.request();
      posts.push({ to: `${request.method()} ${request.url().slice(LETTER.length)}`, body: request.postDataJSON() });
      const { status = 202, abort } = how();
      return abort ? route.abort() : route.fulfill({ status, json: {}, headers: { "access-control-allow-origin": "*" } });
    });
    return posts;
  }
  const refused = (/** @type {string[]} */ wrong) => wrong.splice(0, wrong.length, ...wrong.filter((line) => !/status of (4|5)\d\d|ERR_FAILED/.test(line)));

  check("the letter's form: an address is asked for, sent once, and every answer is said", { at: "/zh/" }, async ({ page, wrong }) => {
    /** @type {{ status?: number; abort?: boolean }} */
    let how = {};
    const posts = await serve(page, () => how);
    const state = () => page.locator("#signup").getAttribute("data-state");
    const mail = page.locator("#mail");
    const send = page.locator("#signup [type=submit]");
    const at = (/** @type {string} */ to) => page.locator(`#signup[data-state=${to}]`).waitFor();
    await send.click();
    assert.equal(await state(), "empty");
    await mail.fill("mia@home");
    await send.click();
    assert.equal(await state(), "wrong");
    assert.equal(await mail.getAttribute("aria-invalid"), "true");
    assert.deepEqual(posts, []);
    await mail.fill("mia@example.com");
    assert.equal(await state(), "ready");
    await page.keyboard.press("Enter");
    await at("sent");
    assert.deepEqual(posts, [{ to: "POST /subscribe", body: { email: "mia@example.com", lang: "zh" } }]);
    assert.match((await page.locator("[data-for=sent] p").textContent()) ?? "", /mia@example\.com/);
    await axe(page);
    await page.locator("[data-to=ready]").click();
    for (const [answered, said] of /** @type {const} */ ([[{ status: 400 }, "wrong"], [{ status: 429 }, "fail"], [{ status: 500 }, "fail"], [{ abort: true }, "fail"]])) {
      how = answered;
      if (await mail.isVisible()) await mail.fill("mia@example.com");
      await (said === "fail" && !(await send.isVisible()) ? page.locator("[data-to=again]") : send).click();
      await at(said);
    }
    await axe(page);
    how = {};
    await page.locator("[data-to=again]").click();
    await at("sent");
    refused(wrong);
  });

  for (const kind of ["confirm", "unsubscribe"]) {
    check(`the letter's page to ${kind}: opening it sends nothing, one press sends the token once, every answer has its page`, { at: "" }, async ({ page, wrong, asked }) => {
      /** @type {{ status?: number; abort?: boolean }} */
      let how = {};
      const posts = await serve(page, () => how);
      const go = async (/** @type {string} */ hash) => {
        await page.goto("about:blank");
        await page.goto(`${SITE}/zh/letter/${kind}/${hash}`);
      };
      const at = (/** @type {string} */ to) => page.locator(`#slip[data-state=${to}]`).waitFor();
      await go(`#t=${TOKEN}`);
      await page.waitForTimeout(300);
      await at("ask");
      assert.deepEqual(posts, [], "opening the page sent something");
      assert.match(await page.locator("#other").evaluate((a) => (a instanceof HTMLAnchorElement ? a.href : "")), new RegExp(`/letter/${kind}/#t=${TOKEN}$`));
      await page.locator("#go").click();
      await at("done");
      assert.deepEqual(posts, [{ to: `POST /${kind}`, body: { t: TOKEN, l: "zh" } }]);
      assert.ok(!asked.some((request) => request.includes(TOKEN)), "the token is in an address");
      for (const [answered, said] of /** @type {const} */ ([[{ status: 410 }, "old"], [{ status: 404 }, "old"], [{ status: 429 }, "fail"], [{ status: 500 }, "fail"], [{ abort: true }, "fail"]])) {
        how = answered;
        await go(`#t=${TOKEN}`);
        await page.locator("#go").click();
        await at(said);
      }
      how = {};
      await page.locator("#again").click();
      await at("done");
      // Another mail's link in the same tab: the button sends the new one.
      posts.length = 0;
      const second = `${TOKEN.slice(1)}y`;
      await page.evaluate((hash) => (location.hash = hash), `#t=${second}`);
      await at("ask");
      await page.locator("#go").click();
      await at("done");
      assert.deepEqual(posts, [{ to: `POST /${kind}`, body: { t: second, l: "zh" } }]);
      posts.length = 0;
      for (const cut of ["", "#t=short", `#t=${TOKEN}x`]) {
        await go(cut);
        await at("old");
      }
      assert.deepEqual(posts, []);
      refused(wrong);
    });
  }
}

/* ------------------------------------------------------------------ all of them */

const wanted = checks.filter(({ name }) => args.every((word) => name.includes(word)));
let failed = 0;
/** @param {(typeof checks)[number]} check */
async function run({ name, visit, run }) {
  const open_ = await open(visit);
  try {
    await run(open_);
    assert.deepEqual(open_.wrong, []);
    console.log(`ok     ${name}`);
  } catch (error) {
    failed++;
    console.log(`WRONG  ${name}\n       ${String(error instanceof Error ? error.message : error).split("\n").slice(0, 14).join("\n       ")}`);
    if (open_.wrong.length) console.log(`       ${open_.wrong.slice(0, 5).join("\n       ")}`);
  }
  await open_.page.context().close();
}
// The pages four at a time; what moves alone, because a busy machine drops its frames.
const [pages, moving] = [wanted.filter(({ name }) => name.startsWith("page ")), wanted.filter(({ name }) => !name.startsWith("page "))];
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let next = pages.shift(); next; next = pages.shift()) await run(next);
}));
for (const next of moving) await run(next);
await Promise.all([plain.close(), drawing.close()]);
console.log(`browser: ${wanted.length - failed} of ${wanted.length} checks passed, sign-up ${LETTER ? "open" : "closed"}, ${SITE}`);
process.exit(failed || !wanted.length ? 1 : 0);
