import { BOUNDS, type Hole, type Point } from './course.ts';

export type Lie = 'tee' | 'fairway' | 'rough' | 'sand' | 'green' | 'water';

/** How far a full swing carries from each of them. On the green it is the length of a hard putt. */
export const REACH: Record<Lie, number> = { tee: 236, fairway: 214, rough: 158, sand: 104, green: 120, water: 0 };
/** How much of the flight is still in the ball when it comes down there. */
const RUN: Record<Lie, number> = { tee: 0.1, fairway: 0.15, rough: 0.05, sand: 0, green: 0.09, water: 0 };
const FRICTION: Record<Lie, number> = { tee: 150, fairway: 170, rough: 330, sand: 900, green: 74, water: 900 };
/** Pixels sideways for a full shot in the strongest wind. */
const DRIFT = 34;
/** The most that a swing at the wrong moment bends the ball, in radians. */
const BEND = 0.24;
const LEAVES = { radius: 13, height: 26 } as const;
const CUP = { radius: 4.5, speed: 92 } as const;
const PECK = 11;
export const MOST = 8;

const inside = (ovals: readonly (readonly [number, number, number, number])[], { x, y }: Point): boolean => ovals.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1);
export const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
export const angleTo = (a: Point, b: Point): number => Math.atan2(b.y - a.y, b.x - a.x);

export function lieAt(hole: Hole, at: Point): Lie {
  if (inside(hole.water, at)) return 'water';
  if (inside(hole.sand, at)) return 'sand';
  if (inside([hole.green], at)) return 'green';
  if (distance(at, hole.tee) < 9) return 'tee';
  return inside(hole.fairway, at) ? 'fairway' : 'rough';
}

export interface Swing {
  angle: number;
  /** 0 to 1. */
  power: number;
  /** -1 to 1, by how early or late the club came round. Putts have none. */
  timing: number;
}
export interface Wind { angle: number; force: number }

export interface Flight { from: Point; to: Point; height: number; seconds: number; leaves: boolean }

/** Where the ball comes down. Leaves in the way end the flight early. */
export function fly(hole: Hole, from: Point, { angle, power, timing }: Swing, wind: Wind): Flight {
  const carry = REACH[lieAt(hole, from)] * power;
  const bent = angle + timing * BEND;
  const drift = DRIFT * wind.force * power;
  const to = { x: from.x + Math.cos(bent) * carry + Math.cos(wind.angle) * drift, y: from.y + Math.sin(bent) * carry + Math.sin(wind.angle) * drift };
  const height = 8 + carry * 0.24;
  const whole: Flight = { from, to, height, seconds: 0.45 + carry / 210, leaves: false };
  for (let t = 0.04; t < 1; t += 0.02) {
    const at = along(whole, t);
    if (at.z < LEAVES.height && hole.trees.some(tree => distance(tree, at) < LEAVES.radius && distance(tree, from) > LEAVES.radius)) return { ...whole, to: at, height: at.z, seconds: whole.seconds * t, leaves: true };
  }
  return whole;
}

export function along({ from, to, height, leaves }: Flight, t: number): Point & { z: number } {
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, z: leaves ? height * Math.min(1, t * 2) : Math.sin(Math.PI * t) * height };
}

export interface Rolling extends Point { vx: number; vy: number }

const launched = ({ x, y }: Point, angle: number, length: number, lie: Lie): Rolling => {
  const speed = Math.sqrt(2 * FRICTION[lie] * Math.max(0, length));
  return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
};

export const putt = (from: Point, { angle, power }: Swing): Rolling => launched(from, angle, REACH.green * power, 'green');

/** What is left of the flight once it is on the ground. */
export function bounce(hole: Hole, flight: Flight): Rolling {
  const lie = lieAt(hole, flight.to);
  return launched(flight.to, angleTo(flight.from, flight.to), flight.leaves ? 0 : distance(flight.from, flight.to) * RUN[lie], lie);
}

export type Rest = 'rolling' | 'still' | 'cup' | 'water' | 'out';

/** Moves the ball in place and says what became of it. */
export function roll(hole: Hole, ball: Rolling, dt: number): Rest {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (distance(ball, hole.cup) < CUP.radius && speed < CUP.speed) return 'cup';
  if (ball.x < BOUNDS.left || ball.x > BOUNDS.right || ball.y < BOUNDS.top || ball.y > BOUNDS.bottom) return 'out';
  const lie = lieAt(hole, ball);
  if (lie === 'water') return 'water';
  if (speed < 3) return 'still';
  const kept = Math.max(0, speed - FRICTION[lie] * dt) / speed;
  ball.vx *= kept;
  ball.vy *= kept;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  return 'rolling';
}

/** The share of a full swing that would reach the flag from here with no wind at all. */
export function needed(hole: Hole, from: Point): number {
  const lie = lieAt(hole, from);
  const run = lie === 'green' ? 0 : RUN.green;
  // A putt that only just arrives does not drop, so a little more is asked for.
  return Math.min(1, distance(from, hole.cup) / (1 + run) / REACH[lie] + (lie === 'green' ? 0.05 : 0));
}

/** Up and down between his two favourite places, with a stop at each end. */
export function peacockAt([a, b]: readonly [Point, Point], t: number): Point & { way: 1 | -1 } {
  const lap = (t / 9) % 2;
  const share = Math.max(0, Math.min(1, (lap < 1 ? lap : 2 - lap) * 1.3 - 0.15));
  return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share, way: lap < 1 ? 1 : -1 };
}

/** He takes slow balls that come within reach, and puts them where they look better. */
export const pecks = (bird: Point, ball: Rolling): boolean => distance(bird, ball) < PECK && Math.hypot(ball.vx, ball.vy) < 120;

export const NAMES: Readonly<Record<number, string>> = { 1: 'IN ONE', 2: 'BIRDIE', 3: 'PAR', 4: 'BOGEY', 5: 'DOUBLE' };
export const nameOf = (strokes: number): string => NAMES[strokes] ?? 'IT WENT IN';
