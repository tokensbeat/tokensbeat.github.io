/**
 * The product pages' pictures (src/page/figures.tsx, src/content/shots.ts): each in the page's language, with its
 * alternative text in that language, a light and a dark capture, lazy, sized before it arrives, and never on the first
 * screen; the stylesheet shows one capture per theme.
 */
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { App } from "@/App";
import type { PageId } from "@/content/site";
import { SHOTS, type ShotId } from "@/content/shots";
import WORDS from "@/home/words.json";
import { LANGS } from "@/i18n";
import { PAGE_COMPONENTS } from "@/page/pages";
import { prop, rules } from "@/test/css";

const SRC = join(import.meta.dirname, "..");
const CJK = /[㐀-鿿]/;

/** What each page shows, by the section (its h2 in English) it is in. A page left out shows none. */
const PAGE_SHOTS: Partial<Record<PageId, Partial<Record<ShotId, string>>>> = {
  aha: { bot: "Work that comes back every day." },
  help: { ticket: "Talk to a person." },
};

describe.each((Object.keys(PAGE_COMPONENTS) as PageId[]).flatMap((page) => LANGS.map((lang) => [page, lang] as const)))("%s in %s", (page, lang) => {
  const figures = () => [...document.querySelectorAll<HTMLElement>("figure.h-fig")];
  beforeEach(() => {
    render(<App lang={lang} page={page} />);
  });

  it("shows the pictures it claims, by day and by night, in the page's language", () => {
    expect(figures().map((f) => f.dataset.shot)).toEqual(Object.keys(PAGE_SHOTS[page] ?? {}));
    figures().forEach((fig) => {
      const shot = SHOTS[fig.dataset.shot as ShotId];
      expect([...fig.querySelectorAll("picture")].map((p) => p.dataset.tone)).toEqual(["light", "dark"]);
      for (const img of fig.querySelectorAll("img")) {
        expect(img).toHaveAttribute("alt", shot.alt[lang]);
        expect(CJK.test(img.alt)).toBe(lang === "zh");
        expect([img.width, img.height]).toEqual([shot.wide.width, shot.wide.height]);
        expect(img).toHaveAttribute("loading", "lazy");
        expect(img.closest(".h-hero"), "no picture in the page's opening").toBeNull();
      }
      expect(fig.querySelector("figcaption")).toHaveTextContent(shot.credit[lang] + shot.caption[lang]);
    });
  });

  if (lang === "en" && PAGE_SHOTS[page]) {
    it("sets each in the section it illustrates", () => {
      for (const [id, title] of Object.entries(PAGE_SHOTS[page]!)) expect(screen.getByRole("region", { name: title }).querySelector(`[data-shot="${id}"]`)).toBeInTheDocument();
    });
  }
});

describe("the captures", () => {
  it("are WebP files of the size the page keeps for them, each under 150 KB", () => {
    for (const { wide, tall } of Object.values(SHOTS)) {
      for (const capture of tall ? [wide, tall] : [wide]) {
        for (const theme of ["light", "dark"] as const) {
          for (const lang of LANGS) {
            const file = join(SRC, "content", capture.file(theme, lang));
            const buf = readFileSync(file);
            // VP8 (lossy): the frame's width and height are 14 bits each, after the 3-byte start code at offset 23.
            expect(buf.subarray(8, 16).toString("latin1"), file).toBe("WEBPVP8 ");
            expect([buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff], file).toEqual([capture.width, capture.height]);
            expect(statSync(file).size, file).toBeLessThan(150 * 1024);
          }
        }
      }
    }
  });

  it("have the home page's words where the picture is the home page's", () => {
    for (const lang of LANGS) {
      expect(SHOTS.bot.alt[lang]).toBe(WORDS["aha-alt"][lang]);
      expect(WORDS["aha-fig"][lang]).toContain(SHOTS.bot.caption[lang]);
    }
  });
});

describe("the figures' stylesheet", () => {
  const ALL = rules(readFileSync(join(SRC, "styles/pages.css"), "utf8"));
  const body = (selector: string) => ALL.filter((r) => r.selector === selector).map((r) => r.body).join(";");

  it("shows the light capture by day and the dark one at night", () => {
    expect(prop(body(".h-fig__view--dark"), "display")).toBe("none");
    expect(prop(body(':root[data-theme="dark"] .h-fig__view--light'), "display")).toBe("none");
    expect(prop(body(':root[data-theme="dark"] .h-fig__view--dark'), "display")).toBe("block");
  });
});
