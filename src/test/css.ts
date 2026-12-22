/** Reading this app's stylesheets in tests: their rules, a property's value, a colour token as a theme has it. */
import { readFileSync } from "node:fs";
import path from "node:path";

/** The style rules of a stylesheet, at any depth of @media or @layer. */
export function rules(css: string): { selector: string; body: string }[] {
  const out: { selector: string; body: string }[] = [];
  const text = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const walk = (s: string) => {
    let at = 0;
    while (at < s.length) {
      const open = s.indexOf("{", at);
      if (open < 0) return;
      const head = s.slice(at, open).trim();
      let depth = 1;
      let close = open + 1;
      for (; close < s.length && depth > 0; close++) depth += s[close] === "{" ? 1 : s[close] === "}" ? -1 : 0;
      const body = s.slice(open + 1, close - 1);
      if (head.startsWith("@")) walk(body);
      else out.push({ selector: head.slice(head.lastIndexOf(";") + 1).trim(), body });
      at = close;
    }
  };
  walk(text);
  return out;
}
export const prop = (body: string, name: string) => body.match(new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`))?.[1].trim();

const STYLES = ["frame.css", "theme.css"].flatMap((f) => rules(readFileSync(path.join(import.meta.dirname, "../styles", f), "utf8")));

/** A colour token's value (#rrggbb) by day or at night, its var()s followed. */
export function colour(theme: "light" | "dark", name: string): string {
  const scopes = theme === "dark" ? [":root", '[data-theme="dark"]', "[data-theme]"] : [":root", "[data-theme]"];
  let value: string | undefined;
  for (const r of STYLES) if (r.selector.split(",").some((s) => scopes.includes(s.trim()))) value = prop(r.body, name) ?? value;
  if (!value) throw new Error(`no ${name}`);
  const inner = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
  if (inner) return colour(theme, inner);
  return value.length === 4 ? `#${[...value.slice(1)].map((c) => c + c).join("")}` : value;
}

/** The contrast of two colours (WCAG 2). */
export function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
