import { dayOfYear, YEAR } from '../../calendar.ts';
import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { applyEffects } from '../effects.ts';
import { emptyStrip, farmOf, patchFarm, since, stripOf, THROWS, type CropId, type Strip } from '../farm.ts';
import { soilAt } from './soil.ts';

export interface Crop {
  name: string;
  /** Days of the year between which it can go into the ground. */
  sow: readonly [from: number, to: number];
  /** Days until it is ripe, and how long it waits for him after that. */
  days: number;
  waits: number;
  /** Litres that a grown strip drinks on a day in spring. */
  litres: number;
  /** How wet it wants to stand, as shares of what the soil can hold. Less and it droops, more and its roots rot. */
  likes: readonly [low: number, high: number];
  /** Harvests from one sowing, and the days between them. */
  pickings: number;
  between: number;
  seed: number;
  /** Sacks from a perfect strip each time, and what a sack is usually worth. */
  sacks: number;
  price: number;
  about: string;
}

const once = { pickings: 1, between: 0 } as const;
export const CROPS: Record<CropId, Crop> = {
  mustard: { name: 'Mustard', sow: [1, 11], days: 13, waits: 8, litres: 20, likes: [0.15, 0.8], ...once, seed: 60, sacks: 6, price: 72, about: 'Turns the whole view yellow and asks for nothing.' },
  wheat: { name: 'Wheat', sow: [1, 15], days: 17, waits: 8, litres: 30, likes: [0.25, 0.85], ...once, seed: 80, sacks: 7, price: 70, about: 'Slow. The one everybody will ask you about.' },
  potatoes: { name: 'Potatoes', sow: [7, 22], days: 11, waits: 9, litres: 34, likes: [0.3, 0.85], ...once, seed: 90, sacks: 8, price: 58, about: 'Everything happens where nobody can see it.' },
  carrots: { name: 'Carrots', sow: [12, 30], days: 7, waits: 6, litres: 28, likes: [0.3, 0.8], ...once, seed: 50, sacks: 5, price: 60, about: 'Red, sweet, and hidden until the last moment.' },
  tomatoes: { name: 'Tomatoes', sow: [16, 32], days: 9, waits: 4, litres: 48, likes: [0.4, 0.8], pickings: 3, between: 3, seed: 90, sacks: 4, price: 43, about: 'Thirsty, and offended by everything.' },
  sugarcane: { name: 'Sugar cane', sow: [23, 36], days: 30, waits: 14, litres: 60, likes: [0.4, 1.1], ...once, seed: 140, sacks: 14, price: 54, about: 'Half a year, a small river, and then a great deal of it.' },
  okra: { name: 'Okra', sow: [26, 46], days: 6, waits: 5, litres: 38, likes: [0.3, 0.85], pickings: 3, between: 3, seed: 60, sacks: 3, price: 46, about: 'Picked three times. Itches every time.' },
  cotton: { name: 'Cotton', sow: [30, 41], days: 15, waits: 9, litres: 24, likes: [0.15, 0.75], pickings: 2, between: 4, seed: 110, sacks: 4, price: 74, about: 'Hates wet feet. It is planning to be a shirt.' },
  rice: { name: 'Rice', sow: [42, 54], days: 14, waits: 8, litres: 105, likes: [0.75, 1.3], ...once, seed: 80, sacks: 8, price: 70, about: 'Wants to stand in a pond, and drinks the pond.' },
  marigold: { name: 'Marigold', sow: [40, 56], days: 9, waits: 7, litres: 24, likes: [0.2, 0.95], ...once, seed: 70, sacks: 5, price: 68, about: 'The whole city wants it in the week before Diwali.' },
};

export const canSow = (day: number, id: CropId): boolean => {
  const [from, to] = CROPS[id].sow;
  return dayOfYear(day) >= from && dayOfYear(day) <= to;
};

export type Phase = 'bare' | 'ploughed' | 'growing' | 'ripe' | 'over';

/** The day it will be, or was, ready to be cut. */
export function ripeOn({ crop, sownOn, pickings, pickedOn }: Strip): number {
  if (!crop) return Infinity;
  return pickings ? pickedOn + CROPS[crop].between : sownOn + CROPS[crop].days;
}

export function phaseOf(strip: Strip, day: number): Phase {
  if (!strip.crop) return strip.furrows.length === 2 ? 'ploughed' : 'bare';
  if (day < ripeOn(strip)) return 'growing';
  return day > ripeOn(strip) + CROPS[strip.crop].waits ? 'over' : 'ripe';
}

/** 0 on the day of sowing, 1 when ripe. */
export function growth(strip: Strip, day: number): number {
  if (!strip.crop) return 0;
  if (strip.pickings) return Math.min(1, 0.7 + 0.3 * (day - strip.pickedOn) / CROPS[strip.crop].between);
  return Math.min(1, Math.max(0, (day - strip.sownOn) / CROPS[strip.crop].days));
}

const mean = (values: readonly number[]): number => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
/** Pixels off the line that a plough may wander before anybody can see it in the crop. */
const WANDER = 7;

/** 1 for furrows like a ruler. The worst driver in the district still gets something to grow. */
export const straightness = ({ furrows }: Strip): number => 1 - 0.5 * Math.min(1, mean(furrows.flat().map(Math.abs)) / WANDER);
export const coverage = ({ seeds }: Strip): number => seeds.reduce((sum, seed) => sum + seed, 0) / THROWS;

/** Days of growing in this strip so far or altogether, against which its bad days are counted. */
const season = ({ crop, pickings }: Strip): number => crop ? CROPS[crop].days + pickings * CROPS[crop].between : 1;
/** Losing every day to thirst, or to standing water, costs this much of a harvest. It sulks; it never dies. */
const [THIRST, ROT, WORST] = [1, 1, 0.35] as const;
/** 1 for a strip that was never too dry or too wet. */
export const watered = (strip: Strip): number => Math.max(WORST, 1 - (strip.dry * THIRST + strip.soaked * ROT) / season(strip));

/** Share of the best harvest that stands in the field. */
export function condition(strip: Strip, day: number): number {
  if (!strip.crop) return 0;
  const late = phaseOf(strip, day) === 'over' ? 0.75 : 1;
  return straightness(strip) * (0.35 + 0.65 * coverage(strip)) * watered(strip) * (1 - strip.lost) * late;
}

/** Whole sacks from cutting it today. `hands` is how cleanly he worked, 0 to 1, and `yields` what the soil adds. */
export function sacksFrom(strip: Strip, day: number, hands = 1, yields = 1): number {
  if (!strip.crop) return 0;
  return Math.max(1, Math.round(CROPS[strip.crop].sacks * yields * condition(strip, day) * (0.75 + 0.25 * hands)));
}

// --- What he does to them ---

export function setStrip(state: SimState, index: number, change: Partial<Strip>): SimState {
  // Fields are bought in any order, so there can be gaps before this one.
  const { length } = farmOf(state).strips;
  return patchFarm(state, { strips: Array.from({ length: Math.max(length, index + 1) }, (_, i) => i === index ? { ...stripOf(state, i), ...change } : stripOf(state, i)) });
}

export const plough = (state: SimState, index: number, furrow: number[]): SimState => {
  const strip = stripOf(state, index);
  const fresh = strip.furrows.length === 2 ? { ...emptyStrip(), wet: strip.wet } : strip;
  return setStrip(state, index, { ...fresh, crop: null, furrows: [...fresh.furrows, furrow] });
};

export function sow(state: SimState, index: number, crop: CropId, seeds: number[]): SimState {
  if (phaseOf(stripOf(state, index), state.day) !== 'ploughed') return state;
  return setStrip(state, index, { crop, seeds, sownOn: state.day, dry: 0, soaked: 0, lost: 0, pickings: 0, pickedOn: 0 });
}

export function eaten(state: SimState, index: number, share: number): SimState {
  const strip = stripOf(state, index);
  return setStrip(state, index, { lost: Math.min(0.5, strip.lost + share) });
}

/** Into the shed. The last picking leaves stubble, which has to be ploughed again. */
export function harvest(state: SimState, index: number, hands: number): SimState {
  const strip = stripOf(state, index);
  if (!strip.crop || !['ripe', 'over'].includes(phaseOf(strip, state.day))) return state;
  const { store } = farmOf(state);
  const kept = patchFarm(state, { store: { ...store, [strip.crop]: (store[strip.crop] ?? 0) + sacksFrom(strip, state.day, hands, soilAt(index).yields) } });
  const last = strip.pickings + 1 >= CROPS[strip.crop].pickings;
  return setStrip(kept, index, last ? { ...emptyStrip(), wet: strip.wet } : { pickings: strip.pickings + 1, pickedOn: state.day });
}

/** What the birds take on a day when nobody is looking. */
const UNWATCHED = 0.05;

/** Runs once for every day that has passed, whether or not he was there. Crows that were chased stay away until the next one. */
export function growOvernight(state: SimState): SimState {
  if (farmOf(state).scarecrow || since(state, 'birds') === 1) return state;
  return farmOf(state).strips.reduce((next, strip, i) => phaseOf(strip, state.day) === 'ripe' && strip.lost < 0.15 ? eaten(next, i, UNWATCHED) : next, state);
}

// --- Selling ---

export const inStore = (state: SimState): number => Object.values(farmOf(state).store).reduce((sum, sacks) => sum + sacks, 0);

/** Traders have eyes: every sack of one thing past the first dozen makes all of them cheaper, down to seven tenths. */
const [ENOUGH, CROWDS, FLOOR] = [12, 0.0125, 0.7] as const;
export const plenty = (sacks: number): number => Math.max(FLOOR, 1 - Math.max(0, sacks - ENOUGH) * CROWDS);

/** What everybody at the market knows a sack is worth today. */
export function fairPrice(day: number, id: CropId): number {
  const garlands = id === 'marigold' && dayOfYear(day) <= 7 ? 1.35 : 1;
  return Math.round(CROPS[id].price * garlands * (0.94 + 0.12 * dayRoll(day, 910 + id.length)));
}

/** The state buys at one price, printed on a board, from a queue. */
export const counterPrice = (day: number, id: CropId): number => Math.round(fairPrice(day, id) * 0.85);

export function sell(state: SimState, id: CropId, price: number): SimState {
  const sacks = farmOf(state).store[id] ?? 0;
  if (!sacks) return state;
  return applyEffects(patchFarm(state, { store: { ...farmOf(state).store, [id]: 0 } }), { cash: Math.round(sacks * price) });
}

export const daysUntilSowing = (day: number, id: CropId): number => canSow(day, id) ? 0 : (CROPS[id].sow[0] - dayOfYear(day) + YEAR) % YEAR;
