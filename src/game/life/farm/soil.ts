import { PLACES, type AcreId } from '../../art/country/acres.ts';
import { seasonOf, type SeasonId } from '../../calendar.ts';
import type { SimState } from '../../types.ts';
import { rainOn } from '../../weather.ts';
import { farmOf, stripOf, type Strip } from '../farm.ts';
import { CROPS, growth, phaseOf, setStrip } from './crops.ts';

// Water in the ground. A strip is a hundred square metres, so a millimetre of rain is a hundred litres; a village has smaller buckets than that,
// and here a strip drinks what a man can carry.

export interface Soil {
  name: string;
  /** Litres that stay where the roots are. */
  holds: number;
  /** Share of what is too much that has gone by the next morning. */
  drains: number;
  /** Harvest from it, against the plot by the house. */
  yields: number;
  about: string;
}

export const SOILS: Record<AcreId, Soil> = {
  plot: { name: 'Loam', holds: 200, drains: 0.5, yields: 1, about: 'Forgives most things' },
  ribbon: { name: 'River clay', holds: 260, drains: 0.3, yields: 1.15, about: 'Holds water for a week, and in the rains for too long' },
  long: { name: 'Sand', holds: 150, drains: 0.75, yields: 1.1, about: 'Never drowns, and is thirsty again by Tuesday' },
  corner: { name: 'Black earth', holds: 240, drains: 0.5, yields: 1.35, about: 'The best in the village, and it knows' },
};
export const soilAt = (i: number): Soil => SOILS[PLACES[i].acre];

/** More than this runs into the neighbour's field. */
export const BRIM = 1.3;
/** Litres from one minute of the hardest rain. */
const RAIN = 0.5;
const SUN: Record<SeasonId, number> = { smog: 0.8, winter: 0.6, spring: 1, summer: 1.5, monsoon: 0.9 };
/** Litres a day that the sun takes from bare earth in spring. */
const BARE = 9;

/** Litres that have fallen on one strip by this minute of the day. */
export const rainLitres = (day: number, until = 1440): number =>
  rainOn(day).reduce((sum, { from, length, peak }) => sum + Math.max(0, Math.min(length, until - from)) * peak * RAIN, 0);

/** Litres it will use today: what grows on it, how big that is, and the sun. */
export function thirst(strip: Strip, day: number): number {
  const sun = SUN[seasonOf(day).id];
  if (phaseOf(strip, day) !== 'growing') return BARE * sun;
  return CROPS[strip.crop!].litres * sun * (0.65 + 0.45 * growth(strip, day));
}

/** How wet the ground is at this minute. 1 is all that the soil can hold, and above that it stands on top. */
export function moisture(state: SimState, i: number): number {
  const { day, minuteOfDay } = state;
  const strip = stripOf(state, i);
  const { holds } = soilAt(i);
  const litres = strip.wet + rainLitres(day, minuteOfDay) - thirst(strip, day) * minuteOfDay / 1440;
  return Math.max(0, Math.min(BRIM, litres / holds));
}

/** From dust to a pond. The words are for people, the numbers for the pump. */
export type Feel = 'dry' | 'thirsty' | 'good' | 'soaked';
export function feel(state: SimState, i: number): Feel {
  const strip = stripOf(state, i);
  const now = moisture(state, i);
  if (phaseOf(strip, state.day) !== 'growing') return now > 1 ? 'soaked' : 'good';
  const [low, high] = CROPS[strip.crop!].likes;
  // It says so on the day before it hurts, not on the day after.
  return now < low ? 'dry' : now - thirst(strip, state.day) / soilAt(i).holds < low ? 'thirsty' : now > high + 0.05 ? 'soaked' : 'good';
}
/** It wants water today. */
export const thirsty = (state: SimState, i: number): boolean => ['dry', 'thirsty'].includes(feel(state, i));

export function addWater(state: SimState, i: number, litres: number): SimState {
  const room = soilAt(i).holds * BRIM - moisture(state, i) * soilAt(i).holds;
  return setStrip(state, i, { wet: stripOf(state, i).wet + Math.min(litres, Math.max(0, room)) });
}
/** Litres on the strip that bring it up to this share. */
export const missing = (state: SimState, i: number, goal: number): number => Math.max(0, (goal - moisture(state, i)) * soilAt(i).holds);
/** Where a crop is happiest: well above thirst, with room for a shower. */
export const comfort = (i: number, state: SimState): number => {
  const { crop } = stripOf(state, i);
  if (!crop) return 0.5;
  const [low, high] = CROPS[crop].likes;
  return low + (high - low) * 0.75;
};

/** A cut in the bank with the spade, and the pond goes to the neighbour. */
export const drain = (state: SimState, i: number): SimState =>
  setStrip(state, i, { wet: Math.max(0, stripOf(state, i).wet - Math.max(0, moisture(state, i) - comfort(i, state)) * soilAt(i).holds) });

/** Judges the day that has just ended, and leaves in the ground what the next one begins with. Runs after midnight. */
function dried(state: SimState, i: number): SimState {
  const strip = stripOf(state, i);
  const yesterday = state.day - 1;
  const { holds, drains } = soilAt(i);
  const end = Math.max(0, Math.min(holds * BRIM, strip.wet + rainLitres(yesterday)) - thirst(strip, yesterday));
  const over = Math.max(0, end - holds);
  const wet = end - over * drains;
  if (phaseOf(strip, yesterday) !== 'growing') return setStrip(state, i, { wet });
  const [low, high] = CROPS[strip.crop!].likes;
  const share = end / holds;
  return setStrip(state, i, {
    wet,
    dry: strip.dry + Math.max(0, Math.min(1, (low - share) / low)),
    soaked: strip.soaked + Math.max(0, Math.min(1, (share - high) / 0.3)),
  });
}

export const dryOvernight = (state: SimState): SimState => farmOf(state).strips.reduce((next, _, i) => dried(next, i), state);
