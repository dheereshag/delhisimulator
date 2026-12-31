import { CAR, clamp, DRAIN, GROUND, HOUSES, mix, PITCH, TREE, WASHING, WINDOW, type Vec } from './field.ts';

const GRAVITY = 9.8;
/** Slowing in the air, by the square of the speed. A taped tennis ball does not carry like leather. */
const DRAG = 0.0085;
export const RADIUS = 0.05;

/** What the day does to the ball. */
export interface Weather {
  /** Metres a second, positive to the right. */
  wind: number;
  /** 0 to 1. Water lying about keeps the ball low and stops it early. */
  wet: number;
}

export interface Ball {
  p: Vec;
  v: Vec;
  /** Metres a second sideways that it takes from the ground when it pitches. */
  turn: number;
  /** Metres a second squared sideways in the air. */
  swing: number;
  bounces: number;
  rolling: boolean;
  /** It has struck the wall of a house or the boundary, so it no longer counts as in the air. */
  touchedWall: boolean;
  /** Seconds until the tree gives it back. */
  stuck: number;
}

/** What it hit, and where. */
export type Knock =
  | { kind: 'ground' | 'back' | 'wall' | 'over' | 'window' | 'car' | 'tree' | 'washing' | 'drain'; at: Vec; speed: number }
  | { kind: 'stumps'; end: 0 | 1; at: Vec; speed: number };

export function newBall(p: Vec, v: Vec, spin: Partial<Pick<Ball, 'turn' | 'swing'>> = {}): Ball {
  return { p: { ...p }, v: { ...v }, turn: 0, swing: 0, bounces: 0, rolling: false, touchedWall: false, stuck: 0, ...spin };
}

export const speedOf = ({ v }: Ball): number => Math.hypot(v.x, v.y, v.z);

const onPitch = ({ x, z }: Vec): boolean => Math.abs(x) < PITCH.halfWidth && z > -1 && z < 16;

/** Hard clay throws it back up, grass swallows some of it, and water most. */
function bounce(ball: Ball, wet: number): void {
  const { v } = ball;
  const clay = onPitch(ball.p);
  const spring = (clay ? 0.62 : 0.5) * (1 - 0.35 * wet);
  const grip = clay ? 0.86 + 0.08 * wet : 0.86 - 0.12 * wet;
  v.y = -v.y * spring;
  v.x = v.x * grip + (ball.bounces === 0 ? ball.turn : 0);
  v.z *= grip;
  ball.swing = 0;
  ball.bounces++;
  if (v.y < 0.9) {
    v.y = 0;
    ball.rolling = true;
  }
}

function roll(ball: Ball, dt: number, wet: number): void {
  const { v } = ball;
  const speed = Math.hypot(v.x, v.z);
  const left = Math.max(0, speed - (onPitch(ball.p) ? 1.6 : 2.5 + 3 * wet) * dt - speed * 0.22 * dt);
  const share = speed ? left / speed : 0;
  v.x *= share;
  v.z *= share;
}

function fly(ball: Ball, dt: number, { wind }: Weather): void {
  const { v } = ball;
  const pull = DRAG * speedOf(ball) * dt;
  v.x += (ball.swing - (v.x - wind) * pull / dt) * dt;
  v.y -= (GRAVITY + v.y * pull / dt) * dt;
  v.z -= v.z * pull;
}

/** Turns the ball back from an upright wall it is moving into. */
function rebound(ball: Ball, axis: 'x' | 'z', at: number, keep: number): void {
  ball.p[axis] = at;
  ball.v[axis] *= -keep;
  ball.v[axis === 'x' ? 'z' : 'x'] *= 0.75;
  ball.touchedWall = true;
}

type Check = (ball: Ball, from: Vec, speed: number) => Knock | null;
const between = (value: number, low: number, high: number): boolean => value >= low && value <= high;
const crossed = (from: number, to: number, line: number): boolean => (from - line) * (to - line) <= 0 && from !== to;

const stumps: Check = (ball, from, speed) => {
  for (const end of [0, 1] as const) {
    const line = PITCH.stumps[end];
    if (!crossed(from.z, ball.p.z, line) || ball.p.y > PITCH.stumpHeight) continue;
    const x = mix(from.x, ball.p.x, (line - from.z) / (ball.p.z - from.z));
    if (Math.abs(x) > PITCH.stumpReach + RADIUS) continue;
    ball.v.z *= 0.35;
    ball.v.x += x * 6;
    ball.v.y += speed * 0.12;
    return { kind: 'stumps', end, at: { x, y: ball.p.y, z: line }, speed };
  }
  return null;
};

/** The house fronts and the wall between them. Whatever clears the wall is somebody else's problem now. */
const frontWall: Check = (ball, _from, speed) => {
  const { p } = ball;
  if (p.z < GROUND.front) return null;
  const at = { ...p, z: GROUND.front };
  if (between(p.x, WINDOW.x1, WINDOW.x2) && between(p.y, WINDOW.y1, WINDOW.y2)) {
    ball.v = { x: 0, y: 0, z: 1 };
    return { kind: 'window', at, speed };
  }
  const house = Object.values(HOUSES).find(({ x1, x2, top }) => between(p.x, x1, x2) && p.y < top);
  if (p.y < GROUND.wall || house) rebound(ball, 'z', GROUND.front - 0.01, 0.45);
  return { kind: p.y < GROUND.wall ? 'wall' : 'over', at, speed };
};

const sideWalls: Check = (ball, _from, speed) => {
  const { p } = ball;
  if (Math.abs(p.x) < GROUND.side) return null;
  const at = { ...p, x: Math.sign(p.x) * GROUND.side };
  if (p.y >= GROUND.wall) return { kind: 'over', at, speed };
  rebound(ball, 'x', at.x * 0.9995, 0.5);
  return { kind: 'wall', at, speed };
};

const backWall: Check = (ball, _from, speed) => {
  if (ball.p.z > GROUND.back || ball.v.z >= 0) return null;
  const at = { ...ball.p, z: GROUND.back };
  rebound(ball, 'z', GROUND.back + 0.01, 0.42);
  ball.touchedWall = false; // The wall keeps wicket. It does not count as the boundary.
  return { kind: 'back', at, speed };
};

const car: Check = (ball, from, speed) => {
  const { p } = ball;
  if (!between(p.x, CAR.x1, CAR.x2) || !between(p.z, CAR.z1, CAR.z2) || p.y > CAR.top) return null;
  const at = { ...p };
  if (from.y >= CAR.top) {
    p.y = CAR.top;
    ball.v.y = Math.abs(ball.v.y) * 0.4;
  } else if (between(from.x, CAR.x1, CAR.x2)) rebound(ball, 'z', from.z, 0.4);
  else rebound(ball, 'x', from.x, 0.4);
  ball.touchedWall = false;
  return { kind: 'car', at, speed };
};

/** The trunk is a wall. The crown keeps the ball for a moment and drops it where it likes. */
const tree: Check = (ball, _from, speed) => {
  const { p, v } = ball;
  const across = Math.hypot(p.x - TREE.x, p.z - TREE.z);
  if (p.y < TREE.crown - TREE.spread && across < TREE.trunk) {
    const [nx, nz] = [(p.x - TREE.x) / (across || 1), (p.z - TREE.z) / (across || 1)];
    ball.v = { x: nx * speed * 0.4, y: v.y * 0.5, z: nz * speed * 0.4 };
    p.x = TREE.x + nx * TREE.trunk;
    p.z = TREE.z + nz * TREE.trunk;
    return { kind: 'tree', at: { ...p }, speed };
  }
  if (ball.stuck < 0 || speed < 2.5 || Math.hypot(across, p.y - TREE.crown) > TREE.spread) return null;
  ball.v = { x: v.x * 0.06, y: -0.4, z: v.z * 0.06 };
  ball.stuck = 0.35 + (Math.abs(p.x * 7.3 + p.y * 3.1) % 1) * 0.6;
  return { kind: 'tree', at: { ...p }, speed };
};

const washing: Check = (ball, from, speed) => {
  const { p, v } = ball;
  if (!crossed(from.z, p.z, WASHING.z) || !between(p.x, WASHING.x1, WASHING.x2) || !between(p.y, WASHING.y1, WASHING.y2)) return null;
  ball.v = { x: v.x * 0.1, y: 0, z: v.z * 0.08 };
  return { kind: 'washing', at: { ...p }, speed };
};

const drain: Check = (ball, _from, speed) => {
  const { p } = ball;
  const inside = between(p.x, DRAIN.x1, DRAIN.x2) && between(p.z, DRAIN.z1, DRAIN.z2) && p.y <= RADIUS + 0.02;
  if (!inside || !speedOf(ball)) return null;
  ball.v = { x: 0, y: 0, z: 0 };
  ball.rolling = true;
  return { kind: 'drain', at: { ...p }, speed };
};

const CHECKS: readonly Check[] = [stumps, washing, tree, car, drain, frontWall, sideWalls, backWall];

function ground(ball: Ball, { wet }: Weather): Knock | null {
  if (ball.rolling || ball.p.y > RADIUS || ball.v.y >= 0) return null;
  const speed = -ball.v.y;
  ball.p.y = RADIUS;
  bounce(ball, wet);
  return { kind: 'ground', at: { ...ball.p }, speed };
}

function hang(ball: Ball, dt: number): void {
  ball.stuck -= dt;
  // Below zero means that the tree has had its turn with this ball.
  if (ball.stuck <= 0) ball.stuck = -1;
}

/** Moves the ball by a few milliseconds and reports what it ran into. */
export function moveBall(ball: Ball, dt: number, weather: Weather): Knock[] {
  if (ball.stuck > 0) {
    hang(ball, dt);
    return [];
  }
  const from = { ...ball.p };
  if (ball.rolling) roll(ball, dt, weather.wet);
  else fly(ball, dt, weather);
  for (const axis of ['x', 'y', 'z'] as const) ball.p[axis] += ball.v[axis] * dt;
  const speed = speedOf(ball);
  const knocks: Knock[] = [];
  const landed = ground(ball, weather);
  if (landed) knocks.push(landed);
  for (const check of CHECKS) {
    const knock = check(ball, from, speed);
    if (knock) knocks.push(knock);
  }
  return knocks;
}

export interface Step extends Vec { t: number; bounces: number; loose: boolean }

/** Where the ball will be, for fielders who can judge it. */
export function foresee(ball: Ball, seconds: number, weather: Weather, dt = 1 / 40): Step[] {
  const ghost: Ball = { ...ball, p: { ...ball.p }, v: { ...ball.v } };
  const steps: Step[] = [];
  for (let t = dt; t <= seconds; t += dt) {
    if (moveBall(ghost, dt, weather).some(({ kind }) => kind === 'over' || kind === 'window')) break;
    steps.push({ ...ghost.p, t, bounces: ghost.bounces, loose: ghost.touchedWall });
    if (ghost.rolling && speedOf(ghost) < 0.2) break;
  }
  return steps;
}

/** The velocity that takes a ball from one point to another in a given time, falling as it goes. */
export function lob(from: Vec, to: Vec, seconds: number): Vec {
  const t = clamp(seconds, 0.05, 6);
  return { x: (to.x - from.x) / t, y: (to.y - from.y) / t + GRAVITY * t / 2, z: (to.z - from.z) / t };
}
