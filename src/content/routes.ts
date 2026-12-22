/**
 * Every address the site prerenders, beyond its own pages (./site.ts): the docs and the legal documents that
 * tokensbeat.com has always had at /docs and /legal/<id> (the Vue site's DocsView and LegalDocumentView), now pages of
 * this site in English and Chinese, and the daily letter's two small pages:
 *   /docs/                    the quickstart (the Vue site's /docs)      /zh/docs/
 *   /docs/<slug>/             every other guide                          /zh/docs/<slug>/
 *   /legal/<id>/              terms, privacy, admin-compliance           /zh/legal/<id>/
 *   /letter/<id>/             confirm, unsubscribe                       /zh/letter/<id>/
 * The words live in src/docs/data.ts, loaded only by the pages that show them (src/main.tsx); this module is the light
 * part every page needs (addresses). An "app page" is one of the site's own, a content page ("docs:<slug>",
 * "legal:<id>"), one of the letter's ("letter:<id>") or the 404 page; the client learns which from the root's data-page.
 */
import type { Lang } from "@/i18n";
import { pagePath, type PageId } from "./site";

/** The guides, in the docs' order (src/docs/data.ts DOC_ARTICLES must list exactly these, in this order). */
export const DOC_SLUGS = [
  "quickstart",
  "account",
  "api-keys",
  "models",
  "billing",
  "usage",
  "codex",
  "claude-code",
  "windows-wsl",
  "agent",
  "chat-completions",
  "responses",
  "images",
  "sdks",
  "compatible-apps",
  "errors",
  "troubleshooting",
] as const;
export type DocSlug = (typeof DOC_SLUGS)[number];
/** The guide /docs/ shows (the Vue site's /docs was the quickstart; /docs/quickstart redirects there). */
export const DOCS_HOME: DocSlug = "quickstart";

/** The legal documents (docs/legal/<id>.<lang>.md). admin-compliance is for operators: noindex, not in the sitemap. */
export const LEGAL_IDS = ["terms", "privacy", "admin-compliance"] as const;
export type LegalId = (typeof LEGAL_IDS)[number];
export const LEGAL_UNLISTED: readonly LegalId[] = ["admin-compliance"];

/** The daily letter's two small pages, where its mails' links lead (src/home/Letter.tsx): noindex, not in the sitemap. */
export const LETTER_IDS = ["confirm", "unsubscribe"] as const;
export type LetterId = (typeof LETTER_IDS)[number];

export type ContentPage = `docs:${DocSlug}` | `legal:${LegalId}`;
export type LetterPage = `letter:${LetterId}`;
export type AppPage = PageId | ContentPage | LetterPage | "404";

export const CONTENT_PAGES: readonly ContentPage[] = [
  ...DOC_SLUGS.map((s) => `docs:${s}` as const),
  ...LEGAL_IDS.map((id) => `legal:${id}` as const),
];

export function isContentPage(page: string): page is ContentPage {
  return (CONTENT_PAGES as readonly string[]).includes(page);
}

const prefix = (lang: Lang) => (lang === "zh" ? "/zh" : "");

/** A guide's address: /docs/ for the quickstart, /docs/<slug>/ for the others (/zh/… in Chinese). */
export function docPath(slug: DocSlug, lang: Lang): string {
  return `${prefix(lang)}/docs/${slug === DOCS_HOME ? "" : `${slug}/`}`;
}

/** A legal document's address: /legal/<id>/ (/zh/legal/<id>/ in Chinese). */
export function legalPath(id: LegalId, lang: Lang): string {
  return `${prefix(lang)}/legal/${id}/`;
}

/** Any app page's address in a language; the 404 page has none of its own (the homepage's). */
export function appPagePath(page: AppPage, lang: Lang): string {
  if (page === "404") return pagePath("home", lang);
  if (page.startsWith("docs:")) return docPath(page.slice(5) as DocSlug, lang);
  if (page.startsWith("legal:")) return legalPath(page.slice(6) as LegalId, lang);
  if (page.startsWith("letter:")) return `${prefix(lang)}/letter/${page.slice(7)}/`;
  return pagePath(page as PageId, lang);
}
