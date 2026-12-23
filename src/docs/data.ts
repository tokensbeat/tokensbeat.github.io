/**
 * The words of the content pages (the docs and the legal documents), in one module: src/main.tsx imports it before it
 * hydrates such a page (so the other pages' script never carries them) and the prerender imports it directly.
 */
import { nameModels, type NamedModels } from "@/content/models";
import { DOC_ARTICLES, DOC_GROUPS, DOCS_UI, type DocArticle } from "./articles";
import { LEGAL_DOCS } from "./legal";

export const CONTENT_DATA = { articles: DOC_ARTICLES, groups: DOC_GROUPS, ui: DOCS_UI, legal: LEGAL_DOCS };
export type ContentData = typeof CONTENT_DATA;

/** The same words with the price list's models in them. */
export function withModels(data: ContentData, models: NamedModels): ContentData {
  const articles = JSON.parse(JSON.stringify(data.articles), (_, value) => (typeof value === "string" ? nameModels(value, models) : value)) as DocArticle[];
  for (const article of articles) for (const section of article.sections) for (const block of section.blocks) if (block.type === "models") block.makers = models.makers;
  return { ...data, articles };
}
