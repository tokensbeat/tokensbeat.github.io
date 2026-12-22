/** The pages React hydrates, by id (src/content/site.ts); the home page is src/home/Home.tsx. */
import type { ComponentType } from "react";
import type { PageId } from "@/content/site";
import { Aha } from "./Aha";
import { Help } from "./Help";
import { Models } from "./Models";
import { Pricing } from "./Pricing";
import { Start } from "./Start";
import { Status } from "./Status";

export const PAGE_COMPONENTS: Readonly<Record<Exclude<PageId, "home">, ComponentType>> = {
  models: Models,
  aha: Aha,
  help: Help,
  status: Status,
  pricing: Pricing,
  start: Start,
};
