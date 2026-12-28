import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { App } from "@/App";
import { assemble, pages } from "@/entry-server";
import { appPagePath, CONTENT_PAGES, DOC_SLUGS, docPath, LEGAL_IDS, legalPath, type ContentPage } from "@/content/routes";
import { HELP_GUIDES, PAGE_IDS } from "@/content/site";
import { C } from "@/content/copy";
import { homeFacts } from "@/home/facts";
import FACTS from "@/home/facts.json";
import { LANGS, missingZh, tagOf, translate } from "@/i18n";
import { CONTENT_DATA, withModels } from "./data";
import { contentEntries, contentMeta } from "./head";
import { LEGAL_DOCS } from "./legal";
import { resolveContentHref } from "./links";
import { renderMarkdown } from "./markdown";

const ROOT = path.resolve(import.meta.dirname, "../..");
const TEMPLATE = readFileSync(path.join(ROOT, "index.html"), "utf8");
const { named } = homeFacts(FACTS);
const DATA = withModels(CONTENT_DATA, named);
const { articles } = DATA;
/** Every address of this site a guide or a legal document may link to. */
const KNOWN = new Set([...PAGE_IDS, ...CONTENT_PAGES].flatMap((p) => LANGS.map((l) => appPagePath(p, l))));

describe("the docs", () => {
  it("has every guide of /docs, in its order, at its address", () => {
    expect(articles.map((a) => a.slug)).toEqual([...DOC_SLUGS]);
    expect(docPath("quickstart", "en")).toBe("/docs/");
    expect(docPath("codex", "zh")).toBe("/zh/docs/codex/");
  });

  it("fills the price list's models into every example, and lists them all", () => {
    expect(JSON.stringify(articles)).not.toMatch(/\{(gpt|claude|sonnet|opus|image)\}/);
    const code = (slug: string) => articles.find((a) => a.slug === slug)!.sections.flatMap((s) => s.blocks.flatMap((b) => (b.type === "code" ? [b.code] : [])));
    expect(code("codex").join("\n")).toContain(`model = "${named.gpt}"`);
    for (const [size, model] of [["OPUS", named.opus], ["SONNET", named.sonnet], ["HAIKU", named.claude]]) expect(code("claude-code").filter((c) => new RegExp(`${size}_MODEL"?(?: = |: |=)"${model}"`).test(c)), size).toHaveLength(3);
    expect(code("images").filter((c) => c.includes(named.image))).toHaveLength(3);
    const { container } = render(<App lang="en" page="docs:models" content={DATA} />);
    expect([...container.querySelectorAll("#groups code")].map((c) => c.textContent)).toEqual(named.makers.flatMap((m) => m.models));
  });

  it("calls a guide what the help page calls it", () => {
    for (const { id } of HELP_GUIDES) for (const lang of LANGS) expect(articles.find((a) => a.slug === id)!.title[lang], id).toBe(translate(lang, C.help.guides[id]));
    expect(C.help.guides.lead).toContain(String(articles.length));
  });

  it("tells one story of the account: in the console, one kind of key, no balance in Aha", () => {
    // No sentence locates the account on the bare tokensbeat.com, and none sells what isn't there any more.
    expect(JSON.stringify(articles)).not.toMatch(/(?<![\w./@-])tokensbeat\.com(?![\w/])/);
    expect(JSON.stringify(articles)).not.toMatch(/best price|official only|key plan|最优价格|仅官方|方案|Aha Code|news\.tokensbeat|subscription|订阅/i);
    const quickstart = articles.find((a) => a.slug === "quickstart")!.sections.find((s) => s.id === "prepare")!;
    expect(quickstart.blocks.flatMap((b) => (b.type === "links" ? b.items.map((i) => i.href) : []))).toEqual(["/login", "/purchase", "/keys"]);
    expect(resolveContentHref("/login", "zh")!.href).toBe("https://console.tokensbeat.com/login?lang=zh");
  });

  it("writes the brand TokensBeat everywhere", () => {
    expect(JSON.stringify(CONTENT_DATA)).not.toMatch(/Tokensbeat/);
  });

  it.each(LANGS)("resolves every link of every guide and legal document in %s", (lang) => {
    const hrefs = articles.flatMap((a) => a.sections.flatMap((s) => s.blocks.flatMap((b) => (b.type === "links" ? b.items.map((i) => i.href) : []))));
    const legalLinks = LEGAL_IDS.flatMap((id) => [...LEGAL_DOCS[id].markdown[lang].matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]));
    expect(hrefs.length).toBeGreaterThan(30);
    for (const href of [...hrefs, ...legalLinks]) {
      const to = resolveContentHref(href, lang);
      expect(to, href).not.toBeNull();
      // A link to a section (#id) is its page's address plus the section's anchor (ContentPage gives sections their ids).
      if (to!.href.startsWith("/")) expect(KNOWN.has(to!.href.split("#")[0]), `${href} -> ${to!.href}`).toBe(true);
      if (to!.href.startsWith("https://console.tokensbeat.com")) expect(new URL(to!.href).searchParams.get("lang"), href).toBe(lang === "zh" ? "zh" : null);
    }
    expect(resolveContentHref("/docs/billing", lang)!.href).toBe(docPath("billing", lang));
    expect(resolveContentHref("/legal/terms", lang)!.href).toBe(legalPath("terms", lang));
    expect(resolveContentHref("/keys", lang)!.href).toBe(`https://console.tokensbeat.com/keys${lang === "zh" ? "?lang=zh" : ""}`);
    expect(resolveContentHref("javascript:alert(1)", lang)).toBeNull();
    expect(resolveContentHref("//evil.example", lang)).toBeNull();
  });
});

describe("the legal documents", () => {
  it.each(LEGAL_IDS.flatMap((id) => LANGS.map((lang) => [id, lang] as const)))("%s in %s: every placeholder filled, the version line out", (id, lang) => {
    const doc = LEGAL_DOCS[id];
    expect(doc.markdown[lang]).not.toMatch(/\{\{/);
    expect(doc.markdown[lang]).not.toMatch(/^\s*(Version|版本)[:：]/m);
    expect(doc.markdown[lang]).not.toMatch(/^#\s/);
    expect(doc.markdown[lang]).not.toMatch(/Tokensbeat/);
  });

  it("prints the version as the date and our address where the contact line is", () => {
    expect(LEGAL_DOCS.terms.updated.en).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(LEGAL_DOCS.privacy.updated.zh).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(LEGAL_DOCS["admin-compliance"].updated.en).toBe("");
    for (const id of ["terms", "privacy"] as const) {
      for (const lang of LANGS) {
        expect(LEGAL_DOCS[id].markdown[lang]).toMatch(/TokensBeat — \[info@tokensbeat\.com\]\(mailto:info@tokensbeat\.com\)$/);
        const html = renderMarkdown(LEGAL_DOCS[id].markdown[lang], (href) => resolveContentHref(href, lang));
        expect(html).toContain('TokensBeat — <a href="mailto:info@tokensbeat.com">info@tokensbeat.com</a>');
      }
    }
    expect(LEGAL_DOCS.terms.markdown.en).toContain("the API at api.tokensbeat.com, Aha at aha.tokensbeat.com and Aha Work");
    expect(LEGAL_DOCS.terms.markdown.en).toContain("the operator of tokensbeat.com (\"we\") about TokensBeat:");
  });
});

describe("the Markdown of the legal documents", () => {
  const link = (href: string) => (href.startsWith("/") ? { href: `/x${href}`, external: false } : href.startsWith("https://") ? { href, external: true } : null);

  it("renders headings under the page's h1, paragraphs, lists, tables, emphasis and links", () => {
    const html = renderMarkdown(
      "## 1. Title\n\nA **bold** and *slanted* line\ncontinued, with `code`.\n\n- one\n- two [link](/legal/terms)\n  more of two\n\n1. first\n2. second\n\n| A | B |\n| --- | --- |\n| a | [out](https://x.example) |\n\n### Sub",
      link,
    );
    expect(html).toContain("<h2>1. Title</h2>");
    expect(html).toContain("<p>A <strong>bold</strong> and <em>slanted</em> line continued, with <code>code</code>.</p>");
    expect(html).toContain('<ul><li>one</li><li>two <a href="/x/legal/terms">link</a> more of two</li></ul>');
    expect(html).toContain("<ol><li>first</li><li>second</li></ol>");
    expect(html).toContain('<th scope="col">A</th>');
    expect(html).toContain('<td><a href="https://x.example" target="_blank" rel="noopener noreferrer">out</a></td>');
    expect(html).toContain("<h3>Sub</h3>");
  });

  it("escapes every character of the text and keeps no link the page does not allow", () => {
    const html = renderMarkdown('<script>alert("x")</script> & [bad](javascript:alert(1)) [ok](/a?b=1&c="2")', link);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; bad) ");
    expect(html).not.toContain("javascript");
    expect(html).toContain('href="/x/a?b=1&amp;c=&quot;2&quot;"');
  });

  it("renders every legal document with links in its own language", () => {
    for (const id of LEGAL_IDS) {
      for (const lang of LANGS) {
        const html = renderMarkdown(LEGAL_DOCS[id].markdown[lang], (href) => resolveContentHref(href, lang));
        expect(html).not.toMatch(/\[[^\]]+\]\(/); // no Markdown link left unrendered
        if (id === "terms") expect(html).toContain(`href="${legalPath("privacy", lang)}"`);
      }
    }
  });
});

describe.each(CONTENT_PAGES.flatMap((page) => LANGS.map((lang) => [page, lang] as const)))("%s in %s", (page, lang) => {
  it("renders one h1 named by the main landmark", () => {
    render(<App lang={lang} page={page} content={DATA} />);
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(screen.getByRole("main")).toHaveAttribute("aria-labelledby", h1s[0].id);
    expect(document.body.textContent).not.toMatch(/Tokensbeat/);
  });

  it("has a head with its own canonical and alternates", () => {
    const meta = contentMeta(page as ContentPage, lang);
    expect(meta.urls[lang]).toBe(`https://tokensbeat.com${appPagePath(page, lang)}`);
    expect(meta.title).toMatch(/TokensBeat/);
    expect(meta.noindex ?? false).toBe(page === "legal:admin-compliance");
  });
});

describe("the content pages' prerender", () => {
  it("has Chinese for every word the Chinese pages show (the docs' words are their own, both languages)", () => {
    for (const page of CONTENT_PAGES) {
      missingZh.clear();
      renderToString(createElement(App, { lang: "zh", page, content: DATA }));
      expect([...missingZh], page).toEqual([]);
    }
  });

  it("writes the page id for the client, the language, the guide's title and its sections", () => {
    const p = pages(FACTS).find((x) => x.file === "zh/docs/codex/index.html")!;
    const html = assemble(TEMPLATE, { ...p, body: p.render() });
    expect(html).toContain(`<html lang="${tagOf("zh")}" data-theme="light">`);
    expect(html).toContain('<div id="root" data-page="docs:codex"');
    expect(html).toContain('<link rel="canonical" href="https://tokensbeat.com/zh/docs/codex/" />');
    expect(html).toContain('<link rel="alternate" hreflang="en" href="https://tokensbeat.com/docs/codex/" />');
    const codex = articles.find((a) => a.slug === "codex")!;
    expect(html).toContain(codex.title.zh);
    for (const s of codex.sections) expect(html).toContain(`id="${s.id}"`);
  });

  it("writes a legal document as HTML with its date", () => {
    const p = pages(FACTS).find((x) => x.file === "legal/privacy/index.html")!;
    const html = assemble(TEMPLATE, { ...p, body: p.render() });
    expect(html).toContain('data-page="legal:privacy"');
    expect(html).toContain("<h2>1. Data we collect</h2>");
    expect(html).toContain(`Updated: ${LEGAL_DOCS.privacy.updated.en}`);
    expect(html).toContain('href="/legal/terms/"');
  });

  it("lists the guides and the terms and privacy in the sitemap, not the operators' commitment", () => {
    const entries = contentEntries();
    expect(entries).toHaveLength(DOC_SLUGS.length + 2);
    expect(entries.map((e) => e.en)).toContain("https://tokensbeat.com/legal/terms/");
    expect(entries.map((e) => e.zh)).toContain("https://tokensbeat.com/zh/docs/");
    expect(JSON.stringify(entries)).not.toContain("admin-compliance");
  });
});
