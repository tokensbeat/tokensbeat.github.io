/**
 * The product pages' closing art (../CtaArt.tsx): beside each page's last call to action, a variation of one ASCII
 * engine (the sharks' water, the stars) with its options, so each reads as the same hand and none is a copy.
 *   water (./sharks/water.ts, the closing band's sharks)
 *     aha        one shark through a school that mills in bait balls: where people gather, the flagship swims
 *   sky (./starField.ts, the stars as characters)
 *     models     constellations: bright stars joined by dotted lines, each a family under one key
 *     help       the sky turning slowly round a pole star that holds still, the stars trailing arcs: something to
 *                steer by
 *     status     the stars set on a lattice, a board of lights, and a wave of light crossing it every five seconds:
 *                every light checked, again and again
 *     pricing    a Milky Way: the stars gathered in one band across the sky: one balance for all of it
 * Loaded only when a band comes near the screen, so a page's first load carries none of it.
 */
import { startSharkWater, type SharkWaterOptions } from "./sharks/water";
import { startStarField, type SkyOptions } from "./starField";
import type { CtaArtId } from "./CtaArt";
import type { ArtHandle } from "./lazyArt";

/** The stars of the bands' skies: a speck, a small star, a bright one. */
const STAR_GLYPHS = ".+*";

export const WATERS: Readonly<Partial<Record<CtaArtId, SharkWaterOptions>>> = {
  aha: { seed: 11, sharks: 1, fish: 3, species: [0, 1] },
};

export const SKIES: Readonly<Partial<Record<CtaArtId, SkyOptions>>> = {
  models: { glyphs: STAR_GLYPHS, seed: 7, density: 1.5, constellations: 5 },
  help: { glyphs: STAR_GLYPHS, seed: 12, density: 1.1, turn: { x: 0.5, y: 0.5, period: 180 } },
  status: { glyphs: STAR_GLYPHS, seed: 4, density: 4, lattice: 22, pulse: 5 },
  pricing: { glyphs: STAR_GLYPHS, seed: 21, density: 5, band: { angle: -24, width: 0.1 } },
};

/** Runs a page's art on its canvas. */
export function startCtaArt(canvas: HTMLCanvasElement, id: CtaArtId): ArtHandle {
  const water = WATERS[id];
  if (water) return startSharkWater(canvas, water);
  const sky = SKIES[id];
  if (sky) return startStarField(canvas, sky);
  throw new Error(`no closing art for ${id}`);
}
