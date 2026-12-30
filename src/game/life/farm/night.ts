import type { SimState } from '../../types.ts';
import { did, farmOf } from '../farm.ts';
import { growOvernight } from './crops.ts';
import { buildOvernight } from './house.ts';
import { roadOvernight } from './road.ts';

/** Every night since the last one that was counted, one after the other. The village does not wait for him. */
export function overnight(state: SimState): SimState {
  const last = farmOf(state).did.night ?? state.day;
  if (last === state.day && 'night' in farmOf(state).did) return state;
  let next = state;
  for (let day = last + 1; day <= state.day; day++) next = roadOvernight(buildOvernight(growOvernight({ ...next, day })));
  return did({ ...next, day: state.day }, 'night');
}
