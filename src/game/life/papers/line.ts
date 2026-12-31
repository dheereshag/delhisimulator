import { dampen, meet, papersOf, patchPapers } from '../papers.ts';
import type { SimState } from '../../types.ts';
import { stiffen } from '../rate.ts';
import { sunnyDelivers } from './offices.ts';
import { enter } from './visit.ts';

/** What Sunny sells, on the days on which it exists. */
export const SKIPS = 5;
/** Minutes in the sun: the line itself, each place in it, and each one he lost. */
const [LINE, PLACE, OVERTAKEN] = [8, 3, 6];
const LONGEST = 9;

export interface Stood { lost: number; damp: number; manners: number; sneha: boolean; kamla: boolean; /** He walked off, and came back to the end of it. */ gaveUp: boolean }

export const skipped = (state: SimState): number => papersOf(state).skip?.day === state.day ? papersOf(state).skip!.places : 0;

/** Paid for already. Every other day it even works. */
export const soldPlaces = (state: SimState): SimState => patchPapers(state, { skip: { day: state.day, places: sunnyDelivers(state) ? SKIPS : 0 } });

export const lineMinutes = (state: SimState, { lost, gaveUp }: Stood): number => LINE + (LONGEST - skipped(state)) * PLACE + lost * OVERTAKEN + (gaveUp ? 30 : 0);

/** Through the gate with whatever the line has left of him. */
export function stood(state: SimState, how: Stood): SimState {
  let next = enter(state, lineMinutes(state, how));
  if (how.damp) next = dampen(next, how.damp);
  if (how.manners > 0) next = stiffen(next, 1);
  if (how.sneha) next = meet(next, 'sneha');
  return how.kamla ? meet(next, 'kamla') : next;
}
