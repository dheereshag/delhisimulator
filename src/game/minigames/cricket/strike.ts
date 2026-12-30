import type { Ball } from './ball.ts';
import { clamp, type Vec } from './field.ts';

/** From the key to the ball: a real downswing, short enough to feel immediate. */
export const DOWNSWING = 0.1;

export const SHOTS = {
  /**
   * `window` is the seconds of error that still find the edge, `at` the distance from the stumps where the bat meets
   * the ball, and `follow` the seconds before he can run.
   */
  defend: { label: 'Defend', window: 0.15, at: 1.35, reach: 0.62, power: 1.9, lift: -4, follow: 0.6 },
  push: { label: 'Push', window: 0.115, at: 1.5, reach: 0.62, power: 11.5, lift: 1, follow: 0.2 },
  loft: { label: 'Loft', window: 0.095, at: 1.55, reach: 0.56, power: 11, lift: 30, follow: 0.35 },
  swing: { label: 'Full swing', window: 0.075, at: 1.5, reach: 0.6, power: 20, lift: 30, follow: 0.45 },
} as const;

export type ShotId = keyof typeof SHOTS;
export type Stroke = 'drive' | 'loft' | 'heave' | 'pull' | 'cut' | 'block';

export interface Attempt {
  shot: ShotId;
  /** 0 is straight, 1 square on the off side to his right, -1 the same on the leg side. A little more is finer still. */
  aim: number;
  /** Where he stands, in metres right of his guard. */
  stance: number;
  /** Metres he has come down the pitch to meet it. */
  forward?: number;
  /** 1 is a decent club player. */
  power: number;
  /** Widens or narrows every window. */
  eye: number;
}

export interface Meeting {
  /** Seconds between the swing and the ideal moment: below zero is early. */
  late: number;
  /** 0 is a miss, a thin edge starts just above it and 1 is the middle of the bat. */
  quality: number;
  perfect: boolean;
  edge: boolean;
  v: Vec;
  stroke: Stroke;
}

/** Share of the window that counts as perfect. */
export const SWEET = 0.34;
/** Below this only the edge touches it. */
const EDGE = 0.2;
/** Behind square the bat only helps the ball on its way, and hardly lifts it. */
const FINE = 0.4;

const rad = (degrees: number): number => degrees * Math.PI / 180;

/** Seconds of error if the bat came down now. Negative: the ball is still on its way. */
export function lateness(ball: Ball, shot: ShotId, forward = 0): number {
  return (SHOTS[shot].at + forward - ball.p.z) / Math.max(1, -ball.v.z);
}

export function strokeFor(shot: ShotId, aim: number, height: number): Stroke {
  if (shot === 'defend') return 'block';
  if (height > 0.8 && aim < 0) return 'pull';
  if (height > 0.45 && aim > 0) return 'cut';
  return shot === 'swing' ? 'heave' : shot === 'loft' ? 'loft' : 'drive';
}

/**
 * How well a stroke suits the height of the ball. Full balls go back where they came from, short ones go square,
 * and toes are hard to lift.
 */
function comfort(shot: ShotId, aim: number, height: number): number {
  if (shot === 'defend') return height > 1.5 ? 0.5 : 1;
  if (height > 2) return 0;
  const lifted = shot === 'push' ? 1 : clamp(0.45 + height * 2.2, 0, 1);
  const square = Math.abs(aim) >= 1 ? 1 : Math.abs(aim);
  const straight = clamp(1.62 - height, 0.3, 1);
  const across = clamp(0.36 + height * 0.8, 0.3, 1) * clamp(2.6 - height * 0.95, 0.4, 1);
  return lifted * (straight * (1 - square) + across * square);
}

/** Reaching across the line works, but the bat is never quite straight. */
function acrossTheLine(aim: number, offset: number): number {
  return aim * offset < 0 ? clamp(1 - Math.abs(offset) * 0.7, 0.6, 1) : 1;
}

/** Where the bat meets the ball decides everything else. `luck` is a few throws between -1 and 1. */
export function strike(ball: Ball, attempt: Attempt, luck: readonly [number, number]): Meeting {
  const { shot, aim, stance, forward, power, eye } = attempt;
  const { window, reach, power: base, lift } = SHOTS[shot];
  const late = lateness(ball, shot, forward);
  const height = ball.p.y;
  const offset = ball.p.x - stance;
  const timing = Math.abs(late) / (window * eye);
  const stretch = Math.abs(offset) / reach;
  const stroke = strokeFor(shot, aim, height);
  const miss: Meeting = { late, quality: 0, perfect: false, edge: false, v: ball.v, stroke };
  if (timing >= 1 || stretch >= 1) return miss;
  const middle = timing < SWEET ? 1 : 1 - (timing - SWEET) / (1 - SWEET);
  const quality = middle * clamp(1.25 - stretch * stretch * 1.05, 0, 1) * comfort(shot, aim, height) * acrossTheLine(aim, offset);
  if (quality < 0.06) return miss;
  if (quality < EDGE && shot !== 'defend') return { ...miss, quality, edge: true, v: nick(ball, Math.sign(offset || late || 1), luck) };
  const perfect = timing < SWEET && quality > 0.82;
  const speed = base * power * (1 - 0.16 * aim * aim) * (0.25 + 0.75 * quality) * (1 + 0.012 * -ball.v.z);
  const side = aim * 50 + offset * 16 + late / (window * eye) * 30 * (shot === 'defend' ? 0.4 : 1) + luck[0] * 4 * (1.3 - quality);
  const rise = liftOf(shot, Math.abs(aim) > 1 ? lift * FINE : lift, height, quality) - late / (window * eye) * 9 * (shot === 'defend' ? 0 : 1) + luck[1] * 3 * (1.4 - quality);
  return { late, quality, perfect, edge: false, stroke, v: send(speed, clamp(side, -88, 88), rise) };
}

/** Half volleys go further up than balls dug out from under the toes. */
function liftOf(shot: ShotId, lift: number, height: number, quality: number): number {
  if (shot === 'defend' || shot === 'push') return lift + clamp(height - 0.8, 0, 1) * 7;
  return lift * clamp(0.55 + height * 0.9, 0.55, 1.1) + (1 - quality) * 11;
}

function send(speed: number, side: number, rise: number): Vec {
  const flat = Math.cos(rad(rise)) * speed;
  return { x: Math.sin(rad(side)) * flat, y: Math.sin(rad(rise)) * speed, z: Math.cos(rad(side)) * flat };
}

/** Off the edge: most of the pace stays on, and the wall behind has seen it before. */
function nick({ v }: Ball, side: number, luck: readonly [number, number]): Vec {
  return { x: side * (3.2 + 2 * Math.abs(luck[0])), y: 1.5 + luck[1] * 1.8, z: v.z * 0.55 };
}

export const verdict = ({ late, perfect, quality, edge }: Meeting): string =>
  perfect ? 'Middled!' : edge ? 'Edge' : quality === 0 ? Math.abs(late) > 0.3 ? 'Missed' : late < 0 ? 'Too early' : 'Too late' : late < -0.02 ? 'Early' : late > 0.02 ? 'Late' : 'Good';
