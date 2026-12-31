import type { SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';
import { hasRead, keepRead, once } from './membership.ts';

/** Popular's plates are all marked 20 by somebody in a hurry. This is what the onion seller's scale says. */
export const PLATES = [
  { weighs: 23, guesses: [18, 20, 23], word: 'That explains Thursday.' },
  { weighs: 18, guesses: [18, 20, 23], word: 'Somebody has been proud of this one for years.' },
  { weighs: 22, guesses: [19, 20, 22], word: 'It was part of a boiler. It has not forgotten.' },
  { weighs: 19, guesses: [19, 20, 21], word: 'Closest one yet. Hari is almost sorry.' },
] as const;

export const nextPlate = (state: SimState): number => PLATES.findIndex((_, i) => !hasRead(state, `plate:${i}`));
/** Once all four are chalked, the bar stops having opinions. */
export const allWeighed = (state: SimState): boolean => nextPlate(state) < 0;

export function weigh(state: SimState, guess: number): SimState {
  const i = nextPlate(state);
  if (i < 0) return state;
  const right = PLATES[i].weighs === guess;
  return once(applyEffects(keepRead(state, `plate:${i}`), { fun: right ? 8 : 4, xp: { smarts: right ? 8 : 3 } }), 'weigh');
}
