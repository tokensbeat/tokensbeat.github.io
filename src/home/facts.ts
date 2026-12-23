/**
 * The numbers on the home page, all worked out from the answers saved at build time (`Facts`; scripts/facts.mjs reads
 * them, facts.json holds the last ones committed): the public price list and the two download feeds. None is typed in.
 * homeFacts throws when the page can't be made from them; the build then takes the last answers it could be made from.
 *
 * A model shows once it has a name in models.json, which lists each maker's from cheap to dear, and a price the page has
 * a place for. The $5.00 table and the example day name their models; when one leaves the list, the nearest one of the
 * same maker takes its place, and in the example day the cheapest of its kind when the maker has none.
 */
import type { NamedModels } from "@/content/models";
import type { Lang } from "@/i18n";
import { cheapestFares, NOT_CHAT, readPlaza, usd, type BillingMode, type Fare } from "@/lib/priceMap";
import MODELS from "./models.json";

export interface Facts {
  /** When the price list was read: UTC, to the minute ("2026-12-22T11:45Z"). */
  read: string;
  /** Aha Work's installer and Aha's Android app: the address and the bytes. */
  windows: { url: string; size: number };
  android: { url: string; size: number };
  /** The groups of GET /api/v1/model-plaza/prices, as answered. */
  groups: unknown[];
}

const NAMES: Readonly<Record<string, readonly string[]>> = MODELS;
const IDS = Object.keys(NAMES);

export interface Model extends Fare {
  name: string;
  maker: string;
}
interface TextModel extends Model {
  input: number;
  output: number;
}

/** What $5.00 buys: one model of each of these makers. */
const FIVE = ["claude-haiku-5-5", "hy4-flash", "deepseek-v4.1-flash-1214", "glm-5.4", "minimax-m4", "gpt-6.3-astra"];

/** The example day: when, where, what, with which model, and how much of it. */
const DAY = [
  { at: "08:10", where: "Aha", what: "d-chat", model: "claude-sonnet-5-5", read: 70_000, written: 9_000 },
  { at: "09:30", where: "Aha Work", what: "d-code", model: "gpt-6.3-astra", read: 380_000, written: 24_000 },
  { at: "12:40", where: "Aha", what: "d-picture", model: "nano-banana-3" },
  { at: "15:00", where: "key", what: "d-manual", model: "deepseek-v4.1-flash-1214", read: 900_000, written: 950_000 },
  { at: "17:20", where: "key", what: "d-film", model: "seedance-2.0-sss", seconds: 5 },
  { at: "21:00", where: "Aha", what: "d-letter", model: "claude-opus-5-5", read: 60_000, written: 5_000 },
] as const;

export const FILM_SIZES = ["480p", "720p", "1080p"] as const;

const NUMBERS: Readonly<Record<Lang, readonly string[]>> = {
  en: "zero one two three four five six seven eight nine ten eleven twelve".split(" "),
  zh: "零 一 两 三 四 五 六 七 八 九 十 十一 十二".split(" "),
};
/** Makers whose name is written in Chinese on the Chinese page. */
const MAKERS_ZH: Readonly<Record<string, string>> = { Zhipu: "智谱", Tencent: "腾讯", ByteDance: "字节跳动", Alibaba: "阿里巴巴" };

/** A small number in words ("nine", 九), a larger one in digits. */
export const inWords = (n: number, lang: Lang) => NUMBERS[lang][n] ?? String(n);
export const makerName = (maker: string, lang: Lang) => (lang === "zh" ? (MAKERS_ZH[maker] ?? maker) : maker);
/** Tokens as a reader counts them: 28.6M or 417k; 2857 万 or 41.7 万. */
export function tokenCount(n: number, lang: Lang): string {
  if (lang === "zh") return `${(n / 1e4).toFixed(n >= 1e6 ? 0 : 1)} 万`;
  return n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : `${(n / 1e3).toFixed(0)}k`;
}
export const megabytes = (bytes: number) => `${(bytes / 1e6).toFixed(0)} MB`;
export const cents = (c: number) => `$${(c / 100).toFixed(2)}`;
/** A price as the list has it, at least with cents: "$0.175", "$14.00". */
export const usdText = (price: number) => `$${usd(price)}`;
/** A number without the noise of binary fractions, before it is rounded: 14.499999999999998 is 14.5. */
const exact = (n: number) => Number(n.toPrecision(10));
/** A film price per second, rounded up to a tenth of a cent. */
export const filmPrice = (price: number) => `$${(Math.ceil(exact(price * 1000)) / 1000).toFixed(3)}`;
/** A film model's price for a size, or undefined where it has none. */
export const sizePrice = (film: Pick<Fare, "tiers">, size: (typeof FILM_SIZES)[number]) => film.tiers.find((tier) => tier.label === size)?.price;

/** Whether the page has a place for a price: text both ways and not free (the scale has no zero), a picture, film in a size the table shows. Speech has none. */
function hasPlace(f: Fare): boolean {
  if (f.mode === "token") return !NOT_CHAT.test(f.model) && (f.input ?? 0) > 0 && (f.output ?? 0) > 0;
  if (f.mode === "video") return FILM_SIZES.some((size) => sizePrice(f, size) !== undefined);
  return f.mode === "image" && f.unit != null;
}

function must<T>(value: T | null | undefined | false, why: string): T {
  if (value === null || value === undefined || value === false) throw new Error(why);
  return value;
}

export type HomeFacts = ReturnType<typeof homeFacts>;

export function homeFacts(facts: Facts) {
  const read = new Date(facts.read);
  must(!Number.isNaN(read.getTime()), "the price list has no date");
  for (const file of [facts.windows, facts.android]) must(file.url.startsWith("https://dl.tokensbeat.com/") && file.size > 0, `not a download of ours: ${file.url}`);

  const fares = new Map(cheapestFares(must(readPlaza({ groups: facts.groups }), "not a price list")).map((f) => [f.model, f]));
  const models: Model[] = IDS.flatMap((id) => {
    const fare = fares.get(id);
    return fare && hasPlace(fare) ? [{ ...fare, name: NAMES[id][0], maker: NAMES[id][1] }] : [];
  });
  const late = models.find((m) => m.peak);
  must(!late, `${late?.name} costs more at some hours, and the page has no words for that`);
  const of = (mode: BillingMode) => models.filter((m) => m.mode === mode);

  const texts = of("token")
    .filter((m): m is TextModel => m.input != null && m.output != null)
    .sort((a, b) => a.output - b.output);
  const pictures = of("image").sort((a, b) => a.unit! - b.unit!);
  const films = of("video").sort((a, b) => a.unit! - b.unit!);
  must(texts.length > 0 && pictures.length > 0 && films.length > 0, "the list has no text, picture or film model the page knows");

  /** The model `id`, else its maker's nearest one in models.json that is on the list. */
  function stand<M extends Model>(id: string, list: readonly M[]): M | undefined {
    const far = (m: M) => Math.abs(IDS.indexOf(m.model) - IDS.indexOf(id));
    return list.filter((m) => m.maker === NAMES[id]?.[1]).sort((a, b) => far(a) - far(b))[0];
  }

  // The scale of the price table is logarithmic, from 3 cents to 20 dollars, and wider when a price needs it.
  const low = Math.min(0.03, ...texts.map((m) => m.input / 1.15));
  const high = Math.max(20, ...texts.map((m) => m.output * 1.15));
  const along = (price: number) => Math.log(price / low) / Math.log(high / low);

  // $5.00 in tokens written, a square for every 500,000; the last square is cut to size.
  const five = FIVE.flatMap((id) => stand(id, texts) ?? [])
    .sort((a, b) => a.output - b.output)
    .map((m) => {
      const tokens = (5 / m.output) * 1e6;
      const squares = tokens / 5e5;
      return { ...m, tokens, squares, drawn: Math.floor(squares) + 0.75 * (squares % 1) };
    });

  // Each use of the day is rounded to the cent, and only then taken off.
  let left = 500;
  const day = DAY.map((use) => {
    const list: readonly Model[] = "read" in use ? texts : "seconds" in use ? films.filter((m) => sizePrice(m, "720p")) : pictures;
    const model = must(stand(use.model, list) ?? list[0], `no film model has a price for 720p`);
    let cost = model.unit ?? 0;
    if ("read" in use) cost = (model.input! * use.read + model.output! * use.written) / 1e6;
    if ("seconds" in use) cost = use.seconds * sizePrice(model, "720p")!;
    const spent = Math.round(exact(cost * 100));
    const before = left;
    left -= spent;
    return { ...use, model: model.name, spent, before, left };
  });
  must(left >= 0, "the example day costs more than $5.00");

  // What the star says: how much input the price holds for; the usual amount first, then the models that differ.
  const starred = texts.filter((m) => m.upTo != null);
  const count = (n: number | null) => starred.filter((m) => m.upTo === n).length;
  const usual = starred.map((m) => m.upTo!).sort((a, b) => count(b) - count(a))[0];

  const makers = new Map<string, string[]>();
  for (const m of models) makers.set(m.maker, [...(makers.get(m.maker) ?? []), m.name]);

  // The models the docs name (src/content/models.ts).
  // shortcut: every picture model is taken to change pictures as well, as today's two do; ask when one joins that can't.
  const named: NamedModels = {
    gpt: (stand("gpt-6.1-terra", texts) ?? texts[0]).model,
    claude: (stand("claude-haiku-5-5", texts) ?? texts[0]).model,
    sonnet: (stand("claude-sonnet-5-5", texts) ?? texts[0]).model,
    opus: (stand("claude-opus-5-5", texts) ?? texts[0]).model,
    image: (stand("gpt-image-2", pictures) ?? pictures[0]).model,
    makers: [...makers.keys()].map((maker) => ({ name: { en: maker, zh: makerName(maker, "zh") }, models: models.filter((m) => m.maker === maker).map((m) => m.model) })),
  };

  // What a visitor could write, draw or film with and the page can't show: it has no name here.
  const unnamed = [...fares.values()].filter((f) => !NAMES[f.model] && hasPlace(f)).map((f) => f.model);

  return {
    named,
    unnamed,
    read,
    windows: facts.windows,
    android: facts.android,
    texts,
    pictures,
    films,
    five,
    day,
    left,
    makers,
    along,
    upTo: starred.length ? { usual, others: starred.filter((m) => m.upTo !== usual).map((m) => ({ name: m.name, upTo: m.upTo! })) } : null,
  };
}
