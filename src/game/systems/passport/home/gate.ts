import { dwellingOf, frontOf } from '../../../art/homes/plan.ts';
import { place } from '../../../art/gali/plan.ts';
import type { SimState } from '../../../types.ts';
import type { Point } from '../../world.ts';

const LANE = place({ x: 134, y: 166 });

/** Where somebody with a form waits for him: the gate in the lane, or the front door of wherever he lives now. */
export function gateOf(state: SimState): Point {
  if (!dwellingOf(state.life.property.home)) return LANE;
  const { x, y } = frontOf(state).door;
  return { x: x + 30, y: y + 6 };
}
