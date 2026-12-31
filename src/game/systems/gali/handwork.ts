import { dayRoll } from '../../weather.ts';

export type Way = 'left' | 'right';

/** Everything two hands can be asked to do in a lane. */
export type Work =
  /** Keep E down. It slides back when he lets go. */
  | { verb: 'hold'; seconds: number }
  /** The same, but only while nobody is looking. */
  | { verb: 'creep'; seconds: number }
  /** Left, right, left, right, and not in a hurry. */
  | { verb: 'turns'; count: number }
  /** Keep the weight in the middle. */
  | { verb: 'balance'; seconds: number }
  /** E, at the right moment. */
  | { verb: 'catch'; times: number }
  /** Somebody calls out which way. `memory` shows them all once and then not again. */
  | { verb: 'calls'; count: number; memory?: boolean };
export type Verb = Work['verb'];

export interface Hands { e: boolean; left: boolean; right: boolean }
export const IDLE: Hands = { e: false, left: false, right: false };

export interface Effort {
  t: number;
  /** 0 to 1. */
  progress: number;
  slips: number;
  /** Where the needle or the marker is, from -1 to 1. */
  at: number;
  /** How fast the needle falls, or how far along its swing the marker is. */
  speed: number;
  /** Seconds since the last press, or in which this call has to be answered. */
  since: number;
  last: Way | null;
  held: Hands;
  /** For small jokes and sounds: what the last tick was. */
  beat: 'none' | 'good' | 'slip';
  /** 1, or less for whoever tries again after it has gone wrong: everything happens a little more slowly. */
  pace: number;
}
/** The pace of a second try. */
export const SECOND = 0.65;

/** How often he may go wrong before it counts as going wrong. */
export const PATIENCE: Record<Verb, number> = { hold: Infinity, creep: Infinity, turns: 3, balance: 3, catch: 4, calls: 3 };
/** Half the width of the good part of the bar. */
export const SWEET = 0.24;
const HURRY = 0.12;
/** Seconds to answer a call, and to read a list of them. */
export const ANSWER = 1.7;
export const READING = 2.6;

export const begin = (pace = 1): Effort => ({ pace, t: 0, progress: 0, slips: 0, at: 0, speed: 0, since: 0, last: null, held: IDLE, beat: 'none' });

/** Whoever must not wake opens an eye every now and then. */
export const watching = (t: number): boolean => t % 2.5 > 1.7;
/** The eye gives a warning first. */
export const stirring = (t: number): boolean => t % 2.5 > 1.35;

export const callAt = (seed: number, index: number): Way => dayRoll(seed, 700 + index) < 0.5 ? 'left' : 'right';

const triangle = (t: number): number => Math.abs((t % 2) - 1) * 2 - 1;

const good = (from: Effort, step: number, change: Partial<Effort> = {}): Effort => ({ ...from, ...change, progress: Math.min(1, from.progress + step), beat: 'good' });
const slip = (from: Effort, cost: number, change: Partial<Effort> = {}): Effort =>
  ({ ...from, ...change, progress: Math.max(0, from.progress - cost), slips: from.slips + 1, beat: 'slip' });

function hold(now: Effort, seconds: number, dt: number): Effort {
  const step = now.held.e ? dt / seconds : -dt / seconds * 0.6;
  return { ...now, progress: Math.max(0, Math.min(1, now.progress + step)) };
}

function creep(now: Effort, seconds: number, dt: number): Effort {
  // Keeping still while somebody looks costs nothing. That is the skill.
  if (!now.held.e && stirring(now.t)) return now;
  if (!now.held.e || !watching(now.t)) return hold(now, seconds, dt);
  return now.since > 1 ? slip(now, 0.3, { since: 0 }) : { ...now, since: 0 };
}

function pressed(before: Hands, now: Hands): Way | null {
  if (now.left && !before.left) return 'left';
  return now.right && !before.right ? 'right' : null;
}

function turns(now: Effort, before: Hands, count: number): Effort {
  const way = pressed(before, now.held);
  if (!way || way === now.last) return now;
  if (now.last && now.since < HURRY) return slip(now, 2 / count, { since: 0, last: way });
  return good(now, 1 / count, { since: 0, last: way });
}

function balance(now: Effort, seconds: number, dt: number, seed: number): Effort {
  const gust = Math.sin(now.t * 2.1 + seed) * 1.5 + Math.sin(now.t * 3.7 + seed * 2) * 0.9;
  const lean = Number(now.held.right) - Number(now.held.left);
  const speed = (now.speed + ((gust + now.at * 3.6) * now.pace + lean * 7.5) * dt) * Math.exp(-1.6 * dt);
  const at = now.at + speed * dt;
  if (Math.abs(at) >= 1) return slip(now, 0.12, { at: 0, speed: 0 });
  return { ...now, at, speed, progress: Math.min(1, now.progress + dt / seconds) };
}

function catching(now: Effort, before: Hands, times: number, dt: number): Effort {
  const phase = now.speed + dt * (0.75 + now.progress * 0.35) * now.pace;
  const moved = { ...now, speed: phase, at: triangle(phase) };
  if (!now.held.e || before.e || now.since < 0.2) return moved;
  return Math.abs(moved.at) <= SWEET ? good(moved, 1 / times, { since: dt }) : slip(moved, 0, { since: dt });
}

function calls(now: Effort, before: Hands, count: number, memory: boolean, seed: number): Effort {
  if (memory && now.t < READING) return { ...now, since: 0 };
  const index = now.slips + Math.round(now.progress * count);
  const way = pressed(before, now.held);
  if (way) return way === callAt(seed, index) ? good(now, 1 / count, { since: 0 }) : slip(now, 0, { since: 0 });
  return !memory && now.since > ANSWER / now.pace ? slip(now, 0, { since: 0 }) : now;
}

export function work(task: Work, effort: Effort, held: Hands, dt: number, seed = 1): Effort {
  const before = effort.held;
  const now: Effort = { ...effort, t: effort.t + dt, since: effort.since + dt, held, beat: 'none' };
  switch (task.verb) {
    case 'hold': return hold(now, task.seconds, dt);
    case 'creep': return creep(now, task.seconds, dt);
    case 'turns': return turns(now, before, task.count);
    case 'balance': return balance(now, task.seconds, dt, seed);
    case 'catch': return catching(now, before, task.times, dt);
    case 'calls': return calls(now, before, task.count, task.memory ?? false, seed);
  }
}

/** Which call is being answered. A wrong answer is still an answer, so the caller moves on. */
export const callIndex = ({ slips, progress }: Effort, count: number): number => slips + Math.round(progress * count);

export type Outcome = 'clean' | 'done' | 'spoilt';

export function outcome({ verb }: Work, { progress, slips }: Effort): Outcome | null {
  if (slips >= PATIENCE[verb]) return 'spoilt';
  if (progress < 0.999) return null;
  return slips ? 'done' : 'clean';
}
