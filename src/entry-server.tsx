/**
 * The server build (vite build --ssr), for scripts/prerender.mjs and the dev server only: each page in each language as
 * HTML, with its head, between the common head and foot (src/page/chrome.tsx), which no page renders again in the
 * browser. The home page and the letter's two pages are written once and stay as they are; the others (the product
 * pages, the docs' guides, the legal documents, the 404 page with the script that sends old addresses where they live
 * now) are hydrated by src/main.tsx. Also robots.txt, sitemap.xml and the pages' policy tags (src/seo/policy.ts, written
 * once the pages' inline scripts are known). Never shipped to the browser.
 */
import { StrictMode } from "react";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { App } from "./App";
import { ModelsContext } from "./content/models";
import { appPagePath, CONTENT_PAGES, isContentPage, LETTER_IDS, type AppPage, type LetterId } from "./content/routes";
import { PAGE_IDS, type PageId } from "./content/site";
import { CONTENT_DATA, withModels } from "./docs/data";
import { contentEntries, contentHead } from "./docs/head";
import { homeFacts, inWords, type Facts } from "./home/facts";
import { Home, LETTER_API } from "./home/Home";
import { Letter } from "./home/Letter";
import { sayIn } from "./home/words";
import { LANGS, tagOf, type Lang } from "./i18n";
import { Foot, Head } from "./page/chrome";
import { API_ORIGIN } from "./page/live";
import { escapeHtml, headTags, INDEXABLE, pageEntries, robotsTxt, sitemapXml } from "./seo/head";
import { movedScript, movedTables } from "./seo/moved";
import { policyTags as policyTagsFor } from "./seo/policy";

export { homeFacts } from "./home/facts";
export { assemble } from "./seo/assemble";
export { movedTables, movedTarget } from "./seo/moved";

export interface PrerenderPage {
  /** The file under dist/: index.html, zh/index.html, pricing/index.html, docs/codex/index.html… */
  file: string;
  /** The template it is written into, by name. */
  template: "index" | "home" | "letter";
  /** <html lang>. */
  lang: string;
  /** The tags after the viewport meta. */
  head: string;
  /** What stands in the <body>. */
  render: () => string;
}

/** Every address search engines may hold, in the site's order: its pages, the guides and the legal documents. */
const PAGES: readonly AppPage[] = [...PAGE_IDS, ...CONTENT_PAGES];

/** Every prerendered page's address ("/", "/zh/docs/codex/"…): the redirect script canonicalises their case. */
export function sitePaths(): string[] {
  return PAGES.flatMap((page) => LANGS.map((lang) => appPagePath(page, lang)));
}

export function pages(facts: Facts): PrerenderPage[] {
  const numbers = homeFacts(facts);
  const models = numbers.named;
  const content = withModels(CONTENT_DATA, models);
  const write = (page: AppPage, lang: Lang, template: PrerenderPage["template"], head: string, own: () => string): PrerenderPage => ({
    file: page === "404" ? "404.html" : `${appPagePath(page, lang).slice(1)}index.html`,
    template,
    lang: tagOf(lang),
    head,
    render: () => renderToStaticMarkup(<Head page={page} lang={lang} />) + own() + renderToStaticMarkup(<Foot page={page} lang={lang} facts={facts} />),
  });
  const hydrated = (page: AppPage, lang: Lang) => () => {
    const app = (
      <StrictMode>
        <ModelsContext value={models}>
          <App lang={lang} page={page} content={isContentPage(page) ? content : null} />
        </ModelsContext>
      </StrictMode>
    );
    return `<div id="root" data-page="${page}" data-models="${escapeHtml(JSON.stringify(models))}">${renderToString(app)}</div>`;
  };
  const letterHead = (id: LetterId, lang: Lang) =>
    [`<title>${escapeHtml(sayIn(lang)(id === "confirm" ? "lc-title" : "lu-title"))}</title>`, `<meta name="robots" content="noindex" />`].join("\n    ");
  return [
    ...LANGS.map((lang) =>
      write("home", lang, "home", headTags("home", lang, { makers: inWords(numbers.makers.size, lang) }), () => renderToStaticMarkup(<Home lang={lang} facts={numbers} />)),
    ),
    ...PAGES.slice(1).flatMap((page) =>
      LANGS.map((lang) => write(page, lang, "index", isContentPage(page) ? contentHead(page, lang) : headTags(page as PageId, lang), hydrated(page, lang))),
    ),
    ...LETTER_IDS.flatMap((id) => LANGS.map((lang) => write(`letter:${id}`, lang, "letter", letterHead(id, lang), () => renderToStaticMarkup(<Letter id={id} lang={lang} />)))),
    // The 404 page starts with the script that sends an old address where it lives now, before anything renders.
    write(
      "404",
      "en",
      "index",
      [`<script>${movedScript(movedTables(sitePaths()))}</script>`, `<title>Page not found · TokensBeat</title>`, `<meta name="robots" content="noindex" />`].join("\n    "),
      hydrated("404", "en"),
    ),
  ];
}

/** robots.txt always; sitemap.xml in an indexable build only (a preview's pages say noindex: src/seo/head.ts). */
export const files: Record<string, () => string> = {
  "robots.txt": robotsTxt,
  ...(INDEXABLE ? { "sitemap.xml": () => sitemapXml([...pageEntries(PAGE_IDS), ...contentEntries()]) } : {}),
};

/**
 * The policy tags every page carries, for pages whose inline scripts hash to `hashes` (scripts/prerender.mjs computes
 * them), calling this build's API origin (src/page/live.ts) and, once sign-up is open, the letter's.
 */
export function policyTags(hashes: readonly string[]): string {
  return policyTagsFor({ hashes, connect: [API_ORIGIN, LETTER_API && new URL(LETTER_API).origin].filter(Boolean) });
}

export { API_ORIGIN, INDEXABLE };
export { SITE_URL } from "./seo/head";
