import type { SimState } from '../../types.ts';

const [RUPEES, DAYS] = [10, 28] as const;

/** What the riders got for one quiet evening: a little more on every order, for four weeks. */
export function raise({ day, life: { missions: { done: { logout } } } }: SimState): number {
  return logout && day - logout.day < DAYS ? RUPEES : 0;
}
