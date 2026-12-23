/**
 * The home page and the letter's two pages as they are written at build time: every link lands, the models are the
 * public list's and no price is said, the letter's form is honest while sign-up is closed and sends to the right place
 * once it is open.
 * What a visitor does with them is scripts/browser.mjs, in a real browser.
 */
import { render, screen, within } from "@testing-library/react";
import { API_BASE_URL } from "@/content/links";
import { appPagePath, CONTENT_PAGES, LETTER_IDS } from "@/content/routes";
import { PAGE_IDS } from "@/content/site";
import { LANGS, tagOf } from "@/i18n";
import { CHAPTERS, Foot, Head } from "@/page/chrome";
import SAVED from "./facts.json";
import { homeFacts, makerName } from "./facts";
import { Home } from "./Home";
import { Letter } from "./Letter";
import { request } from "./request";
import { lie } from "./sky";
import { sayIn } from "./words";

const F = homeFacts(SAVED);
/** Every address this site writes a page at. */
const KNOWN = new Set([...PAGE_IDS, ...CONTENT_PAGES, ...LETTER_IDS.map((id) => `letter:${id}` as const)].flatMap((p) => LANGS.map((l) => appPagePath(p, l))));
const OUTSIDE = [/^https:\/\/console\.tokensbeat\.com\//, /^https:\/\/aha\.tokensbeat\.com\/$/, /^https:\/\/dl\.tokensbeat\.com\//];

function expectLinksToLand(lang: "en" | "zh") {
  for (const a of document.querySelectorAll<HTMLAnchorElement>("a[href]")) {
    const href = a.getAttribute("href")!;
    if (href.startsWith("#")) expect(document.getElementById(href.slice(1)), href).not.toBeNull();
    else if (href.startsWith("/")) expect(KNOWN.has(href.split("#")[0]), href).toBe(true);
    else expect(OUTSIDE.some((re) => re.test(href)), href).toBe(true);
    if (href.startsWith("https://console.")) expect(new URL(href).searchParams.get("lang"), href).toBe(lang === "zh" ? "zh" : null);
  }
}

describe.each(LANGS)("the home page in %s", (lang) => {
  const say = sayIn(lang);
  beforeEach(() => {
    render(
      <>
        <Head page="home" lang={lang} />
        <Home lang={lang} facts={F} />
        <Foot page="home" lang={lang} facts={SAVED} />
      </>,
    );
  });

  it("has one h1 with the name, a chapter for each of the six, and no id twice", () => {
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(document.querySelector("h1 strong")).toHaveTextContent("TokensBeat");
    expect([...document.querySelectorAll(".chapter")].map((c) => c.id)).toEqual([...CHAPTERS]);
    expect(document.querySelectorAll(".tile")).toHaveLength(6);
    const ids = [...document.querySelectorAll("[id]")].map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("links only to places and pages that exist, the console in the page's language", () => {
    expectLinksToLand(lang);
  });

  it("draws the bot that asks: one sentence for a screen reader, the page's own type, no screenshot", () => {
    const figure = document.querySelector<HTMLElement>("#aha figure")!;
    expect(within(figure).getByRole("img")).toHaveAccessibleName(say("aha-alt"));
    expect(document.querySelector("#aha img")).toBeNull();
    for (const id of ["aha-bot", "aha-read", "aha-ask", "aha-yes", "aha-no", "aha-daily"] as const) expect(figure).toHaveTextContent(say(id));
    expect(figure.querySelector("figcaption")).toHaveTextContent(lang === "zh" ? /^这是一幅示意图，内容是示例。/ : /^A drawing with example data\./);
  });

  it("names every supported model under its maker, and leaves no place unfilled", () => {
    expect(document.body.textContent).not.toMatch(/\{\w+\}|undefined|NaN|null/);
    const named = [...document.querySelectorAll(".makers > li")].map((li) => [li.querySelector("h3")!.textContent, ...[...li.querySelectorAll("li")].map((m) => m.firstChild!.textContent)]);
    expect(named).toEqual(F.makers.map((m) => [makerName(m.maker, lang), ...m.models.map((x) => x.name)]));
    expect(named.map((m) => m[0])).toContain(lang === "zh" ? "字节跳动" : "ByteDance");
  });

  it("says no price of a model and no cost of a use: its only amounts are the smallest top-ups", () => {
    const main = document.querySelector("main")!;
    expect(main.textContent!.match(/[$¥€]\s?\d[\d.]*|\d[\d.]* ?(?:美元|美分|元|dollars?|cents?)/g)).toEqual(lang === "zh" ? ["5 美元", "15 美元"] : ["$5", "$15"]);
    // Nor does it lead to the prices, its head and foot included.
    expect(document.querySelector("a[href*=pricing]")).toBeNull();
  });

  it("keeps the letter's form shut and says that it opens soon", () => {
    const form = document.querySelector<HTMLFormElement>("#signup form")!;
    expect(form).not.toHaveAttribute("data-post");
    expect(form).not.toHaveAttribute("action");
    for (const field of form.querySelectorAll("input, button")) expect(field).toBeDisabled();
    expect(within(form).getByText(say("f-soon"))).toBeInTheDocument();
    expect(document.querySelector(".answer")).toBeNull();
  });
});

describe("the letter's two pages", () => {
  it.each(LETTER_IDS.flatMap((id) => LANGS.map((lang) => [id, lang] as const)))("%s in %s: one state shown at a time, its links land, no address to send to yet", (id, lang) => {
    render(
      <>
        <Head page={`letter:${id}`} lang={lang} />
        <Letter id={id} lang={lang} />
        <Foot page={`letter:${id}`} lang={lang} facts={SAVED} />
      </>,
    );
    expect(document.querySelector("#slip")).toHaveAttribute("data-state", "ask");
    expect([...document.querySelectorAll("#slip [data-for]")].map((e) => e.getAttribute("data-for"))).toEqual(["ask", "done", "old", "fail"]);
    expect(document.querySelector("main")).not.toHaveAttribute("data-post");
    for (const a of document.querySelectorAll("a[href^='/']")) expect(KNOWN.has(a.getAttribute("href")!.split("#")[0]), a.outerHTML).toBe(true);
    const other = lang === "en" ? "zh" : "en";
    expect(document.querySelector("#other")).toHaveAttribute("href", appPagePath(`letter:${id}`, other));
    expect(document.querySelector("#other")).toHaveAttribute("lang", tagOf(other));
    expect(document.body.textContent).not.toMatch(/\{\w+\}/);
  });
});

describe("once sign-up is open", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("the form and the pages know where to send, and the form has its answers", async () => {
    vi.stubEnv("VITE_HOME_LETTER_API", "https://aha.example/api/public/newsletter");
    vi.resetModules();
    const open = { ...(await import("./Home")), ...(await import("./Letter")) };
    const { unmount } = render(<open.Home lang="en" facts={F} />);
    const form = document.querySelector<HTMLFormElement>("#signup form")!;
    expect(form).toHaveAttribute("data-post", "https://aha.example/api/public/newsletter");
    for (const field of form.querySelectorAll("input")) expect(field).toBeEnabled();
    // Its button waits for the script that sends the form: before that, a press would only load the page again.
    expect(form.querySelector("button")).toBeDisabled();
    expect(screen.queryByText(sayIn("en")("f-soon"))).toBeNull();
    expect([...document.querySelectorAll(".answer")].map((e) => e.getAttribute("data-for"))).toEqual(["sent", "fail"]);
    unmount();
    render(<open.Letter id="confirm" lang="en" />);
    expect(document.querySelector("main")).toHaveAttribute("data-post", "https://aha.example/api/public/newsletter");
  });
});

describe("chapter 03's request", () => {
  it.each(["openai", "anthropic"] as const)("is a command whose body is JSON, at the gateway's own address (%s)", (format) => {
    const [before, after] = request(format, 'Say "hello".');
    const command = `${before}glm-5.4${after}`;
    expect(command).toContain(`curl ${API_BASE_URL}/`);
    const body = JSON.parse(/-d '([\s\S]*)'$/.exec(command)![1]) as { model: string; messages: { content: string }[] };
    expect([body.model, body.messages[0].content]).toEqual(["glm-5.4", 'Say "hello".']);
  });
});

describe("the sky", () => {
  it("never shows its end, however far it is turned, in any shape of window", () => {
    for (const [width, height] of [[1440, 598], [2560, 960], [3440, 900], [5120, 900], [390, 480], [844, 180], [320, 300], [768, 700]]) {
      for (const turn of [-999, 0, 999]) {
        const { band, middle, degree, reach, turn: turned } = lie(width, height, turn);
        expect(turned).toBeGreaterThanOrEqual(reach[0]);
        expect(turned).toBeLessThanOrEqual(reach[1]);
        for (const x of [0, width]) for (const y of [0, height]) expect(Math.abs(((x - middle[0]) * band[0] + (y - middle[1]) * band[1]) / degree), `${width}x${height}`).toBeLessThanOrEqual(99.01);
      }
    }
  });
});
