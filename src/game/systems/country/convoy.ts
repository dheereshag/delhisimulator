import { DIGGINGS, HIGHWAY, LAND, LANE_DOWN, OLD_ROAD, TOLL, TURNING, VILLAGE_ROAD } from '../../art/country/plan.ts';
import { KINDS, type KindId } from '../../drivers.ts';
import type { Point } from '../world.ts';

/** A lane as a line to drive along. */
export class Way {
  readonly length: number;
  readonly id: 'east' | 'west' | 'in' | 'out';
  private readonly points: readonly Point[];
  private readonly ends: number[] = [0];

  constructor(id: Way['id'], points: readonly Point[]) {
    [this.id, this.points] = [id, points];
    points.slice(1).forEach((p, i) => this.ends.push(this.ends[i] + Math.hypot(p.x - points[i].x, p.y - points[i].y)));
    this.length = this.ends.at(-1)!;
  }

  private spot(s: number): Point {
    const reached = this.ends.findIndex(end => end >= s);
    const i = reached < 0 ? this.points.length - 1 : Math.max(1, reached);
    const [a, b] = [this.points[i - 1], this.points[i]];
    const t = (s - this.ends[i - 1]) / (this.ends[i] - this.ends[i - 1]);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  /** Corners are rounded by looking a little behind and a little ahead. */
  at(s: number): Point & { heading: number } {
    const [behind, ahead] = [this.spot(Math.max(0, s - 16)), this.spot(Math.min(this.length, s + 16))];
    return { x: (behind.x + ahead.x) / 2, y: (behind.y + ahead.y) / 2, heading: Math.atan2(ahead.y - behind.y, ahead.x - behind.x) };
  }
}

const OFF = 90;
const LANE = 19;
/** Everybody keeps left, in principle. Two ways along the highway, one into the villages and one out again. */
export const WAYS = {
  east: new Way('east', [{ x: -OFF, y: HIGHWAY.east }, { x: LAND.w + OFF, y: HIGHWAY.east }]),
  west: new Way('west', [{ x: LAND.w + OFF, y: HIGHWAY.west }, { x: -OFF, y: HIGHWAY.west }]),
  in: new Way('in', [
    { x: TURNING.x + LANE, y: 170 }, { x: TURNING.x + LANE, y: OLD_ROAD.y + LANE }, { x: LANE_DOWN.x + 11, y: OLD_ROAD.y + LANE }, { x: LANE_DOWN.x + 11, y: VILLAGE_ROAD.y + 11 }, { x: VILLAGE_ROAD.from + 40, y: VILLAGE_ROAD.y + 11 },
  ]),
  out: new Way('out', [
    { x: VILLAGE_ROAD.to - 30, y: VILLAGE_ROAD.y - 11 }, { x: LANE_DOWN.x - 11, y: VILLAGE_ROAD.y - 11 }, { x: LANE_DOWN.x - 11, y: OLD_ROAD.y - LANE }, { x: TURNING.x - LANE, y: OLD_ROAD.y - LANE }, { x: TURNING.x - LANE, y: 180 },
  ]),
} as const;
export type WayId = keyof typeof WAYS;

/** What drives out here: which picture, what it counts as in a collision, and its hurry in pixels a second. */
export interface Rolling { texture: string; kind: KindId; pace: number; tows?: string; share: number; local: number; driver?: string }
export const ROLLING: readonly Rolling[] = [
  { texture: 'vehicle-truck-0', kind: 'truck', pace: 175, share: 5, local: 0 }, { texture: 'vehicle-truck-1', kind: 'truck', pace: 160, share: 5, local: 1, driver: 'Balli' },
  { texture: 'vehicle-car-0', kind: 'car', pace: 290, share: 3, local: 0 }, { texture: 'vehicle-car-1', kind: 'car', pace: 310, share: 2, local: 1 }, { texture: 'vehicle-car-2', kind: 'car', pace: 270, share: 2, local: 0 }, { texture: 'vehicle-car-3', kind: 'car', pace: 330, share: 2, local: 0 },
  { texture: 'vehicle-bus-1', kind: 'bus', pace: 190, share: 3, local: 0 },
  { texture: 'vehicle-motorbike-0', kind: 'motorbike', pace: 240, share: 3, local: 4 }, { texture: 'vehicle-motorbike-1', kind: 'motorbike', pace: 210, share: 2, local: 3 },
  { texture: 'country-tractor', kind: 'car', pace: 78, tows: 'country-cane', share: 3, local: 3, driver: 'A man on a tractor' }, { texture: 'country-tractor', kind: 'car', pace: 84, tows: 'country-trolley', share: 1, local: 2, driver: 'A man on a tractor' },
  { texture: 'country-tanker', kind: 'truck', pace: 165, share: 2, local: 0, driver: 'The milk tanker' },
  { texture: 'vehicle-bicycle-0', kind: 'bicycle', pace: 62, share: 0, local: 5 },
];

export interface Mover {
  id: number;
  what: Rolling;
  way: Way;
  s: number;
  speed: number;
  /** Seconds it still has to stand: at the booth, for a passenger, or because he has just hit it. */
  waits: number;
  /** Where the bus will next see somebody waving. */
  stopAt: number;
  paid: boolean;
  x: number;
  y: number;
  heading: number;
}

/** The trolley hangs this far behind the middle of the tractor. */
export const HITCH = 56;
const tail = ({ what }: Mover): number => what.tows ? HITCH + 31 : KINDS[what.kind].length / 2;
const nose = ({ what }: Mover): number => KINDS[what.kind].length / 2;
const [PULL, BRAKE, GAP] = [90, 420, 16];
/** A bus takes this long to let somebody off with a goat. */
const [BOARDING, TOLL_STOP] = [3.6, 1.3];

/** Pixels until something solid in the lane ahead, or Infinity. */
export type Blocked = (mover: Mover) => number;

function leaderGap(mover: Mover, all: readonly Mover[]): number {
  let gap = Infinity;
  for (const other of all) if (other !== mover && other.way === mover.way && other.s > mover.s) gap = Math.min(gap, other.s - tail(other) - mover.s - nose(mover));
  return gap;
}

const boothAt = ({ way }: Mover): number => way.id === 'east' ? TOLL.x + OFF : way.length - TOLL.x - OFF;
const inDiggings = ({ x, way }: Mover): boolean => (way.id === 'east' || way.id === 'west') && x > DIGGINGS[0] - 20 && x < DIGGINGS[0] + DIGGINGS[2] + 20;

/** How fast this driver would like to go here. */
function wish(mover: Mover): number {
  const { pace } = mover.what;
  if (inDiggings(mover)) return Math.min(pace, 74);
  return mover.way.id === 'in' || mover.way.id === 'out' ? Math.min(pace, 105) : pace;
}

/** Distance to the next place where it has to stand. */
function stopping(mover: Mover): number {
  const highway = mover.way.id === 'east' || mover.way.id === 'west';
  const booth = highway && !mover.paid ? boothAt(mover) - mover.s - nose(mover) : Infinity;
  const stop = mover.what.kind === 'bus' && mover.stopAt > mover.s ? mover.stopAt - mover.s : Infinity;
  return Math.min(booth < -10 ? Infinity : booth, stop);
}

function arrive(mover: Mover): void {
  const atBooth = !mover.paid && Math.abs(boothAt(mover) - mover.s - nose(mover)) < 8 && (mover.way.id === 'east' || mover.way.id === 'west');
  mover.waits = atBooth ? TOLL_STOP : BOARDING;
  if (atBooth) mover.paid = true;
  else mover.stopAt = mover.s + 380 + (mover.id * 97) % 420;
}

export function drive(mover: Mover, all: readonly Mover[], blocked: Blocked, dt: number): void {
  if (mover.waits > 0) {
    mover.waits -= dt;
    mover.speed = 0;
    return;
  }
  const stop = stopping(mover);
  const room = Math.min(leaderGap(mover, all) - GAP, blocked(mover) - GAP, stop);
  const safe = Math.sqrt(BRAKE * Math.max(0, room));
  const target = Math.min(wish(mover), safe);
  mover.speed += Math.max(-BRAKE * dt, Math.min(PULL * dt, target - mover.speed));
  if (mover.speed < 6 && stop < 8) return arrive(mover);
  mover.s += Math.max(0, mover.speed) * dt;
  Object.assign(mover, mover.way.at(mover.s));
}

/** Where the trolley is, one hitch behind. */
export const trailer = ({ way, s }: Mover): Point & { heading: number } => way.at(Math.max(0, s - HITCH));

/** Who turns up next, by how common they are. */
export function pick(way: WayId, roll: number): Rolling {
  const weight = (what: Rolling): number => way === 'east' || way === 'west' ? what.share : what.local;
  let left = roll * ROLLING.reduce((sum, what) => sum + weight(what), 0);
  return ROLLING.find(what => (left -= weight(what)) < 0) ?? ROLLING[0];
}

let made = 0;
export function enter(way: Way, what: Rolling, s: number): Mover {
  made++;
  const paid = way.id === 'east' ? s > TOLL.x : s > way.length - TOLL.x - OFF * 2;
  return { id: made, what, way, s, speed: Math.min(what.pace, 90), waits: 0, stopAt: s + 200 + (made * 131) % 500, paid, ...way.at(s) };
}
