import type { FolkId } from '../art/landmarks/folk.ts';
import type { Sky } from '../weather.ts';

/** Somebody going somewhere, perhaps with company. */
export interface Party {
  who: readonly FolkId[];
  /** Pixels a second. An unhurried walk is about 26. */
  pace: number;
}

interface Crowd extends Party {
  from: number;
  to: number;
  weight: number;
  on?: 'sunday' | 'weekdays';
}

/** Who is out, and when. Hours past 24 belong to the night before. */
const CROWDS: readonly Crowd[] = [
  { who: ['jogger'], pace: 58, from: 5.5, to: 8.5, weight: 4 },
  { who: ['joggerWoman'], pace: 54, from: 5.5, to: 8.5, weight: 4 },
  { who: ['uncle', 'uncleSweater'], pace: 25, from: 5.5, to: 9, weight: 5 },
  { who: ['sareeCardigan', 'sareeGreen'], pace: 24, from: 6, to: 9, weight: 5 },
  { who: ['sardarElder'], pace: 24, from: 5, to: 10, weight: 3 },
  { who: ['schoolboy', 'schoolgirl'], pace: 30, from: 6.75, to: 8.25, weight: 7, on: 'weekdays' },
  { who: ['sareeRed', 'schoolboy'], pace: 32, from: 7, to: 8.25, weight: 5, on: 'weekdays' },
  { who: ['schoolgirl', 'patkaBoy', 'schoolboy'], pace: 24, from: 13.25, to: 15, weight: 8, on: 'weekdays' },
  { who: ['clerk'], pace: 34, from: 8, to: 10.5, weight: 9, on: 'weekdays' },
  { who: ['coder'], pace: 33, from: 8.5, to: 11, weight: 7, on: 'weekdays' },
  { who: ['clerk'], pace: 28, from: 17.5, to: 21, weight: 7, on: 'weekdays' },
  { who: ['coder'], pace: 27, from: 18, to: 24.5, weight: 5 },
  { who: ['student'], pace: 30, from: 7.5, to: 21, weight: 5 },
  { who: ['student', 'coder'], pace: 25, from: 11, to: 22, weight: 4 },
  { who: ['hijab'], pace: 27, from: 8, to: 21.5, weight: 4 },
  { who: ['salwar'], pace: 28, from: 7.5, to: 22, weight: 5 },
  { who: ['sareeRed'], pace: 25, from: 8, to: 21, weight: 4 },
  { who: ['kurta'], pace: 26, from: 7, to: 23.5, weight: 4 },
  { who: ['sardar'], pace: 28, from: 7, to: 22.5, weight: 4 },
  { who: ['porter'], pace: 27, from: 6, to: 21, weight: 4 },
  { who: ['uncleSweater', 'sareeGreen', 'girl'], pace: 23, from: 17, to: 21.75, weight: 7 },
  { who: ['kurta', 'hijab', 'boy'], pace: 23, from: 17, to: 21.75, weight: 6 },
  { who: ['sardar', 'salwarPink', 'patkaBoy'], pace: 23, from: 10, to: 21.5, weight: 8, on: 'sunday' },
  { who: ['sareeRed', 'girl'], pace: 24, from: 10, to: 21, weight: 6, on: 'sunday' },
  { who: ['salwarPink', 'salwar'], pace: 24, from: 16, to: 22, weight: 5 },
  { who: ['kurta'], pace: 24, from: 22, to: 29, weight: 1 },
  { who: ['clerk'], pace: 36, from: 21, to: 26, weight: 2 },
];

/** People on foot within a few streets of him, by the hour. */
const BUSY = [3, 2, 1, 1, 3, 9, 16, 20, 24, 22, 18, 16, 17, 16, 14, 16, 21, 27, 31, 31, 27, 20, 13, 6] as const;

export function whoIsOut(day: number, hour: number): readonly Party[] {
  const sunday = day % 7 === 0;
  return CROWDS.filter(({ from, to, on }) => (!on || (on === 'sunday') === sunday) && ((hour >= from && hour < to) || hour + 24 < to));
}

/** Picks a party by weight, with a roll between 0 and 1. */
export function pickParty(day: number, hour: number, roll: number): Party | null {
  const out = whoIsOut(day, hour) as readonly Crowd[];
  let left = roll * out.reduce((sum, { weight }) => sum + weight, 0);
  for (const party of out) if ((left -= party.weight) < 0) return party;
  return out.at(-1) ?? null;
}

/** How many people the street should hold. Rain, fog and a May afternoon send them home. */
export function streetLife(day: number, hour: number, sky: Pick<Sky, 'rain' | 'fog' | 'heat' | 'dust'>): number {
  const now = Math.floor(hour) % 24;
  const people = BUSY[now] + (BUSY[(now + 1) % 24] - BUSY[now]) * (hour % 1);
  const sunday = day % 7 === 0 ? hour > 10 ? 1.25 : 0.75 : 1;
  return Math.round(people * sunday * (1 - 0.6 * sky.rain) * (1 - 0.35 * sky.fog) * (1 - 0.45 * sky.heat) * (1 - 0.5 * sky.dust));
}
