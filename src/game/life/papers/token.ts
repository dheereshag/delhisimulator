import { papersOf, patchPapers, type Step } from '../papers.ts';
import type { SimState } from '../../types.ts';
import { call, workday } from './visit.ts';

/** Minutes that one person at a window takes, on average, including the sighing. */
const EACH = 3;

export const numberOf = (state: SimState, step: Step): number => 41 + (state.day * 7 + step.charCodeAt(0) * 5) % 48;
export const written = (n: number): string => String(n).padStart(3, '0');
export const tokenOf = (state: SimState, step: Step): string => `${step} ${written(numberOf(state, step))}`;

export interface Showing { number: number; mine: boolean }

/** What a board shows. The other two have somebody else's life on them. */
export function showing(state: SimState, step: Step): Showing {
  const { visit } = papersOf(state);
  const number = numberOf(state, step);
  if (visit?.step !== step) return { number: 1 + (Math.floor(state.minuteOfDay / EACH) + number) % 98, mine: false };
  if (call(state) === 'called') return { number, mine: true };
  return { number: number - Math.max(1, Math.ceil((visit.callAt - state.minuteOfDay) / EACH)), mine: false };
}

/** Five o'clock comes to everybody. He goes on tomorrow where he has stopped, which is the only mercy in the rules. */
export function tomorrow(state: SimState): SimState {
  const { slot, visit } = papersOf(state);
  if (!slot || !visit) return state;
  return patchPapers(state, { slot: { day: workday(state.day + 1), minute: 600 } });
}
