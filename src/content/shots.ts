/**
 * The product pages' pictures: real captures of the products with example data, a light and a dark one in each language.
 * No real account, name, e-mail, balance, key or chat is in any of them. Aha's is the home page's (src/home/img); the
 * console's is in src/assets/shots, made from its mock build.
 *
 * Each has its words in both languages: the address on its frame, the alternative text, the caption and the credit.
 */
import type { Lang } from "@/i18n";

type Bi = Readonly<Record<Lang, string>>;
export type ShotId = "bot" | "ticket";
export type Theme = "light" | "dark";

/** A capture's size and its file, by theme and language. */
export interface Capture {
  width: number;
  height: number;
  file: (theme: Theme, lang: Lang) => string;
}

export interface Shot {
  /** The address on the frame's bar. */
  host: string;
  alt: Bi;
  caption: Bi;
  credit: Bi;
  wide: Capture;
  /** Another cut for a phone. */
  tall?: Capture;
}

export const SHOTS: Readonly<Record<ShotId, Shot>> = {
  bot: {
    host: "aha.tokensbeat.com",
    alt: {
      en: "Aha’s page of a bot named Lookout. It writes: Two pages read, no change so far. Miller’s page is next. Below, a card asks whether it may open that web page, with the buttons Open it and No thanks. At the side: its routine, every day at 08:08, and a file with flour prices.",
      zh: "Aha 里名为“守望”的机器人页面。它写道：已读完两个页面，目前没有变化，接下来是米勒家的页面。下面的卡片问能不能打开这个网页，有“打开”和“不用了”两个按钮。旁边是它的例行任务，每天 08:08，还有一份面粉价格文件。",
    },
    caption: { en: "The bot has read two suppliers’ pages and asks before it opens the third.", zh: "机器人看完两家供应商的网页，打开第三家之前先来问你。" },
    credit: { en: "Aha · example data · 22 Dec 2026", zh: "Aha · 示例数据 · 2026 年 12 月 22 日" },
    wide: { width: 2280, height: 1652, file: (theme, lang) => `../home/img/aha-${lang}-${theme}-wide.webp` },
    tall: { width: 800, height: 1400, file: (theme, lang) => `../home/img/aha-${lang}-${theme}-tall.webp` },
  },
  ticket: {
    host: "console.tokensbeat.com",
    alt: {
      en: "A support ticket in the console: a question about an invoice and a person's answer under it, marked Support replied.",
      zh: "控制台里的一张工单：一个关于发票的问题，下面是客服的回答，状态为客服已回复。",
    },
    caption: { en: "A ticket and a person's answer, in the console.", zh: "控制台里的一张工单，和真人的回复。" },
    credit: { en: "Console · example data · 6 Nov 2026", zh: "控制台 · 示例数据 · 2026 年 11 月 6 日" },
    wide: { width: 1600, height: 1000, file: (theme, lang) => `../assets/shots/ticket-${theme}-${lang}.webp` },
  },
};

/** The captures by their file (Vite gives each its hashed address under /assets/). */
const FILES = import.meta.glob<string>(["../assets/shots/*.webp", "../home/img/aha-*.webp"], { eager: true, import: "default" });

/** The address of a capture for a theme and a language. A missing one is a broken build. */
export function captureSrc(capture: Capture, theme: Theme, lang: Lang): string {
  const file = capture.file(theme, lang);
  if (!FILES[file]) throw new Error(`no capture ${file}`);
  return FILES[file];
}
