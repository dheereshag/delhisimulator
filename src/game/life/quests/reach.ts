import { stageAt, type StageId } from '../../places.ts';
import type { SimState } from '../../types.ts';
import { onTrip } from '../journey.ts';
import type { Point } from './firstDays.ts';

/** Nobody walks out of here to run an errand. */
const FLIGHT: ReadonlySet<StageId> = new Set<StageId>(['airport', 'cabin', 'tokyo', 'kyoto', 'alps', 'singapore', 'dubai', 'london']);
/** An hour or more from the lane. */
const OUTING: ReadonlySet<StageId> = new Set<StageId>(['chandni', 'indiagate', 'cp', 'hauzkhas', 'dillihaat', 'country', 'farmhouse']);
/** What belongs to the journey itself, and a telephone that rings. */
const EN_ROUTE = /^(abroad|fly|call$)/;
/** Below this order somebody has named an hour, and he may want to leave for it. */
const APPOINTMENT = 10;

export interface Errand { target?: Point; order?: number }

const near = (here: StageId, { target }: Errand): boolean => {
  const there = target && stageAt(target.x, target.y);
  return there === here || (here === 'farmhouse' && there === 'country') || (here === 'country' && there === 'farmhouse');
};

/** Whether he could do something about it from where he is. Whatever waits in Delhi has to go on waiting while he is away. */
export function inReach(id: string, errand: Errand, state: SimState, here: StageId | null): boolean {
  if (onTrip(state) || (here && FLIGHT.has(here))) return EN_ROUTE.test(id) || (here !== null && near(here, errand));
  return !here || !OUTING.has(here) || !errand.target || (errand.order ?? 20) < APPOINTMENT || near(here, errand);
}
