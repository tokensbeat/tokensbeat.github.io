/** Words can be read on every ground they stand on, by day and at night (WCAG 2: 4.5 to 1). */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { colour, contrast } from "../test/css";

const VENDORS = [...new Set(readFileSync(path.join(import.meta.dirname, "theme.css"), "utf8").match(/--c-vendor-[a-z]+(?=: #)/g))];

/** [the words, the grounds they stand on] */
const PAIRS: [string, string[]][] = [
  ["--ink", ["--paper", "--wash", "--pill", "--sky", "--lime"]],
  ["--soft", ["--paper", "--wash"]],
  ["--handle", ["--paper", "--wash"]],
  ["--bad", ["--paper"]],
  ["--button-ink", ["--button"]],
  ["--s1-on-chosen", ["--s1-chosen"]],
  ["--c-primary-strong", ["--c-primary-tint"]],
  ...["ok", "warn", "bad", "info"].map((s): [string, string[]] => [`--s1-${s}`, ["--paper", "--wash", `--s1-${s}-tint`]]),
  ...VENDORS.map((v): [string, string[]] => [v, ["--paper", "--wash"]]),
];

describe.each(["light", "dark"] as const)("the %s theme", (theme) => {
  it.each(PAIRS)("%s is readable on its grounds", (words, grounds) => {
    for (const ground of grounds) expect(contrast(colour(theme, words), colour(theme, ground)), `${words} on ${ground}`).toBeGreaterThanOrEqual(4.5);
  });
});
