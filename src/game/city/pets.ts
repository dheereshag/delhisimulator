import { patchLife } from '../life/index.ts';
import { changeNeeds } from '../life/needs.ts';
import { track } from '../life/stats.ts';
import type { SimState } from '../types.ts';

/** What fifteen seconds with an animal are worth, once a day each. */
export const PETTING = 3;

export const petted = ({ life, day }: SimState, name: string): boolean => life.city.pettedOn[name] === day;

export function pet(state: SimState, name: string): SimState {
  if (petted(state, name)) return state;
  const pettedOn = { ...state.life.city.pettedOn, [name]: state.day };
  return track(changeNeeds(patchLife(state, 'city', { pettedOn }), { fun: PETTING }), 'petted');
}
