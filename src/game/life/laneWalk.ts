import { LENGTH } from '../art/gali/plan.ts';
import { KMH, SPEED } from '../config.ts';
import type { SimState } from '../types.ts';
import { patchLife } from './index.ts';

/** Days on which he has to have walked the lane before his feet know it by themselves. */
export const BY_HEART = 3;
/** Minutes from his gate to the main road. A second is a minute, as everywhere. */
export const LANE_MINUTES = Math.round(LENGTH / (SPEED.walk * KMH));

/** Another day on which he walked from one end to the other, or back. */
export function walkedLane(state: SimState): SimState {
  const { walks } = state.life.gali;
  return walks.day === state.day ? state : patchLife(state, 'gali', { walks: { day: state.day, days: walks.days + 1 } });
}

export const knowsLane = ({ life }: SimState): boolean => life.gali.walks.days >= BY_HEART;
