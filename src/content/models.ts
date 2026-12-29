/**
 * The models the docs, the AI models page and the price page name. They come from the public price list the site is built from
 * (src/home/facts.ts), never from a page's own words, so a page can't name one that is no longer offered. The prerender
 * writes them on the page's root (data-models) and the browser reads them from there, so both render the same.
 */
import { createContext, useContext } from "react";
import type { Lang } from "@/i18n";

export interface NamedModels {
  /** The examples' models: one of OpenAI's; Anthropic's small, middle and large one; one that draws. */
  gpt: string;
  claude: string;
  sonnet: string;
  opus: string;
  image: string;
  /**
   * The top models, and what opens them: this balance, or the subscription at this price a month, in USD. `shorter`:
   * open to everybody, and with their full context only then.
   */
  top: { balance: number; month: number; models: readonly { id: string; name: string }[]; shorter: readonly { id: string; name: string }[] };
  /** Every model on the list, maker by maker. */
  makers: readonly { name: Readonly<Record<Lang, string>>; models: readonly string[] }[];
}

const NAMES = /\{(gpt|claude|sonnet|opus|image)\}/g;
/** A text or an example with its models' names filled in. */
export const nameModels = (text: string, models: NamedModels) => text.replace(NAMES, (_, which: "gpt" | "claude" | "sonnet" | "opus" | "image") => models[which]);

export const ModelsContext = createContext<NamedModels>({ gpt: "", claude: "", sonnet: "", opus: "", image: "", top: { balance: 0, month: 0, models: [], shorter: [] }, makers: [] });
export const useModels = () => useContext(ModelsContext);
