import * as z from 'zod';
import type { SimState } from '../../types.ts';

const count = z.int().min(0).default(0);
const tally = z.record(z.string(), z.int().min(0)).default({});

const daySchema = z.object({
  day: count,
  /** Plates by dish, and how full they have made him. */
  eaten: tally,
  full: z.number().min(0).default(0),
  puffs: count,
  /** How often he has done each pleasant thing. The first time is worth the most. */
  done: tally,
});
export type Today = z.infer<typeof daySchema>;

/** Eating out, wrestling, and everything else in the city that is done for its own sake. */
export const treatsSchema = z.object({
  today: daySchema.default(() => daySchema.parse({})),
  /** Dishes he has tasted, in order. */
  tried: z.array(z.string()).default([]),
  /** Plates bought from each seller. */
  visits: tally,
  stamps: count,
  /** Full cards he has not used. */
  cards: count,
  /** 0 to 100: how much chilli he can take without telling everybody. */
  heat: z.number().min(0).max(100).default(12),
  /** How hot he ordered last time. */
  spice: z.int().min(0).max(2).default(1),
  /** Rivals beaten at the water puffs so far. */
  rival: count,
  pit: z.object({
    /** Wrestlers beaten so far, which is also the place on the ladder of the next one. */
    tier: count,
    met: z.boolean().default(false),
    /** Bouts lost against that one. Every one of them teaches him how the other stands. */
    lost: count,
    /** Years in which he won the tournament, and the last one he entered. */
    titles: z.array(z.int()).default([]),
    entered: count,
  }).prefault({}),
  temple: z.object({ visits: count, hours: count, last: count }).prefault({}),
  garden: z.object({
    laps: count,
    /** Seconds for the quickest one, or 0. */
    best: z.number().min(0).default(0),
    chapter: count,
    sketches: z.array(z.string()).default([]),
    ducks: count,
  }).prefault({}),
  park: z.object({
    /** Centimetres, off the swing. */
    jump: count,
    stories: z.array(z.string()).default([]),
    balls: count,
  }).prefault({}),
  bazaar: z.object({
    /** T-shirts from the Sunday market, as places in SHIRTS. */
    shirts: z.array(z.int()).default([]),
    /** Rupees talked off prices, in all. */
    saved: count,
    deals: count,
    /** The last word of each seller this Sunday, by what it was about. 0 is: go, then. */
    words: z.object({ day: count, last: tally }).prefault({}),
  }).prefault({}),
});
export type Treats = z.infer<typeof treatsSchema>;

export const initialTreats = (): Treats => treatsSchema.parse({});

export const treatsOf = (state: SimState): Treats => state.life.treats;

export const patchTreats = (state: SimState, change: Partial<Treats>): SimState =>
  ({ ...state, life: { ...state.life, treats: { ...state.life.treats, ...change } } });

/** One corner of it, such as the garden. */
export function patchCorner<K extends 'pit' | 'temple' | 'garden' | 'park' | 'bazaar'>(state: SimState, corner: K, change: Partial<Treats[K]>): SimState {
  return patchTreats(state, { [corner]: { ...state.life.treats[corner], ...change } });
}

/** The day so far. Yesterday's plate does not count. */
export function todayOf(state: SimState): Today {
  const { today } = state.life.treats;
  return today.day === state.day ? today : daySchema.parse({ day: state.day });
}

export const patchToday = (state: SimState, change: Partial<Today>): SimState => patchTreats(state, { today: { ...todayOf(state), ...change } });

export const doneToday = (state: SimState, id: string): number => todayOf(state).done[id] ?? 0;

/** The first time today is worth all of it, the second a third, and after that it is a habit. */
export function worth(state: SimState, id: string): number {
  return [1, 0.35][doneToday(state, id)] ?? 0.1;
}

export function markDone(state: SimState, id: string): SimState {
  const { done } = todayOf(state);
  return patchToday(state, { done: { ...done, [id]: (done[id] ?? 0) + 1 } });
}
