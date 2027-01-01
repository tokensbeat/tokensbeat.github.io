/**
 * What the site takes from the answers saved at build time (`Facts`; scripts/facts.mjs reads them, facts.json holds the
 * last ones committed): the supported models by their makers, what opens the top models, and the two downloads. None is
 * typed in, and the pages built from it say no model's price: the price map asks for those itself.
 * homeFacts throws when the pages can't be made from the answers; the build then takes the last ones they could be made
 * from.
 *
 * A model is named while it is on the list and has an entry in models.json: its name as its maker writes it, the maker,
 * and what it is for. The entries stand maker by maker, each maker's from small to large.
 */
import type { NamedModels } from "@/content/models";
import type { Lang } from "@/i18n";
import { readPlaza } from "@/lib/priceMap";
import MODELS from "./models.json";

export interface Facts {
  /** When the list was read: UTC, to the minute ("2026-12-22T11:45Z"). */
  read: string;
  /** Aha Work's installer and Aha's Android app: the address and the bytes. */
  windows: { url: string; size: number };
  android: { url: string; size: number };
  /** The groups of GET /api/v1/model-plaza/prices, as answered. */
  groups: unknown[];
  /**
   * What opens the top models, of the same answer: a balance, or the subscription at its price a month. `below` is the
   * context, in tokens, a model has for everybody; null: it is closed until then.
   */
  top_models: { balance_usd: number; monthly_usd: number; models: { model: string; below: number | null }[] };
}

type Kind = "text" | "picture" | "film" | "speech" | "3d" | "embedding" | "judgement";
export interface Model {
  /** The name to write in a request. */
  id: string;
  name: string;
  maker: string;
  kind: Kind;
}
const KNOWN: readonly Model[] = Object.entries(MODELS).map(([id, [name, maker, kind]]) => ({ id, name, maker, kind: kind as Kind }));

/** Makers whose name is written in Chinese on the Chinese page. */
const MAKERS_ZH: Readonly<Record<string, string>> = { Zhipu: "智谱", Tencent: "腾讯", ByteDance: "字节跳动", Alibaba: "阿里巴巴" };
export const makerName = (maker: string, lang: Lang) => (lang === "zh" ? (MAKERS_ZH[maker] ?? maker) : maker);
export const megabytes = (bytes: number) => `${(bytes / 1e6).toFixed(0)} MB`;

function must<T>(value: T | null | undefined | false, why: string): T {
  if (value === null || value === undefined || value === false) throw new Error(why);
  return value;
}

export type HomeFacts = ReturnType<typeof homeFacts>;

export function homeFacts(facts: Facts) {
  must(!Number.isNaN(Date.parse(facts.read)), "the list has no date");
  for (const file of [facts.windows, facts.android]) must(file.url.startsWith("https://dl.tokensbeat.com/") && file.size > 0, `not a download of ours: ${file.url}`);

  const listed = new Set(must(readPlaza({ groups: facts.groups }), "not a price list").flatMap((g) => g.models.map((m) => m.name)));
  const models = KNOWN.filter((m) => listed.has(m.id));
  const texts = models.filter((m) => m.kind === "text");
  const pictures = models.filter((m) => m.kind === "picture");
  must(texts.length > 0 && pictures.length > 0, "the list has no text or no picture model the pages know");
  // One that isn't on the list any more is not named, although it still answers.
  const { balance_usd: balance, monthly_usd: month, models: held } = must(facts.top_models, "nothing says what opens the top models");
  const those = (closed: boolean) => models.filter((m) => held.some((h) => h.model === m.id && (h.below === null) === closed)).map(({ id, name }) => ({ id, name }));
  const top = { balance, month, models: those(true), shorter: those(false) };
  must(balance > 0 && month > 0 && top.models.length > 0, "the top models no longer have two ways in: the price page needs new words");
  const makers = [...new Set(models.map((m) => m.maker))].map((maker) => ({ maker, models: models.filter((m) => m.maker === maker) }));

  /** The model `id`, else its maker's nearest one in models.json that is on the list (of two, the later: its next version), else the first of its kind. */
  function stand(id: string, list: readonly Model[]): string {
    const place = (m: string) => KNOWN.findIndex((k) => k.id === m);
    const far = (m: Model) => Math.abs(place(m.id) - place(id));
    return (list.filter((m) => m.maker === KNOWN[place(id)]?.maker).sort((a, b) => far(a) - far(b) || place(b.id) - place(a.id))[0] ?? list[0]).id;
  }
  // The models the docs name (src/content/models.ts).
  // shortcut: every picture model is taken to change pictures as well, as today's four do; ask when one joins that can't.
  const named: NamedModels = {
    gpt: stand("gpt-6.1-terra", texts),
    claude: stand("claude-haiku-5-5", texts),
    sonnet: stand("claude-sonnet-5-5", texts),
    opus: stand("claude-opus-5-5", texts),
    image: stand("gpt-image-2", pictures),
    top,
    makers: makers.map((m) => ({ name: { en: m.maker, zh: makerName(m.maker, "zh") }, models: m.models.map((x) => x.id) })),
  };

  return {
    named,
    /** On the list, and not in models.json: the build says so. */
    unnamed: [...listed].filter((id) => !(id in MODELS)),
    windows: facts.windows,
    android: facts.android,
    texts,
    makers,
  };
}
