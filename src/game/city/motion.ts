import { PLACES } from '../places.ts';

/** Shared clocks, so that the child and the swing agree about where the swing is. */
const TAU = Math.PI * 2;

/** Where the two swings hang. */
export const SEATS: readonly number[] = [PLACES.park.rect[0] + 23, PLACES.park.rect[0] + 41];

/** Length of the chains in each frame of a swing, 0 back to 4 forward. */
export const DROPS = [22, 25, 27, 25, 22] as const;

export function swing(seconds: number, seat: number): number {
  return Math.round(Math.sin(seconds * TAU / (2.1 + seat * 0.25) + seat * 1.7) * 2 + 2);
}

/** Lean of the see-saw: 0 left end down, 1 level, 2 right end down. It rests a little at both ends. */
export function tilt(seconds: number): number {
  const lean = Math.max(-1, Math.min(1, Math.sin(seconds * TAU / 2.6) * 1.6));
  return Math.round(lean) + 1;
}

/** Angle of the roundabout. */
export const spin = (seconds: number): number => seconds * 1.35;
