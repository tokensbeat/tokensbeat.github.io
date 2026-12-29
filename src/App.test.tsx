import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "@/App";
import { ModelsContext } from "@/content/models";
import { appPagePath, CONTENT_PAGES } from "@/content/routes";
import { ENDPOINT_SNIPPETS, PAGE_IDS, type PageId } from "@/content/site";
import { homeFacts } from "@/home/facts";
import FACTS from "@/home/facts.json";
import { LANGS, missingZh } from "@/i18n";
import { LOCK } from "@/lib/priceMap";
import { PAGE_COMPONENTS } from "@/page/pages";

/** Every href on the page (or in `scope`) for links of this accessible name. */
function hrefOf(name: string | RegExp, scope: HTMLElement = document.body): string[] {
  return within(scope)
    .getAllByRole("link", { name })
    .map((a) => a.getAttribute("href") ?? "");
}

const ALLOWED_OUTSIDE = [/^https:\/\/console\.tokensbeat\.com\//, /^https:\/\/aha\.tokensbeat\.com(\/|$)/];
/** Every address the pages may link: the site's pages, the docs' guides and the legal documents, in both languages. */
const KNOWN = new Set([...PAGE_IDS, ...CONTENT_PAGES].flatMap((p) => LANGS.map((l) => appPagePath(p, l))));
const PAGES = Object.keys(PAGE_COMPONENTS) as PageId[];

describe.each(PAGES.flatMap((page) => LANGS.map((lang) => [page, lang] as const)))("%s in %s", (page, lang) => {
  beforeEach(() => {
    render(<App lang={lang} page={page} />);
  });

  it("has one h1, named by the main landmark", () => {
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(screen.getByRole("main")).toHaveAttribute("aria-labelledby", h1s[0].id);
    expect(h1s[0]).toHaveTextContent(/\S/);
  });

  it("links only to pages that exist (its own, the docs, the legal documents), the console and Aha", () => {
    for (const a of document.querySelectorAll("a[href]")) {
      const href = a.getAttribute("href")!;
      if (href.startsWith("/")) expect(KNOWN.has(href.split("#")[0]), href).toBe(true);
      else if (!href.startsWith("#")) expect(ALLOWED_OUTSIDE.some((re) => re.test(href)), href).toBe(true);
    }
  });

  it("sends console links in the page's language", () => {
    for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href^="https://console.tokensbeat.com"]')) {
      const url = new URL(a.href);
      expect(url.searchParams.get("lang"), a.href).toBe(lang === "zh" ? "zh" : null);
    }
  });

  it("writes the brand TokensBeat", () => {
    expect(document.body.textContent).not.toMatch(/Tokensbeat/);
  });
});

describe("the Aha page", () => {
  it.each(LANGS)("has Aha Work, open to everybody, and the phone app; nothing that is gone (%s)", (lang) => {
    render(<App lang={lang} page="aha" />);
    const text = document.body.textContent;
    expect(text).toContain("Aha Work");
    expect(text).toContain(lang === "zh" ? "安卓手机上也有应用" : "an app for Android phones");
    expect(text).not.toMatch(/Aha Code|Aha 代码|early access|抢先体验|not open|尚未开放|News|时报/i);
  });
});

describe("the AI models page", () => {
  it.each(LANGS)("names the makers and models of the price list it is given, in its list and in its examples (%s)", (lang) => {
    const { named } = homeFacts(FACTS);
    render(
      <ModelsContext value={named}>
        <App lang={lang} page="models" />
      </ModelsContext>,
    );
    const list = document.querySelector("[aria-labelledby=models-list]")!;
    expect([...list.querySelectorAll("h3")].map((h) => h.lastChild!.textContent)).toEqual(named.makers.map((m) => m.name[lang]));
    expect([...list.querySelectorAll("code")].map((c) => c.textContent)).toEqual(named.makers.flatMap((m) => m.models));
    for (const { label } of ENDPOINT_SNIPPETS) {
      fireEvent.click(screen.getByRole("tab", { name: label }));
      expect(document.querySelector(".h-snippets pre")).toHaveTextContent(`"${named.gpt}"`);
    }
  });
});

describe("the prices page", () => {
  /** With other amounts than today's: what the page says comes from the list, not from its words. */
  const named = homeFacts({ ...FACTS, top_models: { ...FACTS.top_models, balance_usd: 40, monthly_usd: 15 } }).named;

  it.each(LANGS)("says both ways to pay first, and in one place what opens the top models, by name (%s)", (lang) => {
    missingZh.clear();
    render(
      <ModelsContext value={named}>
        <App lang={lang} page="pricing" />
      </ModelsContext>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(lang === "zh" ? "按量计费，或每月 $15。" : "Pay as you go, or $15 a month.");
    const place = document.getElementById("pricing-top")!.closest("section")!;
    expect([...place.querySelectorAll(".h-top li")].map((li) => li.textContent)).toEqual(named.top.models.map((m) => `${LOCK} ${m.name}`));
    expect([...place.querySelectorAll("h3")].map((h) => h.textContent)).toEqual(lang === "zh" ? ["余额里有 $40", "每月 $15"] : ["$40 on your balance", "$15 a month"]);
    expect(place).toHaveTextContent("DeepSeek V4.1 Flash");
    const go = [...place.querySelectorAll("a")].map((a) => new URL(a.href)).map((url) => url.pathname);
    expect(go).toEqual(["/purchase", "/subscription"]);
    expect(document.body.textContent).not.toMatch(/\$2[05]\b|\{\w+\}/);
    expect([...missingZh]).toEqual([]);
  });
});

describe.each(["aha", "pricing", "models", "help", "status"] as const)("the closing band of %s", (page) => {
  it("sets the page's art, empty until it comes near, in a column of its own hidden from screen readers", () => {
    render(<App lang="en" page={page} />);
    const band = document.querySelector<HTMLElement>(".h-cta")!;
    expect(band).toHaveClass("h-cta--aside");
    const art = band.querySelector("canvas.h-cta-art")!;
    expect(art).toHaveAttribute("data-art", page);
    expect(art.closest(".h-cta__aside")).toHaveAttribute("aria-hidden", "true");
    expect(art).not.toHaveAttribute("data-drawn");
    expect(within(band).getAllByRole("link").length).toBeGreaterThan(0);
  });
});

describe("the get-started page", () => {
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("offers two choices, each a card with its picture, address, line and action: the console and Aha", () => {
    render(<App lang="en" page="start" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Where do you want to start?");
    const cards = [...document.querySelectorAll<HTMLElement>(".h-start__choice")];
    expect(cards.map((c) => c.dataset.choice)).toEqual(["console", "aha"]);
    const [console_, aha] = cards;
    expect(within(console_).getByRole("heading", { level: 2 })).toHaveTextContent("TokensBeat Console");
    expect(console_).toHaveTextContent("console.tokensbeat.com");
    expect(console_).toHaveTextContent("keys, models, every request and its cost");
    expect(within(console_).getByRole("link", { name: "Open the console" })).toHaveAttribute("href", "https://console.tokensbeat.com/");
    expect(within(aha).getByRole("heading", { level: 2 })).toHaveTextContent("Aha");
    expect(aha).toHaveTextContent("aha.tokensbeat.com");
    expect(within(aha).getByRole("link", { name: "Open Aha" })).toHaveAttribute("href", "https://aha.tokensbeat.com");
    for (const card of cards) {
      expect(card.querySelector(".h-start__icon svg")).toBeInTheDocument();
      expect(within(card).getAllByRole("link")).toHaveLength(1);
    }
    expect(hrefOf("Read the docs", screen.getByRole("main"))).toEqual(["/docs/"]);
    expect(hrefOf("See prices", screen.getByRole("main"))).toEqual(["/pricing/"]);
  });

  it("in Chinese: 开始使用, the console in Chinese (?lang=zh), 打开 Aha", () => {
    render(<App lang="zh" page="start" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/^你想从哪里\u200b?开始？$/);
    expect(screen.getByRole("heading", { level: 2, name: "TokensBeat 控制台" })).toBeInTheDocument();
    const main = screen.getByRole("main");
    expect(hrefOf("打开控制台", main)).toEqual(["https://console.tokensbeat.com/?lang=zh"]);
    expect(hrefOf("打开 Aha", main)).toEqual(["https://aha.tokensbeat.com"]);
  });

  it("sends a visitor who came with an invite code to the console's sign-up with it, in the page's language", () => {
    window.history.replaceState(null, "", "/start/?aff=FRIEND01&utm_source=x");
    const first = render(<App lang="en" page="start" />);
    expect(hrefOf("Open the console", screen.getByRole("main"))).toEqual(["https://console.tokensbeat.com/register?redirect=%2Faffiliate%3Faff%3DFRIEND01"]);
    expect(hrefOf("Open Aha", screen.getByRole("main"))).toEqual(["https://aha.tokensbeat.com"]);
    first.unmount();
    window.history.replaceState(null, "", "/zh/start/?aff=friend_02");
    const second = render(<App lang="zh" page="start" />);
    expect(hrefOf("打开控制台", screen.getByRole("main"))).toEqual(["https://console.tokensbeat.com/register?redirect=%2Faffiliate%3Faff%3Dfriend_02&lang=zh"]);
    second.unmount();
    // Not a code the console takes: the plain front door.
    window.history.replaceState(null, "", "/start/?aff=%3Cscript%3E");
    render(<App lang="en" page="start" />);
    expect(hrefOf("Open the console", screen.getByRole("main"))).toEqual(["https://console.tokensbeat.com/"]);
  });
});

describe("the 404 page", () => {
  it("says so in both languages and links both homepages", () => {
    render(<App lang="en" page="404" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Page not found. 页面不存在。");
    expect(screen.getByRole("link", { name: "Go to the homepage" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "返回中文首页" })).toHaveAttribute("href", "/zh/");
  });
});

/** A fetch that answers by path: the body (JSON unless a string with a type) and the status. */
function fakeFetch(routes: Record<string, { status?: number; body: unknown; type?: string; headers?: Record<string, string> }>) {
  return vi.fn(async (input: RequestInfo | URL) => {
    const path = String(input);
    const r = routes[path];
    if (!r) throw new TypeError(`no route ${path}`);
    const type = r.type ?? "application/json";
    return new Response(typeof r.body === "string" ? r.body : JSON.stringify(r.body), { status: r.status ?? 200, headers: { "Content-Type": type, ...r.headers } });
  });
}

describe("the status page, live", () => {
  const fresh = () => ({ version: 1, generated_at: new Date().toISOString(), probes: { aha: { ok: true, status: 200, checked_at: new Date().toISOString() } } });

  it("shows each part's state once checked: up from /health and the snapshot, no public check for the rest", async () => {
    vi.stubGlobal("fetch", fakeFetch({ "/health": { body: { status: "ok" } }, "/status.json": { body: fresh() } }));
    render(<App lang="en" page="status" />);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Every service with a public check is up."));
    const row = (id: string) => document.querySelector(`[data-component="${id}"]`)!;
    expect(row("website")).toHaveAttribute("data-state", "operational");
    expect(row("api")).toHaveAttribute("data-state", "operational");
    expect(row("aha")).toHaveAttribute("data-state", "operational");
    expect(row("support")).toHaveAttribute("data-state", "unchecked");
    expect(screen.getByRole("button", { name: "Check again" })).toBeEnabled();
    vi.unstubAllGlobals();
  });

  it("says Unknown, not Problem, when the server cannot reach the gateway or answers with a page; Problem for the gateway's own error", async () => {
    vi.stubGlobal(
      "fetch",
      fakeFetch({ "/health": { status: 502, body: { error: "x" }, headers: { "X-Home-Upstream": "unreachable" } }, "/status.json": { status: 404, body: "<!doctype html>", type: "text/html" } }),
    );
    const first = render(<App lang="en" page="status" />);
    await waitFor(() => expect(document.querySelector('[data-component="api"]')).toHaveAttribute("data-state", "unknown"));
    expect(document.querySelector('[data-component="aha"]')).toHaveAttribute("data-state", "unknown");
    expect(screen.getByRole("status")).toHaveTextContent("Some services could not be checked.");
    first.unmount();

    vi.stubGlobal("fetch", fakeFetch({ "/health": { status: 404, body: "<!doctype html>", type: "text/html" }, "/status.json": { body: fresh() } }));
    const second = render(<App lang="en" page="status" />);
    await waitFor(() => expect(document.querySelector('[data-component="api"]')).toHaveAttribute("data-state", "unknown"));
    second.unmount();

    vi.stubGlobal("fetch", fakeFetch({ "/health": { status: 503, body: { status: "down" } }, "/status.json": { body: fresh() } }));
    render(<App lang="zh" page="status" />);
    await waitFor(() => expect(document.querySelector('[data-component="api"]')).toHaveAttribute("data-state", "problem"));
    expect(screen.getByRole("status")).toHaveTextContent("有服务出了问题。");
    vi.unstubAllGlobals();
  });

  it("counts a snapshot older than 13 hours as Unknown", async () => {
    const old = new Date(Date.now() - 14 * 3600 * 1000).toISOString();
    vi.stubGlobal("fetch", fakeFetch({ "/health": { body: { status: "ok" } }, "/status.json": { body: { version: 1, generated_at: old, probes: { aha: { ok: true, status: 200, checked_at: old } } } } }));
    render(<App lang="en" page="status" />);
    await waitFor(() => expect(document.querySelector('[data-component="aha"]')).toHaveAttribute("data-state", "unknown"));
    expect(document.querySelector('[data-component="aha"]')).toHaveTextContent("too long ago to count");
    vi.unstubAllGlobals();
  });
});

describe("the services that are gone", () => {
  it.each(PAGES.flatMap((page) => LANGS.map((lang) => [page, lang] as const)))("%s in %s offers no workspace, no database and no early-access list", (page, lang) => {
    render(<App lang={lang} page={page} />);
    expect(document.body.textContent).not.toMatch(/workspace|工作区|supabase|postgres|early-access list|抢先体验名单/i);
  });
});

describe("the pricing page, live", () => {
  it("keeps the top-up button while top-ups are open", async () => {
    const fetch = fakeFetch({ "/api/v1/settings/public": { body: { code: 0, data: { payment_enabled: true, payment_balance_disabled: false } } } });
    vi.stubGlobal("fetch", fetch);
    render(<App lang="en" page="pricing" />);
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    expect(hrefOf("Add to your balance")).toEqual(["https://console.tokensbeat.com/purchase?tab=recharge"]);
    expect(screen.queryByText("Top-ups are paused on this site right now.")).toBeNull();
    vi.unstubAllGlobals();
  });

  it("drops it and says top-ups are paused when the settings say so", async () => {
    vi.stubGlobal("fetch", fakeFetch({ "/api/v1/settings/public": { body: { code: 0, data: { payment_enabled: true, payment_balance_disabled: true } } } }));
    render(<App lang="zh" page="pricing" />);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("本站目前暂停充值。"));
    expect(screen.queryByRole("link", { name: /充值余额/ })).toBeNull();
    vi.unstubAllGlobals();
  });
});
