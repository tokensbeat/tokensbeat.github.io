/**
 * legal/: the legal documents' Markdown, which the pages read at build time. The same files serve TokensBeat's other
 * apps, each filling the placeholders with its own names, so a document names the site only through them
 * ({{site_name}}, {{site_host}}, {{api_host}}, {{agent_name}}, {{agent_host}}, {{contact}}), never by writing it out.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { LEGAL_IDS } from "@/content/routes";
import { LANGS } from "@/i18n";
import { prepareLegal } from "./legal";

const LEGAL = path.resolve(import.meta.dirname, "../../legal");
const FILES = LEGAL_IDS.flatMap((id) => LANGS.map((lang) => `${id}.${lang}.md`)).sort();

describe("the legal documents' text (legal/)", () => {
  it("is one file a document and language, and nothing else", () => {
    expect(readdirSync(LEGAL).sort()).toEqual(FILES);
  });

  it.each(FILES)("%s names the site only through its placeholders", (name) => {
    const source = readFileSync(path.join(LEGAL, name), "utf8");
    expect(source.toLowerCase()).not.toContain("tokensbeat");
    expect(source).not.toMatch(/\baha\b/i);
  });

  // They say what a person needs to know and nothing of how the site is run. Google Drive is the person's own, not a supplier.
  it.each(FILES.filter((name) => !name.startsWith("admin-compliance.")))("%s names no supplier, host or model", (name) => {
    const source = readFileSync(path.join(LEGAL, name), "utf8");
    expect(source).not.toMatch(/\b(Azure|Cloudflare|GitHub|Clerk|Stripe|NOWPayments|WeChat|Resend|Tavily|OpenAI|Anthropic|Claude|GPT|Google(?! Drive)|Gemini|DeepSeek|Qwen|MiniMax|Tencent)\b/);
  });

  it.each(FILES.filter((name) => !name.startsWith("admin-compliance.")))("%s fills every placeholder for this site", (name) => {
    const source = readFileSync(path.join(LEGAL, name), "utf8");
    expect(source).toMatch(/\{\{\s*site_name\s*\}\}/);
    const { markdown } = prepareLegal(source, true);
    expect(markdown).not.toMatch(/\{\{|\}\}/);
    if (name.startsWith("terms.")) expect(markdown).toContain("api.tokensbeat.com");
    expect(markdown).toContain("TokensBeat");
  });
});
