import type { StageId } from '../places.ts';
import type { SimState } from '../types.ts';

/** Off the city map, only here may somebody want something new of him. Everywhere else he has come for a reason. */
const OPEN: readonly StageId[] = ['gali', 'terrace', 'enclave', 'country', 'kitchenette', 'flat', 'floor', 'farmhouse', 'villa'];
/** Minutes around a time he has agreed with somebody. */
const EXPECTED = { before: 40, after: 60 } as const;

/** Somebody is waiting for him about now. */
function expected({ day, minuteOfDay, life: { dating: { plan } } }: SimState): boolean {
  return plan?.day === day && minuteOfDay > plan.minute - EXPECTED.before && minuteOfDay < plan.minute + EXPECTED.after;
}

/** Looking at somebody’s flat, between two homes, at a counter, or on his way to a date: not the moment for a stranger’s problem. */
export function engaged(state: SimState, stage: StageId | null): boolean {
  const { visit, packed } = state.life.property;
  return visit !== null || packed || expected(state) || (stage !== null && !OPEN.includes(stage));
}
