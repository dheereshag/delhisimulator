import type { Rect } from '../../map.ts';

export interface Point { x: number; y: number }
/** Measured on the ground, which the picture shows half as deep as it is. */
export interface Car extends Point {
  /** 0 is to the right, and a quarter turn is towards whoever is watching. */
  heading: number;
  speed: number;
  /** How far the front wheels are turned, in radians. */
  wheel: number;
}
export type Nose = 'in' | 'out';

export const SIZE = { l: 64, w: 24 } as const;
/** Between the axles. The rest of a long car follows where they went. */
const BASE = 42;
const LOCK = 0.68;
const [FORWARD, BACK] = [92, 52];
const [PULL, BRAKE, COAST] = [80, 260, 60];
const TURN = 3.4;
/** How crooked is still straight, and how far over the line is still inside. */
const [CROOKED, OVER] = [0.17, 3];
const QUARTER = Math.PI / 2;

const towards = (from: number, to: number, by: number): number => from + Math.max(-by, Math.min(by, to - from));
const wrapped = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));
const ahead = ({ x, y }: Point, heading: number, far: number): Point => ({ x: x + Math.cos(heading) * far, y: y + Math.sin(heading) * far });

/** One moment with a foot on something and both hands on the wheel. The back axle goes straight, the front one decides. */
export function drive(car: Car, { pedal, turn }: { pedal: number; turn: number }, dt: number): Car {
  const against = pedal * car.speed < 0;
  const speed = towards(car.speed, against ? 0 : pedal * (pedal > 0 ? FORWARD : BACK), (against ? BRAKE : pedal ? PULL : COAST) * dt);
  const wheel = towards(car.wheel, turn * LOCK, TURN * dt);
  const heading = car.heading + speed / BASE * Math.tan(wheel) * dt;
  const axle = ahead(ahead(car, car.heading, -BASE / 2), car.heading, speed * dt);
  return { ...ahead(axle, heading, BASE / 2), heading, speed, wheel };
}

export function corners({ x, y, heading }: Car, by = 0): Point[] {
  return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([along, side]) => ahead(ahead({ x, y }, heading, along * (SIZE.l / 2 + by)), heading + QUARTER, side * (SIZE.w / 2 + by)));
}

/** Whether the shadows of both on a line leave a gap between them. */
function apart(a: readonly Point[], b: readonly Point[], angle: number): boolean {
  const [ca, cb] = [a, b].map(points => points.map(({ x, y }) => x * Math.cos(angle) + y * Math.sin(angle)));
  return Math.max(...ca) <= Math.min(...cb) || Math.max(...cb) <= Math.min(...ca);
}

export function touches(car: Car, [x, y, w, h]: Rect): boolean {
  const box = [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }];
  return ![0, QUARTER, car.heading, car.heading + QUARTER].some(angle => apart(corners(car), box, angle));
}

/** How far a point is from the paint, or 0 under the car. */
export function gapTo(car: Car, { x, y }: Point): number {
  const [dx, dy] = [x - car.x, y - car.y];
  const along = Math.abs(dx * Math.cos(car.heading) + dy * Math.sin(car.heading)) - SIZE.l / 2;
  const side = Math.abs(dy * Math.cos(car.heading) - dx * Math.sin(car.heading)) - SIZE.w / 2;
  return Math.hypot(Math.max(0, along), Math.max(0, side));
}

export const inside = (car: Car, [x, y, w, h]: Rect): boolean => corners(car).every(at => at.x > x - OVER && at.x < x + w + OVER && at.y > y - OVER && at.y < y + h + OVER);

/** Straight, still and between the lines. `turned` is all of that with the wrong end first. */
export function parking(car: Car, bay: Rect, heading: number): 'no' | 'turned' | 'yes' {
  if (Math.abs(car.speed) > 3 || !inside(car, bay)) return 'no';
  const off = Math.abs(wrapped(car.heading - heading));
  return off < CROOKED ? 'yes' : off > Math.PI - CROOKED ? 'turned' : 'no';
}
