import type { RidePose } from './art/rider.ts';
import { SPEED, WHEELS_KMH } from './config.ts';
import { load } from './life/body.ts';
import { perk } from './life/flat.ts';
import { currentOwned, wheelsOf } from './life/garage.ts';
import { ailing } from './life/garage/faults.ts';
import { mastery } from './life/skills.ts';
import { scooterPerformance } from './simulation.ts';
import { FROM_EDGE } from './life/garage/kerb.ts';
import { ROAD, type Road, type Surface } from './surface.ts';
import type { SimState } from './types.ts';
import { puddles, wetness } from './weather.ts';

/** How the scooter moves. Pixels, seconds and radians; angles run clockwise from facing right, as on the screen. */
export interface Motion {
  vx: number;
  vy: number;
  /** Where the front wheel points, which is not always where he is going. */
  heading: number;
  /** Sideways speed left over once the tyres have done their best. Positive slides to his right. */
  slip: number;
  /** How long the tail has been out. */
  sliding: number;
  /** Off the ground after a hump or a kerb, and still rising at this speed. */
  height: number;
  climb: number;
  /** -1 to 1: into the turn, and from braking hard to front wheel up. */
  lean: number;
  pitch: number;
  throttle: boolean;
  brake: 'front' | 'rear' | null;
}

export interface Controls { x: number; y: number; brake: boolean }
export interface Machine {
  top: number;
  pull: number;
  grip: number;
  wet: number;
  /** Shares of the scooter’s nimbleness and of its brakes: a car takes its time over both. */
  turn?: number;
  stop?: number;
}
export interface Ground { surface: Surface; roads: readonly Road[] }

/** The old scooter, flat out. */
export const TOP_SPEED = SPEED.scooter * WHEELS_KMH;
/** The catalogue counts pull as if everything ran at its real speed. */
const EAGER = 0.5;
/** Slow enough to put a foot down and turn on the spot. */
export const WALKING_PACE = 40;
/** Faster than this sideways and the tail is sliding. */
const SLIDE = 30;
const GRIP = 1500;
const FRONT_BRAKE = 640;
const REAR_BRAKE = 400;
/** Share of sideways grip left with the back wheel locked, when only the front one still steers. */
const LOCKED = 0.34;
/** Share of the grip that he asks for in a bend. Only the back brake asks for more than there is. */
const CAREFUL = 0.8;
const GRAVITY = 520;
/** Slower than this he can steer onto the footpath at any angle. */
const KERB_PACE = 110;
/** No key is further than this from one of its neighbours' middle. */
const NEXT_KEY = 0.42;
/** Turned further than this from where he is going, the key means stop. */
const ABOUT_TURN = 2.1;

const HANDLING: Record<Surface, { grip: number; top: number; drag: number; soak: number }> = {
  road: { grip: 1, top: 1, drag: 0, soak: 0.45 },
  paving: { grip: 0.95, top: 0.65, drag: 35, soak: 0.45 },
  track: { grip: 0.7, top: 0.85, drag: 25, soak: 0.35 },
  grass: { grip: 0.6, top: 0.65, drag: 70, soak: 0.4 },
  /** Walking pace with an engine: there is somebody’s aunt round every corner. */
  lane: { grip: 0.95, top: 0.34, drag: 25, soak: 0.3 },
};

const clamp = (value: number, limit: number): number => Math.max(-limit, Math.min(limit, value));
const mix = (from: number, to: number, share: number): number => from + (to - from) * Math.max(0, Math.min(1, share));
/** The short way round, between -π and π. */
export const turnTo = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function parkedAt(heading: number): Motion {
  return { vx: 0, vy: 0, heading, slip: 0, sliding: 0, height: 0, climb: 0, lean: 0, pitch: 0, throttle: false, brake: null };
}

export const speedOf = ({ vx, vy }: Motion): number => Math.hypot(vx, vy);

/** On a flat tyre nobody goes faster than this share of anything. */
const FLAT = 0.32;

/** What petrol, parts, practice and rain make of whatever he is riding. Parts were bolted on to the old scooter. */
export function machineOf(state: SimState): Machine {
  const { id, model } = wheelsOf(state);
  const { torque, speed } = scooterPerformance(state);
  const skill = mastery(state, 'riding');
  const part = (kind: 'speed' | 'pull' | 'grip'): number => id === 'step' ? perk(state, kind) : 0;
  const { flat, faults } = currentOwned(state);
  const own = !state.life.garage.trial;
  const car = model.wheels === 4;
  return ailing({
    top: model.top * WHEELS_KMH * speed * (1 + part('speed') + 0.06 * skill) * (own && flat ? FLAT : 1),
    pull: model.pull * EAGER * torque * (1 + part('pull')) * (car ? 1 : load(state)),
    grip: model.grip + part('grip') + 0.25 * skill,
    wet: Math.max(wetness(state.day, state.minuteOfDay), 0.6 * puddles(state.day, state.minuteOfDay)),
    ...(car && { turn: 0.74, stop: 0.86 }),
  }, own ? faults : []);
}

/** How a road runs for somebody who wants to go that way: its direction, how far off he is, and how far to his right he rides. */
function follow({ along, across }: Road, want: number): { ahead: number; off: number; right: number } {
  const back = Math.abs(turnTo(along, want)) > Math.PI / 2;
  const ahead = back ? along + Math.PI : along;
  return { ahead, off: turnTo(ahead, want), right: back ? -across : across };
}

/**
 * Eight keys, and he goes where they point. On a road the key nearest to its direction follows the bend, and the ones
 * either side change lanes. At speed they stop at the kerb and run along it: only turning right into it crosses it.
 */
export function aim({ x, y }: Controls, heading: number, speed: number, roads: readonly Road[]): number | null {
  if (!x && !y) return null;
  const want = Math.atan2(y, x);
  if (!roads.length || Math.abs(turnTo(heading, want)) > ABOUT_TURN) return want;
  const [{ ahead, off, right }] = roads.map(road => follow(road, want)).sort((a, b) => Math.abs(a.off) - Math.abs(b.off));
  const along = Math.abs(off) < NEXT_KEY;
  if (!along && (roads.length > 1 || Math.abs(off) > 1.2)) return want;
  const room = speed < KERB_PACE ? 1 : Math.max(0, Math.min(1, (ROAD.half - 5 - Math.sign(off) * right) / 16));
  return ahead + off * room * (along ? mix(0.5, 0.25, speed / 180) : mix(1, 0.8, (speed - KERB_PACE) / 120));
}

/** How quickly the handlebar comes round, in radians a second. He leans no further than the tyres can hold. */
function steering(speed: number, hold: number): number {
  return speed < WALKING_PACE ? 12 : Math.min(mix(9, 4.6, (speed - WALKING_PACE) / 260), CAREFUL * hold / speed);
}

/** With the back wheel locked he throws it round as far as it will go. */
const thrown = (speed: number): number => 1.75 * mix(8.5, 4.6, (speed - WALKING_PACE) / 200);

/** Grip for the surface, in pixels a second squared. */
function tyres(machine: Machine, surface: Surface): number {
  const { grip, soak } = HANDLING[surface];
  return GRIP * grip * machine.grip * (1 - soak * machine.wet);
}

function alongRoad(forward: number, m: Motion, turn: number, machine: Machine, surface: Surface, hold: number, dt: number): number {
  const { top, drag } = HANDLING[surface];
  const limit = machine.top * top;
  const { stop = 1 } = machine;
  const speed = Math.abs(forward);
  let by = -(80 + 0.35 * speed);
  if (m.brake === 'front') by = -FRONT_BRAKE * hold * stop;
  else if (m.brake === 'rear') by = -REAR_BRAKE * hold * stop;
  else if (m.throttle && speed <= limit) return Math.min(limit, forward + Math.max(0, Math.cos(turn)) * machine.pull * (1.06 - speed / limit) * dt);
  if (speed > limit) by -= 160;
  return Math.sign(forward) * Math.max(0, speed + (by - drag) * dt);
}

/** Wheels off the road: no brakes, no steering, no second thoughts. */
function fly(m: Motion, dt: number): Motion {
  const height = m.height + m.climb * dt;
  const next = { ...m, height: Math.max(0, height), climb: m.climb - GRAVITY * dt, slip: 0, sliding: 0, throttle: false, brake: null };
  // The front fork takes the landing.
  return height > 0 ? next : { ...next, climb: 0, pitch: -0.7 };
}

export const airborne = (m: Motion): boolean => m.height > 0 || m.climb > 0;

/** One frame of riding. */
export function ride(m: Motion, controls: Controls, machine: Machine, { surface, roads }: Ground, dt: number): Motion {
  if (airborne(m)) return fly(m, dt);
  const speed = speedOf(m);
  const travel = speed > WALKING_PACE ? Math.atan2(m.vy, m.vx) : m.heading;
  const want = aim(controls, travel, speed, roads);
  const stopping = want !== null && speed > WALKING_PACE && Math.abs(turnTo(travel, want)) > ABOUT_TURN;
  const brake = stopping ? 'front' : controls.brake ? 'rear' : null;
  const off = want === null || stopping ? 0 : turnTo(m.heading, want);
  const bars = brake ? thrown(speed) : steering(speed, tyres(machine, surface));
  const turned = clamp(off, bars * (machine.turn ?? 1) * dt);
  const next: Motion = { ...m, heading: m.heading + turned, brake, throttle: want !== null && !brake };
  return settle(grips(next, off, machine, surface, dt), turned / Math.max(dt, 0.001), speed, dt);
}

/** Splits the speed into forward and sideways. The tyres turn sideways speed back into forward speed while they hold. */
function grips(m: Motion, turn: number, machine: Machine, surface: Surface, dt: number): Motion {
  const [cos, sin] = [Math.cos(m.heading), Math.sin(m.heading)];
  const before = m.vx * cos + m.vy * sin;
  const side = m.vy * cos - m.vx * sin;
  const hold = tyres(machine, surface);
  const locked = m.brake === 'rear' && Math.hypot(before, side) > WALKING_PACE;
  const caught = Math.min(Math.abs(side), hold * (locked ? LOCKED : 1) * dt);
  const slip = side - Math.sign(side) * caught;
  const kept = side ? (Math.hypot(before, side) - Math.abs(before)) * (caught / Math.abs(side)) * (locked ? 0.6 : 0.9) : 0;
  const forward = alongRoad(before + Math.sign(before || 1) * kept, m, turn, machine, surface, hold / GRIP, dt);
  return { ...m, vx: forward * cos - slip * sin, vy: forward * sin + slip * cos, slip };
}

/** The rider's body follows what the wheels do. */
function settle(m: Motion, turnRate: number, before: number, dt: number): Motion {
  const quick = Math.min(1, dt * 11);
  const speed = speedOf(m);
  // Out of line, he leans against the slide to keep it up.
  const lean = Math.max(-1, Math.min(1, turnRate * speed / 1100 + m.slip / 260));
  const launch = m.throttle && speed > before && speed < 100 ? 0.4 - speed / 250 : 0;
  const pitch = m.brake && speed > WALKING_PACE ? (m.brake === 'front' ? -1 : -0.45) : launch;
  const sliding = Math.abs(m.slip) > SLIDE ? m.sliding + dt : 0;
  return { ...m, lean: m.lean + (lean - m.lean) * quick, pitch: m.pitch + (pitch - m.pitch) * quick, sliding };
}

/** The picture that matches. `rolled` is how far he has ridden, for the spokes. */
export function poseOf(m: Motion, rolled: number): RidePose {
  if (airborne(m)) return m.climb > 25 ? 'wheelie' : m.climb < -45 ? 'dive' : 'level';
  if (speedOf(m) < 6) return 'foot-down';
  if (m.pitch > 0.5) return 'wheelie';
  if (m.pitch < -0.6) return 'dive';
  const side = m.lean < 0 ? 'left' : 'right';
  if (Math.abs(m.lean) > 0.55) return `hard-${side}`;
  if (Math.abs(m.lean) > 0.2) return side;
  return Math.floor(rolled / 6) % 2 ? 'spin' : 'level';
}

export type Bump = 'pothole' | 'kerb' | 'breaker';

/** From which speed each one is felt, how high it throws him, and the share of speed it leaves. */
const BUMPS: Record<Bump, { from: number; hop: number; keeps: number; force: number }> = {
  pothole: { from: 50, hop: 0.24, keeps: 0.62, force: 1.15 },
  kerb: { from: 90, hop: 0.16, keeps: 0.88, force: 0.6 },
  breaker: { from: 65, hop: 0.37, keeps: 0.94, force: 0.9 },
};

/** Hits a hole, a kerb or a speed breaker. `jolt` is 0 to 1, and 0 when he took it slowly enough. */
export function jolted(m: Motion, bump: Bump): { motion: Motion; jolt: number } {
  const { from, hop, keeps, force } = BUMPS[bump];
  const speed = speedOf(m);
  if (speed < from || airborne(m)) return { motion: m, jolt: 0 };
  const motion = { ...m, vx: m.vx * keeps, vy: m.vy * keeps, climb: speed * hop, height: 0.01 };
  return { motion, jolt: Math.min(1, force * (speed - from * 0.5) / (TOP_SPEED - from * 0.5)) };
}

/** Loses the speed that went into something it only brushed. */
export function slid(m: Motion, nx: number, ny: number, closing: number): Motion {
  return { ...m, vx: m.vx + nx * closing, vy: m.vy + ny * closing };
}

/** Less of his way than this straight into something, and he runs along it instead. */
const HEAD_ON = 0.82;

/** What is left when he meets a wall at an angle: the way along it, and a front wheel that has seen it. Null when he meets it head on. */
export function glanced(m: Motion, nx: number, ny: number, closing: number): Motion | null {
  if (closing > speedOf(m) * HEAD_ON) return null;
  const { vx, vy, ...rest } = slid(m, nx, ny, closing);
  return { ...rest, vx: vx * 0.94, vy: vy * 0.94, heading: m.heading + turnTo(m.heading, Math.atan2(vy, vx)) * 0.5, slip: 0, sliding: 0 };
}

const SPRING = 0.3;

/** Bounces off something that pushes back along (nx, ny). `closing` is how fast they met. */
export function bounced(m: Motion, nx: number, ny: number, closing: number): Motion {
  const back = closing * (1 + SPRING);
  return { ...m, vx: (m.vx + nx * back) * 0.92, vy: (m.vy + ny * back) * 0.92, slip: 0, sliding: 0, lean: -m.lean };
}

export const DRIFT_SECONDS = 0.4;

/** XP for holding a slide without hitting anything. */
export function driftPoints(seconds: number): number {
  return seconds < DRIFT_SECONDS ? 0 : Math.min(8, Math.round(2 + seconds * 3));
}

/** Pixels ridden for a point of Riding XP. */
export const PX_PER_XP = 700;

/** How well something long was left beside the road, 0 to 1: straight, and close to the edge without being on it. */
export function parkedNeatly(heading: number, roads: readonly Road[]): number | null {
  const road = roads[0];
  if (roads.length !== 1 || Math.abs(road.across) < ROAD.half * 0.4) return null;
  const crooked = Math.abs(Math.sin(heading - road.along));
  const gap = Math.abs(ROAD.half - FROM_EDGE - Math.abs(road.across));
  return Math.max(0, 1 - crooked * 2.2) * Math.max(0, 1 - gap / 22);
}
