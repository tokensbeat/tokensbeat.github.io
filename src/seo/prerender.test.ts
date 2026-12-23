import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { appPagePath, CONTENT_PAGES, DOC_SLUGS, LEGAL_UNLISTED, LETTER_IDS, type AppPage } from "@/content/routes";
import { PAGE_IDS, pagePath } from "@/content/site";
import * as examples from "@/content/examples";
import { nameModels } from "@/content/models";
import { SEO } from "@/content/seo";
import { assemble, files, pages, policyTags, sitePaths } from "@/entry-server";
import FACTS from "@/home/facts.json";
import { homeFacts, type Facts } from "@/home/facts";
import MODELS from "@/home/models.json";
import { LANGS, tagOf, type Lang } from "@/i18n";
import { readPlaza } from "@/lib/priceMap";
import { headTags, INDEXABLE, OG_IMAGE, pageUrl, SITE_URL, structuredData } from "@/seo/head";

const ROOT = path.resolve(import.meta.dirname, "../..");
const PAGES = pages(FACTS);
const LETTERS = LETTER_IDS.map((id) => `letter:${id}` as const);
const each = (ids: readonly AppPage[]) => ids.flatMap((id) => LANGS.map((lang) => [id, lang] as const));
const fileOf = (page: AppPage, lang: Lang) => `${appPagePath(page, lang).slice(1)}index.html`;
/** The dead pages' folders: none may come back. */
const GONE = ["agents", "build", "database", "storage", "supabase", "workspace"];

function written(file: string): string {
  const p = PAGES.find((x) => x.file === file)!;
  return assemble(readFileSync(path.join(ROOT, `${p.template}.html`), "utf8"), { ...p, body: p.render(), preload: ["/assets/font-abc.woff2"] });
}
const h1Of = (html: string) => /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)?.[1].replace(/<[^>]+>/g, "").trim();

/** What reads like a model's name: a family, at most one word, a version ("gpt-6.1-terra", "Claude Haiku 5.5", "MiniMax M4"). */
const MODEL_NAME =
  /\b(?:claude|gpt|chatgpt|gemini|nano[ -]banana|qwen|qwq|deepseek|glm|kimi|grok|llama|mistral|minimax|hunyuan|hy|seedance|seedream|wan|sora|veo|flux|jev)(?:[ -][a-z]+)?[ -]?[hmv]?\d[\w.-]*/gi;
const plain = (name: string) => name.toLowerCase().replace(/[ .]/g, "-").replace(/-+$/, "");
/** The model names in a page's HTML that are not on the price list; in code only a name a request can use counts. */
function strangers(html: string, facts: Facts): string[] {
  const ids = readPlaza({ groups: facts.groups })!.flatMap((g) => g.models.map((m) => m.name));
  const known = new Set(ids.flatMap((id) => [id, (MODELS as Record<string, string[]>)[id]?.[0] ?? id]).flatMap((name) => name.match(MODEL_NAME) ?? []).map(plain));
  const said = (tag: string) => [...tag.matchAll(/\s(?:alt|aria-label|content|placeholder|title)="([^"]*)"/g)].map((m) => m[1]).join("\n");
  const words = (part: string) => part.replace(/<[^>]+>/g, (tag) => `\n${said(tag)}\n`).replace(/&quot;|&#x27;/g, '"');
  const text = html.replace(/<(script|style)\b.*?<\/\1>/gs, "");
  const code = words([...text.matchAll(/<(pre|code)\b.*?<\/\1>/gs)].map((m) => m[0]).join("\n"));
  const asked = [...code.matchAll(/(?:\bmodel|_MODEL)"?\s*[:=]\s*["']?([\w.-]+)/g)].map((m) => m[1]);
  return [...new Set([...(code.match(MODEL_NAME) ?? []), ...asked].filter((name) => !ids.includes(name))), ...(words(text).match(MODEL_NAME) ?? []).filter((name) => !known.has(plain(name)))];
}

describe("the prerendered pages", () => {
  it("name no model that is not on the price list, nor does an example", () => {
    expect(strangers('<p>Use Qwen3.8, GPT-5.6 or Claude Opus 5.</p><img alt="Aha with Kimi K3">', FACTS)).toEqual(["Qwen3.8", "GPT-5.6", "Claude Opus 5.", "Kimi K3"]);
    expect(strangers("<pre>gpt-6.1 {&quot;model&quot;: &quot;deepseek-chat&quot;} ANTHROPIC_DEFAULT_OPUS_MODEL=claude-latest</pre>", FACTS)).toEqual(["gpt-6.1", "deepseek-chat", "claude-latest"]);
    expect(strangers('<p>GPT-6.1 Terra, Claude Haiku 5.5.</p><code>model = "gpt-6.1-terra"</code>', FACTS)).toEqual([]);
    for (const p of PAGES) expect(strangers(p.head + p.render(), FACTS), p.file).toEqual([]);
    for (const [name, code] of Object.entries(examples)) expect(strangers(`<pre>${nameModels(code, homeFacts(FACTS).named)}</pre>`, FACTS), name).toEqual([]);
  });

  it("are the site's pages, the guides, the legal documents and the letter's two in both languages, and the 404 page", () => {
    expect(PAGES.map((p) => p.file)).toEqual([...each([...PAGE_IDS, ...CONTENT_PAGES, ...LETTERS]).map(([page, lang]) => fileOf(page, lang)), "404.html"]);
    const all = PAGES.map((p) => p.file);
    for (const f of ["index.html", "zh/index.html", "pricing/index.html", "docs/index.html", "zh/docs/troubleshooting/index.html", "legal/terms/index.html", "zh/legal/privacy/index.html", "legal/admin-compliance/index.html", "letter/confirm/index.html", "zh/letter/unsubscribe/index.html"]) {
      expect(all).toContain(f);
    }
    expect(all).not.toContain("docs/quickstart/index.html");
    for (const slug of GONE) expect(all.some((f) => f.split("/").includes(slug)), slug).toBe(false);
  });

  it("are the build for tokensbeat.com, for search engines, but for the pages that say noindex", () => {
    expect(SITE_URL).toBe("https://tokensbeat.com");
    expect(INDEXABLE).toBe(true);
    for (const p of PAGES) {
      const hidden = p.file === "404.html" || p.file.includes("letter/") || LEGAL_UNLISTED.some((id) => p.file.includes(`legal/${id}/`));
      expect(p.head.includes('name="robots" content="noindex"'), p.file).toBe(hidden);
    }
  });

  it("send React only where it is needed: the home page and the letter's pages have their own small scripts", () => {
    for (const p of PAGES) {
      const own = p.file === "index.html" || p.file === "zh/index.html" ? "home" : p.file.includes("letter/") ? "letter" : "index";
      expect(p.template, p.file).toBe(own);
      expect(p.render().includes('<div id="root" data-page="'), p.file).toBe(own === "index");
    }
  });

  describe.each(each(PAGE_IDS))("%s in %s", (page, lang) => {
    const id = page as (typeof PAGE_IDS)[number];
    const html = written(fileOf(id, lang));

    it("has its language and one h1, between the head and the foot", () => {
      expect(html).toContain(`<html lang="${tagOf(lang)}" data-theme="light">`);
      expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
      expect(h1Of(html)).toBeTruthy();
      expect(html.indexOf('<header class="top">')).toBeGreaterThan(0);
      expect(html.indexOf('<header class="top">')).toBeLessThan(html.indexOf("<main"));
      expect(html.indexOf('<footer class="foot">')).toBeGreaterThan(html.indexOf("</main>"));
    });

    it("has its title, description, canonical and alternates", () => {
      const seo = SEO[id][lang];
      expect(html).toContain(`<title>${seo.title.replace(/'/g, "&#39;")}</title>`);
      expect(html).toContain(`<meta name="description" content="${seo.description.replace(/'/g, "&#39;")}" />`);
      expect(html).toContain(`<link rel="canonical" href="${SITE_URL}${pagePath(id, lang)}" />`);
      expect(html).toContain(`<link rel="alternate" hreflang="en" href="${SITE_URL}${pagePath(id, "en")}" />`);
      expect(html).toContain(`<link rel="alternate" hreflang="zh-CN" href="${SITE_URL}${pagePath(id, "zh")}" />`);
      expect(html).toContain(`<link rel="alternate" hreflang="x-default" href="${SITE_URL}${pagePath(id, "en")}" />`);
      expect(html).toContain(`<meta property="og:locale" content="${lang === "zh" ? "zh_CN" : "en_US"}" />`);
      expect(html).toContain(`<meta property="og:image" content="${SITE_URL}${OG_IMAGE[lang]}" />`);
      expect(html).not.toMatch(/<!--(head|body)-->/);
    });

    it("gives structured data that parses", () => {
      const scripts = [...headTags(id, lang).matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
      expect(scripts).toEqual(structuredData(id, lang));
      expect(scripts.find((s) => s["@type"] === "WebPage").inLanguage).toBe(tagOf(lang));
    });
  });

  it("call the site TokensBeat in both languages", () => {
    for (const file of ["index.html", "zh/index.html"]) {
      expect(h1Of(written(file))).toMatch(/TokensBeat$/);
      expect(written(file)).toMatch(/<title>TokensBeat[:：]/);
      expect(written(file)).not.toContain("鑫光一闪");
    }
  });

  it("keep what reads like a mail address from being hidden on the way", () => {
    for (const file of ["index.html", "docs/images/index.html", "zh/docs/images/index.html"]) {
      const [before, inside, after] = written(file).split(/<!--\/?email_off-->/);
      expect(before, file).toMatch(/<body>\s*$/);
      expect(inside, file).toContain("</footer>");
      expect(after, file).toMatch(/<\/body>/);
    }
    expect(written("docs/images/index.html")).toContain("image=@lighthouse.png");
  });

  it("carry a dollar sign as it is", () => {
    expect(written("index.html")).toContain("starts at $5 by card and at $15 in USDT");
  });

  it("point Open Graph at social cards that exist (public/og)", () => {
    for (const lang of LANGS) expect(existsSync(path.join(ROOT, "public", OG_IMAGE[lang])), OG_IMAGE[lang]).toBe(true);
  });

  it("say that no subscription is needed, never that there is none", () => {
    const said = PAGES.filter((p) => !p.file.includes("legal/")).map((p) => p.head + p.render());
    for (const html of said) expect(html).not.toMatch(/\bno subscriptions?\b(?! needed)|没有订阅|不用订阅/i);
    for (const file of ["index.html", "pricing/index.html"]) {
      expect(PAGES.find((p) => p.file === file)!.render()).toMatch(/no subscription needed/i);
      expect(PAGES.find((p) => p.file === `zh/${file}`)!.render()).toContain("无需订阅");
    }
  });

  it("are published with the mark the daily letter's mails show, which no page names", () => {
    expect(existsSync(path.join(ROOT, "public/brand/tokensbeat-mark-96.png"))).toBe(true);
  });

  it("mark the 404 page for the client", () => {
    const html = written("404.html");
    expect(html).toContain('<div id="root" data-page="404"');
    expect(html).toContain("Page not found.");
  });

  it("carry the models they name on the root React hydrates", () => {
    const models = / data-models="([^"]+)"/.exec(written("docs/codex/index.html"))![1].replace(/&quot;/g, '"');
    expect(JSON.parse(models)).toEqual(homeFacts(FACTS).named);
  });

  it("are in the sitemap in both languages, each with its alternates; the unlisted ones are not", () => {
    const xml = files["sitemap.xml"]();
    for (const id of PAGE_IDS) for (const l of LANGS) expect(xml).toContain(`<loc>${pageUrl(id, l)}</loc>`);
    for (const zh of ["", "/zh"]) for (const p of ["/docs/", "/docs/claude-code/", "/legal/terms/", "/legal/privacy/"]) expect(xml).toContain(`<loc>${SITE_URL}${zh}${p}</loc>`);
    expect(xml).not.toMatch(new RegExp(`admin-compliance|/letter/|/(?:${GONE.join("|")})/`));
    const entries = PAGE_IDS.length + DOC_SLUGS.length + 2;
    expect(xml.match(/<url>/g)).toHaveLength(entries * 2);
    expect(xml.match(/hreflang="x-default"/g)).toHaveLength(entries * 2);
    expect(files["robots.txt"]()).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);
  });

  it("let every search engine in and keep robots that train AI models out", () => {
    const out = [...files["robots.txt"]().matchAll(/^User-agent: (\S+)\nDisallow: \/$/gm)].map(([, name]) => name);
    expect(out).toEqual(expect.arrayContaining(["GPTBot", "ClaudeBot", "CCBot", "Google-Extended", "Bytespider"]));
    for (const engine of ["*", "Googlebot", "bingbot", "Baiduspider", "YandexBot", "Applebot"]) expect(out).not.toContain(engine);
  });

  it("start the 404 page with the script that sends old addresses where they live now", () => {
    const html = written("404.html");
    const head = html.slice(0, html.indexOf("</head>"));
    expect(head.indexOf("<script>(function(){try{var to=")).toBeGreaterThan(0);
    expect(head.indexOf("<script>(function(){try{var to=")).toBeLessThan(head.indexOf("<title>"));
    expect(head).toContain("https://console.tokensbeat.com");
    expect(sitePaths()).toContain("/zh/docs/codex/");
    expect(sitePaths()).toContain("/legal/terms/");
  });

  it("get policy tags with every inline script's hash and the API origin the live checks call", () => {
    const tags = policyTags(["sha256-abc", "sha256-def"]);
    expect(tags).toContain('<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; ');
    expect(tags).toContain("script-src 'self' https://static.cloudflareinsights.com 'sha256-abc' 'sha256-def';");
    expect(tags).toContain('<meta name="referrer" content="strict-origin-when-cross-origin" />');
  });
});

// After a build: the files themselves (HOME_DIST, else dist/). Skipped on a tree that has not been built.
const DIST = process.env.HOME_DIST ? path.resolve(process.env.HOME_DIST) : path.join(ROOT, "dist");
const built = existsSync(path.join(DIST, "letter", "confirm", "index.html"));
const read = (file: string) => readFileSync(path.join(DIST, file), "utf8");
describe.skipIf(!built)("the built site", () => {
  it.each(PAGES.map((p) => p.file))("%s has its language, its h1 and every file it names", (file) => {
    const html = read(file);
    expect(html).toContain(`<html lang="${PAGES.find((p) => p.file === file)!.lang}"`);
    expect(h1Of(html)).toBeTruthy();
    const named = [...html.matchAll(/(?:src|href|srcset|srcSet)="(\/[^"#?]+\.\w+)"/g)].map((m) => m[1]);
    expect(named.length).toBeGreaterThan(3);
    for (const f of named) expect(existsSync(path.join(DIST, f)), f).toBe(true);
    expect(html).not.toMatch(/<!--(head|body|light)-->/);
  });

  it("links inside itself only to pages and places that are there", () => {
    const HERE = "https://here.example";
    const places = new Map(PAGES.map(({ file }) => [file, new Set([...read(file).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
    let links = 0;
    for (const { file } of PAGES) {
      for (const [, href] of read(file).matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
        const to = new URL(href.replace(/&amp;/g, "&"), `${HERE}/${file.replace(/index\.html$/, "")}`);
        if (to.origin !== HERE) continue;
        links++;
        const page = places.get(to.pathname.endsWith("/") ? `${to.pathname.slice(1)}index.html` : to.pathname.slice(1));
        expect(page, `${file} -> ${href}`).toBeDefined();
        if (to.hash) expect(page!.has(decodeURIComponent(to.hash.slice(1))), `${file} -> ${href}`).toBe(true);
      }
    }
    expect(links).toBeGreaterThan(1000);
  });

  it("has no template, no server script and no page of the removed ones", () => {
    expect(readdirSync(DIST).filter((f) => f.endsWith(".html")).sort()).toEqual(["404.html", "index.html"]);
    for (const slug of GONE) for (const dir of [slug, `zh/${slug}`]) expect(existsSync(path.join(DIST, dir)), dir).toBe(false);
    expect(readdirSync(path.join(DIST, "assets")).filter((f) => /entry-server/.test(f))).toEqual([]);
  });

  it("has the 404 page, robots.txt, the sitemap of an indexable build, the facts and no other host's config", () => {
    const indexable = read("robots.txt").includes("Sitemap:");
    if (indexable) expect(read("sitemap.xml").match(/<url>/g)).toHaveLength((PAGE_IDS.length + DOC_SLUGS.length + 2) * 2);
    else expect(existsSync(path.join(DIST, "sitemap.xml"))).toBe(false);
    expect(existsSync(path.join(DIST, "staticwebapp.config.json"))).toBe(false);
  });

  it("names the models of the facts it publishes: the next build's last good ones", () => {
    const { makers } = homeFacts(JSON.parse(read("facts.json")));
    for (const { name } of makers.flatMap((m) => m.models)) expect(read("index.html")).toContain(`<li>${name} `);
  });

  it("names no model that is not on the price list it was built from", () => {
    const facts = JSON.parse(read("facts.json"));
    for (const { file } of PAGES) expect(strangers(read(file), facts), file).toEqual([]);
  });

  it("allows every inline script of every page by its hash in the policy the page carries first", () => {
    for (const { file } of PAGES) {
      const html = read(file);
      const head = html.slice(0, html.indexOf("</head>"));
      const policy = /<meta http-equiv="Content-Security-Policy" content="([^"]+)" \/>/.exec(head)?.[1];
      expect(policy, file).toBeDefined();
      expect(head.indexOf("Content-Security-Policy"), file).toBeLessThan(head.indexOf("<script"));
      const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
      expect(scripts.length, file).toBeGreaterThan(0);
      for (const m of scripts) expect(policy, file).toContain(`'sha256-${createHash("sha256").update(m[1], "utf8").digest("base64")}'`);
    }
  });
});
