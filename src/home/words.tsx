/**
 * The words of the home page, the letter's two pages and every page's head and foot: words.json, each in English and
 * Chinese side by side. `{name}` places are filled when the page is built, with a number or, by `withParts`, with
 * something that is not words (a link, the reader's own clock).
 */
import { Fragment, type ReactNode } from "react";
import { fill, type Lang, type Vars } from "@/i18n";
import WORDS from "./words.json";

export type WordId = Exclude<keyof typeof WORDS, "i-sections">;
export type Say = (id: WordId, vars?: Vars) => string;

export const sayIn =
  (lang: Lang): Say =>
  (id, vars) =>
    fill(WORDS[id][lang], vars);

/** The letter's eight sections, in the order of its edition. */
export const SECTIONS: Readonly<Record<Lang, readonly string[]>> = WORDS["i-sections"];

/** A sentence whose `{name}` places take nodes. */
export function withParts(text: string, parts: Readonly<Record<string, ReactNode>>): ReactNode[] {
  return text.split(/\{(\w+)\}/).map((piece, i) => (i % 2 ? <Fragment key={i}>{parts[piece]}</Fragment> : piece));
}
