import type { SimState } from '../types.ts';

export interface Perch {
  x: number;
  y: number;
  /** Height of whatever she is lying on. */
  lift: number;
  /** Frame: 2 sitting, 4 asleep. */
  pose: 2 | 4;
  line: string;
}

/** One cat, eight offices. */
export const PERCHES: readonly Perch[] = [
  { x: 502, y: 1034, lift: 28, pose: 4, line: 'On the wall, on top of somebody’s love story. No comment from her.' },
  { x: 879, y: 1396, lift: 0, pose: 2, line: 'Beside the kulfi cart. Not begging. Supervising.' },
  { x: 1574, y: 1390, lift: 9, pose: 4, line: 'A whole bench. I have paid rent on less space.' },
  { x: 1210, y: 1562, lift: 26, pose: 4, line: 'On the Ambassador. She sits in the back, naturally.' },
  { x: 1210, y: 1454, lift: 27, pose: 2, line: 'On the letterbox. The post office finally has staff.' },
  { x: 642, y: 1792, lift: 17, pose: 2, line: 'On the rubble of phase two. The first resident.' },
  { x: 1752, y: 1262, lift: 24, pose: 4, line: 'Asleep on the tyres at the wrestling pit. Undefeated.' },
  { x: 1244, y: 1216, lift: 34, pose: 2, line: 'On a plaque from 1490. She says it was built for her.' },
];

/** Somewhere else every day, and everywhere in eight. */
export const perchOn = (day: number): number => day * 3 % PERCHES.length;

const PREFIX = 'cat:';
export const catId = (perch: number): string => PREFIX + perch;
export const catFound = ({ learned }: Pick<SimState, 'learned'>): number => learned.filter(id => id.startsWith(PREFIX)).length;
