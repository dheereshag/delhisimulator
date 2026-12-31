import type { SimState } from '../../types.ts';
import { did, farmOf } from '../farm.ts';
import { growOvernight } from './crops.ts';
import { pumpOvernight } from './gear.ts';
import { burnOvernight, visitOvernight } from './hook.ts';
import { buildOvernight } from './house.ts';
import { billOvernight } from './power.ts';
import { roadOvernight } from './road.ts';
import { dryOvernight } from './soil.ts';

/** In this order: the day is judged, the pumps run on what the line gives them, and then the post comes. */
const NIGHT: ReadonlyArray<(state: SimState) => SimState> = [dryOvernight, pumpOvernight, burnOvernight, billOvernight, visitOvernight, growOvernight, buildOvernight, roadOvernight];

/** Every night since the last one that was counted, one after the other. The village does not wait for him. */
export function overnight(state: SimState): SimState {
  const last = farmOf(state).did.night ?? state.day;
  if (last === state.day && 'night' in farmOf(state).did) return state;
  let next = state;
  for (let day = last + 1; day <= state.day; day++) next = NIGHT.reduce((now, rule) => rule(now), { ...next, day, minuteOfDay: 0 });
  return did({ ...next, day: state.day, minuteOfDay: state.minuteOfDay }, 'night');
}
