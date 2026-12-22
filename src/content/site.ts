/**
 * The site's own pages, the status label a product claim carries, and the facts and code the pages print. Words live in
 * ./copy.ts, the home page's in src/home/words.json.
 *   live    open to everyone today
 *   beta    open with limits (invite only, limited preview)
 *   early   built and tested; not open to everyone yet
 *   coming  planned, not built
 *
 * Addresses: each page is a folder, /<slug>/ in English and /zh/<slug>/ in Chinese (the home page / and /zh/), each
 * prerendered (scripts/prerender.mjs). The docs and the legal documents are pages of this site too (./routes.ts).
 */
import type { Lang } from "@/i18n";

export type SiteStatus = "live" | "beta" | "early" | "coming";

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

/**
 * The API styles the gateway serves that a public route answers today, by their path under the base URL (v4's
 * SiteModelsView). /v1/embeddings exists as a route, but no public group offers an embedding model.
 */
export const API_STYLES = [
  { id: "chat", path: "/v1/chat/completions" },
  { id: "responses", path: "/v1/responses" },
  { id: "messages", path: "/v1/messages" },
  { id: "gemini", path: "/v1beta/models" },
  { id: "images", path: "/v1/images/generations" },
] as const;

/**
 * The AI models page's code examples (v4's EndpointSnippets), with the notes under each.
 * The Codex provider's display name is written TokensBeat.
 */
export const ENDPOINT_SNIPPETS = [
  {
    id: "codex",
    label: "Codex",
    file: "~/.codex/config.toml",
    note: "Merge this into your Codex config. A Best price key works, or a key pinned to an OpenAI route.",
    code: `model = "gpt-5.6-sol"
model_provider = "tokensbeat"

[model_providers.tokensbeat]
name = "TokensBeat"
base_url = "https://api.tokensbeat.com/v1"
wire_api = "responses"
env_key = "TOKENSBEAT_API_KEY"
requires_openai_auth = false
supports_websockets = false`,
  },
  {
    id: "curl",
    label: "cURL",
    file: "Terminal",
    note: "Set TOKENSBEAT_API_KEY in your shell first.",
    code: `curl https://api.tokensbeat.com/v1/chat/completions \\
  -H "Authorization: Bearer $TOKENSBEAT_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "qwen3.8",
    "messages": [{"role": "user", "content": "Reply with OK only."}],
    "max_tokens": 128,
    "chat_template_kwargs": {"enable_thinking": false}
  }'`,
  },
  {
    id: "python",
    label: "Python",
    file: "main.py",
    note: "Install the SDK with python -m pip install openai.",
    code: `import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["TOKENSBEAT_API_KEY"],
    base_url="https://api.tokensbeat.com/v1",
)

reply = client.chat.completions.create(
    model="qwen3.8",
    messages=[{"role": "user", "content": "Reply with OK only."}],
    max_tokens=128,
    extra_body={"chat_template_kwargs": {"enable_thinking": False}},
)
print(reply.choices[0].message.content)
print(reply.usage)`,
  },
  {
    id: "node",
    label: "Node.js",
    file: "example.mjs",
    note: "Install the SDK with npm install openai.",
    code: `import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.TOKENSBEAT_API_KEY,
  baseURL: "https://api.tokensbeat.com/v1",
});

const reply = await client.chat.completions.create({
  model: "qwen3.8",
  messages: [{ role: "user", content: "Reply with OK only." }],
  max_tokens: 128,
  chat_template_kwargs: { enable_thinking: false },
});
console.log(reply.choices[0].message.content);
console.log(reply.usage);`,
  },
] as const;
