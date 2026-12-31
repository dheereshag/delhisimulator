import type { SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';
import { papersOf, patchPapers, receive } from '../papers.ts';
import { dayRoll } from '../../weather.ts';
import { PRICES } from './folder.ts';

/** Where the key of the records cupboard has its tea, and what people say when one asks for him. */
export const TEA_PLACES = [
  { at: { x: 800, y: 340 }, near: 'At Raghu’s tea stall', clue: 'He drinks at Raghu’s, on the market road, where the glasses are small and the news is large.' },
  { at: { x: 905, y: 1310 }, near: 'On Food Street, by the dumplings', clue: 'He says it is tea. It is on Food Street, and it is next to dumplings.' },
  { at: { x: 975, y: 800 }, near: 'By the children’s park', clue: 'By the children’s park. He likes to watch people who also do not want to go back inside.' },
] as const;

export const hunting = (state: SimState): boolean => papersOf(state).hunt?.day === state.day;

export const startHunt = (state: SimState): SimState => hunting(state) ? state : patchPapers(state, { hunt: { day: state.day, at: Math.floor(dayRoll(state.day, 671) * TEA_PLACES.length) } });

export const teaPlace = (state: SimState): typeof TEA_PLACES[number] | null => hunting(state) ? TEA_PLACES[papersOf(state).hunt!.at] : null;

/** Found him. The cupboard opens, and the ordinary fee is still twenty rupees. */
export function keyFound(state: SimState): SimState {
  if (!hunting(state) || state.balanceInr < PRICES.birth) return state;
  return applyEffects(patchPapers(receive(state, 'birth'), { hunt: null }), { cash: -PRICES.birth, xp: { charm: 5 } });
}
