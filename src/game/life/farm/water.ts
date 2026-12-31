import { dayOfYear, YEAR } from '../../calendar.ts';
import { takeTime } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { weatherOn } from '../../weather.ts';
import { did, didToday, farmOf, patchFarm } from '../farm.ts';
import { earn } from '../respect.ts';

// Water that is carried by hand. Whoever needs some asks `litresCarried`, and takes it with `useWater`.

/** What one bucket holds. */
export const BUCKET_LITRES = 15;
/** One on each end of the pole. */
export const MOST_BUCKETS = 2;
export const MOST_LITRES = BUCKET_LITRES * MOST_BUCKETS;

/** Litres in the buckets on his shoulder. 0 without the pole. */
export const litresCarried = (state: SimState): number => farmOf(state).water.litres;
/** Buckets with anything in them, 0 to 2. */
export const bucketsCarried = (state: SimState): number => Math.ceil(litresCarried(state) / BUCKET_LITRES);

export const setLitres = (state: SimState, litres: number): SimState =>
  patchFarm(state, { water: { ...farmOf(state).water, litres: Math.max(0, Math.min(MOST_LITRES, litres)) } });

/** Pours out up to `litres`. Ask `litresCarried` first for what there is. */
export const useWater = (state: SimState, litres = BUCKET_LITRES): SimState => setLitres(state, litresCarried(state) - litres);

// --- The well ---

/** Low before the rains, brim-full after them. Day of the year and level. */
const LEVELS: ReadonlyArray<readonly [day: number, level: number]> = [
  [1, 0.94], [12, 0.84], [23, 0.7], [34, 0.5], [46, 0.14], [50, 0.52], [YEAR, 0.94], [YEAR + 1, 0.94],
];

/** How high the water stands in the wells: 0 is mud, 1 is nearly at the rim. */
export function wellLevel(day: number): number {
  const today = dayOfYear(day);
  const next = LEVELS.findIndex(([from]) => from > today);
  const [[from, low], [to, high]] = [LEVELS[next - 1], LEVELS[next]];
  return low + (high - low) * (today - from) / (to - from);
}

export type Tide = 'low' | 'middle' | 'high';
/** In words, for whoever talks about it. */
export const tide = (day: number): Tide => wellLevel(day) < 0.36 ? 'low' : wellLevel(day) > 0.86 ? 'high' : 'middle';

/** Hand over hand, from wherever the water is today. */
export const pullsFor = (day: number): number => Math.round(9 - 4 * wellLevel(day));

/** The rope knows him after this many buckets, and he may let it get on with it. */
export const PRACTICE = 3;
export const practised = (state: SimState): boolean => farmOf(state).water.drawn >= PRACTICE;
/** Seconds between two hands on the rope: no quicker, and no slower. */
export const RHYTHM = { quick: 0.24, slow: 0.85 } as const;
export const inRhythm = (since: number): boolean => since >= RHYTHM.quick && since <= RHYTHM.slow;
/** Of what is in the bucket, over the edge with every hurried pull. It always comes up with something. */
export const SLOSH = 0.13;
const LEAST = 0.4;
export const sloshed = (full: number): number => Math.max(LEAST, full - SLOSH);

/** One bucket up. Nothing lost to speak of counts as clean. */
export function drew(state: SimState, full: number): SimState {
  const { water } = farmOf(state);
  return patchFarm(state, { water: { ...water, drawn: water.drawn + 1, clean: water.clean + Number(full >= 0.95) } });
}

// --- What it is for ---

const now = ({ day, minuteOfDay }: SimState): number => (day - 1) * 1440 + minuteOfDay;
export const hotDay = (day: number): boolean => weatherOn(day).high >= 35;

/** Straight from the bucket. The first one of the day does the most, and on a hot day it does more. */
export function drinkUp(state: SimState): SimState {
  const [first, hot] = [!didToday(state, 'well-drink'), hotDay(state.day)];
  return did(takeTime(state, 3, first ? { energy: hot ? 9 : 6, hp: hot ? 5 : 2, fun: 3 } : { energy: 2, fun: 1 }), 'well-drink');
}

/** Face, neck and arms. No soap, so it is not a bath, but the dust is gone. */
const RINSE_HOURS = 4;
export function rinse(state: SimState): SimState {
  const { hygiene } = state;
  const clean = { ...state, hygiene: { ...hygiene, soiled: null, cleanUntil: Math.max(hygiene.cleanUntil, now(state) + RINSE_HOURS * 60) } };
  return did(takeTime(clean, 5, { fun: didToday(state, 'well-rinse') ? 1 : 4, hp: hotDay(state.day) ? 3 : 1 }), 'well-rinse');
}

/** How often he has filled this person’s pot. */
export const potsFor = (state: SimState, who: string): number => farmOf(state).water.pots[who] ?? 0;
export const potWaiting = (state: SimState, who: string): boolean => !didToday(state, 'pot-' + who);
/** Pots after which somebody gives something back. */
export const RETURN = 3;

/** Once a day for each of them. It is not much, and it is noticed. */
export function fillPot(state: SimState, who: string): SimState {
  if (!potWaiting(state, who)) return state;
  const { water } = farmOf(state);
  const counted = patchFarm(state, { water: { ...water, pots: { ...water.pots, [who]: potsFor(state, who) + 1 } } });
  const thanks = potsFor(counted, who) === RETURN ? { groceries: 2, fun: 10 } : { fun: 6 };
  return earn(did(takeTime(counted, 4, { ...thanks, xp: { charm: 4 } }), 'pot-' + who), 'village', 2);
}

/** Both buckets, as full as his hands were steady. */
export const shoulder = (state: SimState, full: number): SimState => setLitres(takeTime(state, 5, { energy: -2, xp: { fitness: 4 } }), MOST_LITRES * full);

// --- On the way ---

/** Walking speed with water on his shoulder, as a share of the usual. */
export const burden = (state: SimState): number => litresCarried(state) > 0 ? 0.74 : 1;
/** How far the buckets swing, 0 to 1, after `dt` seconds of walking, turning or standing. */
export function swing(now: number, { moving, turned }: { moving: boolean; turned: boolean }, dt: number): number {
  const next = now + (moving ? 0.24 : -1.3) * dt + (turned ? 0.22 : 0);
  return Math.max(0, Math.min(1, next));
}
/** Past this it comes over the edge, this many litres a second at the worst. */
const [EDGE, SPILL] = [0.72, 2.6];
export const spilling = (swung: number): boolean => swung > EDGE;
export const spillWhile = (state: SimState, swung: number, dt: number): SimState =>
  spilling(swung) ? setLitres(state, litresCarried(state) - SPILL * dt * (swung - EDGE) / (1 - EDGE)) : state;
