/**
 * The words of the home page, the letter's pages and every page's head and foot (words.json): both languages for every
 * text, one language at a time, the names as they are written, plain words, nothing that is not public, no reseller. And
 * the Chinese face of the big lines (styles/fonts/han.woff2) has every sign those lines use.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
// @ts-expect-error -- scripts/ is the node project's (JSDoc-typed JavaScript), not this one's
import { namedLines } from "../../scripts/check-public-text.mjs";
import { LETTER_IDS } from "@/content/routes";
import SAVED from "./facts.json";
import { homeFacts } from "./facts";
import { Home } from "./Home";
import { Letter } from "./Letter";
import WORDS from "./words.json";

const TEXTS = Object.entries(WORDS).map(([id, { en, zh }]) => ({ id, en: [en].flat().join("\n"), zh: [zh].flat().join("\n") }));

const FLAVOUR_EN = /\b(unlock|seamless|supercharg|harness|frontier|flagship|cutting[- ]edge|revolution|empower|leverag|world[- ]class|next[- ]gen|game[- ]chang|effortless|blazing|best[- ]in[- ]class|leading|unified|autonomous)\w*/i;
const FLAVOUR_ZH = /赋能|一站式|颠覆|旗舰|顶尖|领先|极致|无缝|赋予|引领|重塑|智能体/;

describe("the words", () => {
  it("are there in English and in Chinese, one language at a time, with the same places to fill", () => {
    const places = (text: string) => [...text.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
    for (const t of TEXTS) {
      expect(t.en.trim(), `${t.id} en`).not.toBe("");
      expect(t.zh.trim(), `${t.id} zh`).not.toBe("");
      expect(t.en, `${t.id} en`).not.toMatch(/[㐀-鿿]/);
      expect(places(t.en), t.id).toEqual(places(t.zh));
    }
  });

  it("write the names as they are: TokensBeat in Chinese too, Aha, bots, Token", () => {
    expect(WORDS.big).toEqual({ en: "TokensBeat", zh: "TokensBeat" });
    for (const t of TEXTS) {
      for (const m of `${t.en}\n${t.zh}`.match(/tokens\s?beat/gi) ?? []) expect(m, t.id).toBe("TokensBeat");
      expect(t.zh, t.id).not.toMatch(/鑫光一闪|词元|令牌/);
      expect(t.en, t.id).not.toMatch(/\bagents?\b/i);
      expect(t.zh, t.id).not.toMatch(/agent|代理/i);
    }
  });

  it("are plain, and say nothing of a subscription, of limits or of what isn't here", () => {
    for (const t of TEXTS) {
      expect(t.en, t.id).not.toMatch(FLAVOUR_EN);
      expect(t.zh, t.id).not.toMatch(FLAVOUR_ZH);
      expect(t.en.replace("no subscription needed", ""), t.id).not.toMatch(/subscription|per month|AIGC|iPhone|news\.tokensbeat/i);
      // 订阅 is the letter's word, but for saying that none is needed.
      if (!/^(f|lc|lu|l|letter)-/.test(t.id)) expect(t.zh.replace("无需订阅", ""), t.id).not.toMatch(/订阅|会员|套餐/);
    }
  });

  it("name no reseller", () => {
    expect(namedLines(readFileSync(path.join(import.meta.dirname, "words.json"), "utf8"))).toEqual([]);
  });
});

describe("the Chinese face of the big lines", () => {
  // The signs in han.woff2, listed beside it when it is cut (fontTools): a sign it lacks is drawn in the system's font.
  const signs = new Set(readFileSync(path.join(import.meta.dirname, "../styles/fonts/han.txt"), "utf8"));

  it("has every sign of the headings", () => {
    const pages = [createElement(Home, { lang: "zh", facts: homeFacts(SAVED) }), ...LETTER_IDS.map((id) => createElement(Letter, { id, lang: "zh" }))].map((e) => renderToStaticMarkup(e));
    const headings = pages.flatMap((html) => [...html.matchAll(/<h[123]\b[^>]*>(.*?)<\/h[123]>/gs)].map((m) => m[1].replace(/<[^>]+>/g, "")));
    expect(headings.length).toBeGreaterThan(20);
    const missing = [...new Set(headings.join(""))].filter((c) => c > "⺀" && !signs.has(c));
    expect(missing, "cut the font again with these signs: scripts/art/fonts.py").toEqual([]);
  });
});
