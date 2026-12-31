import type { SimState } from '../../types.ts';
import { applyEffects, type Effects } from '../effects.ts';
import { patchOutings } from './places.ts';

/** Of the pleasure, how much is left the second time on one day. */
const AGAIN = 0.35;

export const doneToday = (state: SimState, id: string): boolean => state.life.outings.doneOn[id] === state.day;
export const everDone = (state: SimState, id: string): boolean => state.life.outings.doneOn[id] !== undefined;

export const markDone = (state: SimState, id: string): SimState =>
  patchOutings(state, { doneOn: { ...state.life.outings.doneOn, [id]: state.day } });

/** Only the first time each day pays in full. After that it is still nice, but nobody learns anything. */
export function enjoy(state: SimState, id: string, effects: Effects): SimState {
  if (!doneToday(state, id)) return markDone(applyEffects(state, effects), id);
  const { fun = 0, cash = 0, energy = 0 } = effects;
  return applyEffects(state, { cash: Math.min(0, cash), energy: Math.min(0, energy), fun: fun > 0 ? Math.round(fun * AGAIN) : fun });
}

export const bestOf = (state: SimState, id: string): number => state.life.outings.best[id] ?? 0;

/** Keeps his best result, and tells whether this is it. */
export function record(state: SimState, id: string, score: number): { state: SimState; isBest: boolean } {
  const isBest = score > bestOf(state, id);
  return { state: isBest ? patchOutings(state, { best: { ...state.life.outings.best, [id]: score } }) : state, isBest };
}
