import { dayOfYear, YEAR } from '../../calendar.ts';
import type { SimState } from '../../types.ts';
import { dayRoll, rainOn } from '../../weather.ts';
import { applyEffects } from '../effects.ts';
import { emptyStrip, farmOf, patchFarm, since, THROWS, type CropId, type Strip } from '../farm.ts';

export interface Crop {
  name: string;
  /** Days of the year between which it can go into the ground. */
  sow: readonly [from: number, to: number];
  /** Days until it is ripe, and how long it waits for him after that. */
  days: number;
  waits: number;
  /** How often it wants water before it is ripe. Rain counts. */
  drinks: number;
  /** Harvests from one sowing, and the days between them. */
  pickings: number;
  between: number;
  seed: number;
  /** Sacks from a perfect strip each time, and what a sack is usually worth. */
  sacks: number;
  price: number;
  about: string;
}

export const CROPS: Record<CropId, Crop> = {
  mustard: { name: 'Mustard', sow: [1, 11], days: 13, waits: 8, drinks: 1, pickings: 1, between: 0, seed: 60, sacks: 6, price: 72, about: 'Turns the whole view yellow and asks for nothing.' },
  wheat: { name: 'Wheat', sow: [1, 15], days: 17, waits: 8, drinks: 2, pickings: 1, between: 0, seed: 80, sacks: 7, price: 70, about: 'Slow. The one everybody will ask you about.' },
  carrots: { name: 'Carrots', sow: [12, 30], days: 7, waits: 6, drinks: 1, pickings: 1, between: 0, seed: 50, sacks: 5, price: 60, about: 'Red, sweet, and hidden until the last moment.' },
  okra: { name: 'Okra', sow: [26, 46], days: 6, waits: 5, drinks: 2, pickings: 3, between: 3, seed: 60, sacks: 3, price: 46, about: 'Picked three times. Itches every time.' },
  marigold: { name: 'Marigold', sow: [40, 56], days: 9, waits: 7, drinks: 1, pickings: 1, between: 0, seed: 70, sacks: 5, price: 68, about: 'The whole city wants it in the week before Diwali.' },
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

/** Rain that fell on the field since it last had water. */
const rainedSince = (from: number, day: number): boolean =>
  Array.from({ length: Math.min(8, Math.max(0, day - from)) }, (_, i) => day - i).some(date => rainOn(date).length > 0);

/** The next drink is due. It never dies of thirst; it only sulks. */
export function thirsty(strip: Strip, day: number): boolean {
  if (!strip.crop || strip.pickings || phaseOf(strip, day) !== 'growing') return false;
  const { drinks, days } = CROPS[strip.crop];
  if (strip.drinks >= drinks || rainedSince(Math.max(strip.sownOn, strip.drankOn), day)) return false;
  return day >= strip.sownOn + Math.round(strip.drinks * days / drinks) && day > strip.drankOn;
}

const mean = (values: readonly number[]): number => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
/** Pixels off the line that a plough may wander before anybody can see it in the crop. */
const WANDER = 7;

/** 1 for furrows like a ruler. The worst driver in the district still gets something to grow. */
export const straightness = ({ furrows }: Strip): number => 1 - 0.5 * Math.min(1, mean(furrows.flat().map(Math.abs)) / WANDER);
export const coverage = ({ seeds }: Strip): number => seeds.reduce((sum, seed) => sum + seed, 0) / THROWS;

/** Share of the best harvest that stands in the field. A missed week costs a quarter, never everything. */
export function condition(strip: Strip, day: number): number {
  if (!strip.crop) return 0;
  const { drinks } = CROPS[strip.crop];
  const wet = rainedSince(strip.sownOn, Math.min(day, ripeOn(strip))) ? 1 : 0;
  const watered = 0.72 + 0.28 * Math.min(1, (strip.drinks + wet) / drinks);
  const late = phaseOf(strip, day) === 'over' ? 0.75 : 1;
  return straightness(strip) * (0.35 + 0.65 * coverage(strip)) * watered * (1 - strip.lost) * late;
}

/** Whole sacks from cutting it today. `hands` is how cleanly he worked, 0 to 1. */
export function sacksFrom(strip: Strip, day: number, hands = 1): number {
  if (!strip.crop) return 0;
  return Math.max(1, Math.round(CROPS[strip.crop].sacks * condition(strip, day) * (0.75 + 0.25 * hands)));
}

// --- What he does to them ---

export function setStrip(state: SimState, index: number, change: Partial<Strip>): SimState {
  return patchFarm(state, { strips: farmOf(state).strips.map((strip, i) => i === index ? { ...strip, ...change } : strip) });
}

export const plough = (state: SimState, index: number, furrow: number[]): SimState => {
  const strip = farmOf(state).strips[index];
  const fresh = strip.furrows.length === 2 ? emptyStrip() : strip;
  return setStrip(state, index, { ...fresh, crop: null, furrows: [...fresh.furrows, furrow] });
};

export function sow(state: SimState, index: number, crop: CropId, seeds: number[]): SimState {
  if (phaseOf(farmOf(state).strips[index], state.day) !== 'ploughed') return state;
  return setStrip(state, index, { crop, seeds, sownOn: state.day, drinks: 0, drankOn: 0, lost: 0, pickings: 0, pickedOn: 0 });
}

/** `spilt` is the share that ran over the edge and took seed with it. */
export function drink(state: SimState, index: number, spilt = 0): SimState {
  const strip = farmOf(state).strips[index];
  return setStrip(state, index, { drinks: strip.drinks + 1, drankOn: state.day, lost: Math.min(0.5, strip.lost + spilt * 0.12) });
}

export function eaten(state: SimState, index: number, share: number): SimState {
  const strip = farmOf(state).strips[index];
  return setStrip(state, index, { lost: Math.min(0.5, strip.lost + share) });
}

/** Into the shed. The last picking leaves stubble, which has to be ploughed again. */
export function harvest(state: SimState, index: number, hands: number): SimState {
  const strip = farmOf(state).strips[index];
  if (!strip.crop || !['ripe', 'over'].includes(phaseOf(strip, state.day))) return state;
  const { store } = farmOf(state);
  const kept = patchFarm(state, { store: { ...store, [strip.crop]: (store[strip.crop] ?? 0) + sacksFrom(strip, state.day, hands) } });
  const last = strip.pickings + 1 >= CROPS[strip.crop].pickings;
  return setStrip(kept, index, last ? emptyStrip() : { pickings: strip.pickings + 1, pickedOn: state.day });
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
