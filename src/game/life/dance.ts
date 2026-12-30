import { dayRoll } from '../weather.ts';

export type Step = 'left' | 'up' | 'down' | 'right';
const STEPS: readonly Step[] = ['left', 'up', 'down', 'right'];

/** Seconds from one beat of the drum to the next. */
export const BEAT = 0.52;
/** How far from the beat a foot may land and still belong to it. */
export const NEAR = 0.24;
/** Steps in every round: the drummer first, and then everybody else. */
const LENGTHS = [3, 4, 4, 5, 6] as const;
export const ROUNDS = LENGTHS.length;
/** Beats of nothing before each half, so that a round can be heard coming. */
const REST = 1;

/** What the drummer asks for. Never the same step three times, because then nobody looks up. */
export function phrase(day: number, round: number): Step[] {
  const steps: Step[] = [];
  for (let i = 0; i < LENGTHS[round]; i++) {
    const roll = Math.floor(dayRoll(day, 900 + round * 10 + i) * 4);
    const same = steps.at(-1) === STEPS[roll] && steps.at(-2) === STEPS[roll];
    steps.push(STEPS[same ? (roll + 1) % 4 : roll]);
  }
  return steps;
}

/** When the drummer shows step `i` of a round, and when it is his turn to dance it, in seconds from its beginning. */
export const shownAt = (i: number): number => (REST + i) * BEAT;
export const dancedAt = (length: number, i: number): number => (REST * 2 + length + i) * BEAT;
export const roundLasts = (length: number): number => (REST * 2 + length * 2 + 0.5) * BEAT;

export type Landing = 'good' | 'off' | null;

/** Which step a press belongs to, if any is due, and whether it is the right one. */
export function land(steps: readonly Step[], answered: readonly Landing[], pressed: Step, t: number): { i: number; how: Landing } | null {
  const i = steps.findIndex((_, n) => !answered[n] && Math.abs(dancedAt(steps.length, n) - t) <= NEAR);
  return i < 0 ? null : { i, how: steps[i] === pressed ? 'good' : 'off' };
}
