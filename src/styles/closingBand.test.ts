/**
 * The closing band says its line in the page's language alone (owner, 2026-11-12: one language at a time; until then
 * the other language stood under it as a deck). These read the stylesheets: no rule is left for that deck, and a
 * Chinese title beside the art grows no wider than the words' column.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { colour, contrast, prop, rules } from "../test/css";

const SRC = join(import.meta.dirname, "..");
const ALL = [...rules(readFileSync(join(SRC, "styles/pages.css"), "utf8")), ...rules(readFileSync(join(SRC, "i18n/zh.css"), "utf8"))];

/** The declarations of the rule with exactly this selector (the last one wins, as in the cascade). */
function rule(selector: string): string {
  const found = ALL.filter((r) => r.selector === selector);
  expect(found.length, `a rule for ${selector}`).toBeGreaterThan(0);
  return found.map((r) => r.body).join(";");
}

/** A font size (from font-size, or the size in a font shorthand) in px, at a viewport `vw` px wide and a column `col` px wide. */
function sizeAt(body: string, vw: number, col: number): number {
  const value = prop(body, "font-size") ?? prop(body, "font")!.match(/(clamp\(.*?\))\//)![1];
  const js = value
    .replace(/(\d*\.?\d+)rem/g, "($1*16)")
    .replace(/(\d*\.?\d+)vw/g, `($1*${vw}/100)`)
    .replace(/(\d*\.?\d+)cqi/g, `($1*${col}/100)`)
    .replace(/(\d*\.?\d+)px/g, "$1")
    .replace(/\bmin\(/g, "Math.min(")
    .replace(/clamp\(/g, "((a, b, c) => Math.min(Math.max(a, b), c))(");
  expect(js, `only numbers, units and clamp/min in ${value}`).toMatch(/^[\d\s.+\-*/(),=>a-zA-Z]*$/);
  return Function(`return ${js}`)() as number;
}

/** The words' column of the band at a viewport this wide: the page's column less its gutters and the plate's padding. */
function columnAt(vw: number): number {
  const pad = Math.min(Math.max(28, vw * 0.05), 68);
  const plate = vw <= 760 ? vw - 24 - 2 * 16 : Math.min(vw - 48, 1142) - 2 * 32;
  return (vw >= 900 ? (plate * 1.08) / 2.08 : plate) - 2 * pad;
}

const WIDTHS = [320, 360, 390, 600, 899, 900, 1024, 1280, 1440, 1600];

describe("the closing band", () => {
  it("has no rule left for a line in the other language", () => {
    expect(ALL.filter((r) => r.selector.includes("h-cta__deck"))).toEqual([]);
  });

  it("keeps a Chinese title's line of seven characters inside the words' column beside the art", () => {
    expect(prop(rule(".h-cta--aside .h-cta__words"), "container-type")).toBe("inline-size");
    const titleZh = rule(".h-cta--aside .h-cta__title:lang(zh)");
    for (const vw of WIDTHS) {
      const col = columnAt(vw);
      expect(sizeAt(titleZh, vw, col) * 7, `seven characters at ${vw}`).toBeLessThanOrEqual(col);
    }
  });
});

describe("the product pages' closing art", () => {
  it("is drawn in a colour of its own, beside the band's words, laid over its column", () => {
    const art = rule(".h-cta-art");
    expect(prop(art, "color")).toBe("var(--c-cta-art)");
    expect(prop(art, "position")).toBe("absolute");
    expect(prop(art, "inset")).toBe("0");
    expect(prop(rule(".h-cta__aside"), "background")).toBe("var(--c-cta-art-ground)");
  });

  it.each(["light", "dark"] as const)("is readable on its ground, and the ground is not the words half's (%s)", (theme) => {
    // The words half's ground is --c-primary-strong; its words are the page's paper.
    const [art, ground, words] = ["--c-cta-art", "--c-cta-art-ground", "--c-primary-strong"].map((name) => colour(theme, name));
    expect(contrast(art, ground)).toBeGreaterThanOrEqual(3);
    expect(contrast(ground, words)).toBeGreaterThanOrEqual(1.5);
  });
});
