/** Seconds of breathing in, round by round. The uncles decide, and they are never the same. */
const BREATHS = [2, 1.6, 2.6, 1.4, 3, 2.2] as const;
export const ROUNDS = BREATHS.length;
export const LAUGH = 1.7;
/** Seconds away from the others at which it is not together any more. */
const APART = 0.7;

export interface Breath {
  round: number;
  /** In this phase of this round. */
  t: number;
  phase: 'in' | 'out';
  /** 0 to 1: the air in him, and in everybody else. */
  mine: number;
  /** When he began and stopped breathing in, in seconds of this round. */
  from: number | null;
  to: number | null;
  marks: readonly number[];
}

export const firstBreath = (): Breath => ({ round: 0, t: 0, phase: 'in', mine: 0, from: null, to: null, marks: [] });
export const breathOf = ({ round }: Breath): number => BREATHS[Math.min(ROUNDS - 1, round)];
/** The air in the others. */
export const theirs = (now: Breath): number => now.phase === 'in' ? Math.min(1, now.t / breathOf(now)) : Math.max(0, 1 - now.t / 0.5);
export const finished = ({ round }: Breath): boolean => round >= ROUNDS;
export const together = ({ marks }: Breath): number => marks.length ? marks.reduce((sum, mark) => sum + mark, 0) / marks.length : 0;

/** 1 for in and out with everybody, down to 0. */
function mark({ from, to }: Breath, long: number): number {
  if (from === null) return 0;
  const off = Math.max(0, from - 0.25) + Math.abs((to ?? long + LAUGH) - long);
  return Math.max(0, 1 - Math.max(0, off - 0.12) / APART);
}

/** One moment of the laughing club. `held` is his chest going up. */
export function breathe(now: Breath, held: boolean, dt: number): Breath {
  if (finished(now)) return now;
  const long = breathOf(now);
  const next = { ...now, t: now.t + dt, mine: Math.max(0, Math.min(1.12, now.mine + (held ? dt / long : -dt * 2.4))) };
  const at = now.phase === 'in' ? next.t : long + next.t;
  if (held && now.from === null && now.phase === 'in') next.from = at;
  if (!held && now.from !== null && now.to === null) next.to = at;
  if (now.phase === 'in') return next.t >= long ? { ...next, phase: 'out', t: 0 } : next;
  if (next.t < LAUGH) return next;
  return { round: now.round + 1, t: 0, phase: 'in', mine: 0, from: null, to: null, marks: [...now.marks, mark(next, long)] };
}
