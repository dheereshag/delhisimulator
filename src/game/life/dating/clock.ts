import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';

/** Hours spent among people, with beds, meals or better air than the city has: only the clock moves, and what the days bring. */
export function awayFor(state: SimState, minutes: number): SimState {
  const { health, life: { needs } } = state;
  let next = state;
  for (let left = minutes; left > 0; left -= 120) {
    const later = advanceMinutes(next, Math.min(120, left));
    next = { ...later, health, life: { ...later.life, needs } };
  }
  return next;
}
