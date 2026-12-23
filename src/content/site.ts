/**
 * The site's own pages and the facts and code they print. Words live in ./copy.ts, the home page's in
 * src/home/words.json, the examples in ./examples.ts.
 *
 * Addresses: each page is a folder, /<slug>/ in English and /zh/<slug>/ in Chinese (the home page / and /zh/), each
 * prerendered (scripts/prerender.mjs). The docs and the legal documents are pages of this site too (./routes.ts).
 */
import type { Lang } from "@/i18n";
import { CHAT_CURL, CHAT_NODE, CHAT_PYTHON, CODEX_CONFIG } from "./examples";

/** Every page's folder, in the site's order; "" is the home page. */
const SLUGS = {
  home: "",
  models: "ai-models",
  aha: "aha",
  help: "help",
  status: "status",
  pricing: "pricing",
  // The visitor chooses the console or Aha; invite links (?aff=CODE) lead here.
  start: "start",
} as const;

export type PageId = keyof typeof SLUGS;
export const PAGE_IDS = Object.keys(SLUGS) as PageId[];

/** A page's address in a language: /, /zh/, /pricing/, /zh/pricing/. */
export function pagePath(id: PageId, lang: Lang): string {
  return `/${lang === "zh" ? "zh/" : ""}${SLUGS[id] && `${SLUGS[id]}/`}`;
}

/** The docs guides the help page lists, by their slug (/docs/<id>/: ./routes.ts DOC_SLUGS). */
export const HELP_GUIDES = [
  { id: "quickstart", group: "start" },
  { id: "api-keys", group: "start" },
  { id: "billing", group: "start" },
  { id: "usage", group: "start" },
  { id: "models", group: "api" },
  { id: "chat-completions", group: "api" },
  { id: "responses", group: "api" },
  { id: "images", group: "api" },
  { id: "sdks", group: "api" },
  { id: "codex", group: "tools" },
  { id: "claude-code", group: "tools" },
  { id: "compatible-apps", group: "tools" },
  { id: "agent", group: "tools" },
  { id: "errors", group: "fix" },
  { id: "troubleshooting", group: "fix" },
] as const;

/** The API's addresses for text, pictures and film (the docs' "Models and pricing" has the rest). */
export const API_STYLES = [
  { id: "chat", path: "/v1/chat/completions" },
  { id: "responses", path: "/v1/responses" },
  { id: "messages", path: "/v1/messages" },
  { id: "images", path: "/v1/images/generations" },
  { id: "edits", path: "/v1/images/edits" },
  { id: "videos", path: "/v1/videos" },
] as const;

/** The AI models page's code examples; the note under each is in ./copy.ts (models.notes). */
export const ENDPOINT_SNIPPETS = [
  { id: "codex", label: "Codex", file: "~/.codex/config.toml", code: CODEX_CONFIG },
  { id: "curl", label: "cURL", file: "Terminal", code: CHAT_CURL },
  { id: "python", label: "Python", file: "main.py", code: CHAT_PYTHON },
  { id: "node", label: "Node.js", file: "example.mjs", code: CHAT_NODE },
] as const;
