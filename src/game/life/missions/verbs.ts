import { dayRoll } from '../../weather.ts';

/** The hard parts of the missions as plain numbers. What they look like is in systems/missions. */

interface Point { x: number; y: number }

// --- Six chairs, swaying ---

/** What there is to know about somebody on the move. */
export interface Going extends Point { vx: number; vy: number; saddled: boolean; at: number }
/** Milliseconds. Whatever takes longer than this was a question on the screen, and that holds the stack for him. */
const HELD = 150;

/** How his pace has changed since a moment ago, in pixels a second. Getting on or off, being stopped by a question or being put elsewhere altogether does not count. */
export function changeOfPace(before: Going, now: Going): Point {
  const jumped = before.saddled !== now.saddled || now.at - before.at > HELD || Math.hypot(now.x - before.x, now.y - before.y) > 40;
  return jumped ? { x: 0, y: 0 } : { x: now.vx - before.vx, y: now.vy - before.vy };
}

/** How far the stack leans and how fast, on the map, so that every bend is as hard as its mirror image. */
export interface Sway { lean: Point; speed: Point; left: number; fell: boolean }
/** How hard a change of pace pushes, how fast it calms down, and how far it leans before the top one goes. */
const STACK = { push: 0.021, spring: 9, calm: 2.1, tips: 1 } as const;
export const loaded = (left: number): Sway => ({ lean: { x: 0, y: 0 }, speed: { x: 0, y: 0 }, left, fell: false });
export const leaning = ({ lean }: Sway): number => Math.hypot(lean.x, lean.y) / STACK.tips;

/** `jerk` is how much his pace has changed in this moment. */
export function sway(now: Sway, jerk: Point, dt: number, leeway = 1): Sway {
  // Each chair on top makes the ones below braver.
  const nerve = STACK.push * (0.5 + now.left * 0.1) / leeway;
  const swing = (way: 'x' | 'y'): number => (now.speed[way] - jerk[way] * nerve - now.lean[way] * STACK.spring * dt) * Math.exp(-STACK.calm * dt);
  const speed = { x: swing('x'), y: swing('y') };
  const next = { ...now, lean: { x: now.lean.x + speed.x * dt * 3, y: now.lean.y + speed.y * dt * 3 }, speed, fell: false };
  const far = leaning(next);
  if (far < 1 || !now.left) return next;
  // The rest of them swing back.
  return { ...loaded(now.left - 1), lean: { x: next.lean.x / far * -0.25, y: next.lean.y / far * -0.25 }, fell: true };
}

// --- Two vehicles, one lane ---

export interface Duel { t: number; gap: number; his: number; mine: number; blunder: boolean }
export const DUEL = { gap: 46, touch: 6 } as const;
export const duel = (): Duel => ({ t: 0, gap: DUEL.gap, his: 1, mine: 1, blunder: false });

/** His front wheel turns aside before he does. */
export const wavering = (t: number, seed = 1): boolean => {
  const beat = Math.floor(t / 2.6);
  return t % 2.6 > 0.9 + dayRoll(seed, 1500 + beat) * 0.5 && t % 2.6 < 2.35;
};

/** Going forward while he wavers wears him down. Going forward while he glares wears oneself down. */
export function faceOff(now: Duel, inching: boolean, dt: number, seed = 1, leeway = 1): Duel {
  const soft = wavering(now.t, seed);
  const t = now.t + dt;
  if (!inching) return { ...now, t, blunder: false, his: Math.min(1, now.his + dt * 0.02), mine: Math.min(1, now.mine + dt * 0.05) };
  const gap = Math.max(DUEL.touch, now.gap - dt * 5);
  return soft ? { t, gap, his: now.his - dt * 0.17 * leeway, mine: now.mine, blunder: false }
    : { t, gap: Math.min(DUEL.gap, now.gap + dt * 3), his: Math.min(1, now.his + dt * 0.05), mine: now.mine - dt * 0.3 / leeway, blunder: true };
}

// --- A fridge, four floors ---

export type Foot = 'left' | 'right';
export interface Climb { steps: number; wind: number; tilt: number; next: Foot; since: number; dropped: number; beat: 'none' | 'good' | 'slip' }
export const CLIMB = { steps: 33, flight: 11, rhythm: 0.34 } as const;
export const climb = (): Climb => ({ steps: 0, wind: 1, tilt: 0, next: 'left', since: 1, dropped: 0, beat: 'none' });
export const onLanding = ({ steps }: Climb): boolean => steps % CLIMB.flight === 0;

/** One foot after the other. Rushing tips it, and nobody breathes on the stairs, only on the landings. */
export function step(now: Climb, foot: Foot | null, dt: number, leeway = 1): Climb {
  const rest = { ...now, since: now.since + dt, tilt: Math.max(0, now.tilt - dt * 0.35), wind: Math.min(1, now.wind + dt * (onLanding(now) ? 0.42 : 0.06)), beat: 'none' as const };
  if (!foot) return rest;
  const early = rest.since < CLIMB.rhythm / leeway;
  const wrong = foot !== now.next;
  const tilt = rest.tilt + (wrong ? 0.4 : early ? 0.28 : 0) + (rest.wind < 0.15 ? 0.35 : 0);
  if (tilt >= 1) return { ...rest, tilt: 0, wind: 0.5, steps: Math.max(0, now.steps - 3), dropped: now.dropped + 1, since: 0, beat: 'slip' };
  if (wrong) return { ...rest, tilt, since: 0, beat: 'slip' };
  return { ...rest, tilt, wind: Math.max(0, rest.wind - 0.075), steps: now.steps + 1, next: foot === 'left' ? 'right' : 'left', since: 0, beat: 'good' };
}

// --- A line that somebody has drawn round everything ---

/** Pixels that the chalk is off the straight, at each metre. The contractor walked round things as well. */
const BENDS = [0, 0, 0, -8, -12, -12, -4, 5, 8, 5, -4, -4, 2, 8, 8, 4, 0] as const;
export function chalkAt(metre: number): number {
  const at = Math.max(0, Math.min(BENDS.length - 1, metre));
  const [from, to] = [BENDS[Math.floor(at)], BENDS[Math.ceil(at)]];
  return from + (to - from) * (at % 1);
}

// --- Being seen ---

/** Which way somebody looks who turns round every few seconds, and `false` while he is turning. */
export function lookout(t: number, period: number, offset = 0): { side: 1 | -1; warned: boolean } {
  const phase = (t + offset) % (period * 2);
  return { side: phase < period ? 1 : -1, warned: phase % period > period - 0.7 };
}

/** Inside a cone that opens to one side. */
export function inView(from: Point, side: 1 | -1, reach: number, at: Point): boolean {
  const [dx, dy] = [(at.x - from.x) * side, at.y - from.y];
  return dx > 6 && dx < reach && Math.abs(dy) < 6 + dx * 0.42;
}

// --- An animal with opinions ---

const HERD = { nerve: 62, close: 26, pace: 30, balk: 0.5 } as const;

/** Where she goes when he stands there: away from him, and not at all when he stands too close. */
export function shy(her: Point, him: Point, dt: number): Point & { moved: 'away' | 'balks' | 'no' } {
  const [dx, dy] = [her.x - him.x, her.y - him.y];
  const far = Math.hypot(dx, dy);
  if (far > HERD.nerve || far === 0) return { ...her, moved: 'no' };
  if (far < HERD.close) return { ...her, moved: 'balks' };
  const pace = HERD.pace * (1 - HERD.balk * (far - HERD.close) / (HERD.nerve - HERD.close)) * dt;
  return { x: her.x + dx / far * pace, y: her.y + dy / far * pace, moved: 'away' };
}

// --- Everybody would, if everybody did ---

export interface Household { needs: number }
/** Whether this one says yes, given how many already have. He counts himself. */
export const joins = ({ needs }: Household, promised: number): boolean => promised + 1 >= needs;

// --- A life in twenty-three kilos ---

export interface Thing { kilos: number; love: number }
export const LIMIT = 23;
export const weigh = (things: readonly Thing[]): number => Math.round(things.reduce((sum, { kilos }) => sum + kilos, 0) * 10) / 10;
export const loved = (things: readonly Thing[]): number => things.reduce((sum, { love }) => sum + love, 0);

/** The most love that fits. Small enough to try every bag there is. */
export function bestBag(things: readonly Thing[], limit = LIMIT): number {
  let best = 0;
  for (let bag = 0; bag < 1 << things.length; bag++) {
    const packed = things.filter((_, i) => bag >> i & 1);
    if (weigh(packed) <= limit) best = Math.max(best, loved(packed));
  }
  return best;
}
