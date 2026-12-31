import { DEPTH } from './art/voxel.ts';
import { KINDS, type Vehicle } from './drivers.ts';

/** The scooter, or Aman on foot, as something a vehicle can touch. */
export interface Rider { x: number; y: number; vx: number; vy: number; heading: number; long: number; wide: number }

export interface Contact {
  /** Pixels between them on the screen. Negative when they overlap. */
  gap: number;
  /** From behind the vehicle to in front of it, measured from its middle. */
  along: number;
  /** Which way the rider is pushed on the screen, one pixel long, and how far to be clear. */
  nx: number;
  ny: number;
  /** How fast they are closing in along that way. */
  closing: number;
  /** Speed of one past the other. */
  passing: number;
}

/** A direction on the screen, laid out on the ground, which the picture squashes towards the top. */
function onGround(heading: number): [x: number, y: number] {
  const [x, y] = [Math.cos(heading), Math.sin(heading) / DEPTH];
  const length = Math.hypot(x, y);
  return [x / length, y / length];
}

/** How close a rider is to a vehicle, as two boxes on the ground. */
export function contactOf(v: Pick<Vehicle, 'x' | 'y' | 'heading' | 'speed' | 'kind'>, rider: Rider): Contact {
  const [fx, fy] = onGround(v.heading);
  const [rx, ry] = onGround(rider.heading);
  const [dx, dy] = [rider.x - v.x, (rider.y - v.y) / DEPTH];
  const [along, across] = [dx * fx + dy * fy, dy * fx - dx * fy];
  const [parallel, crossed] = [Math.abs(rx * fx + ry * fy), Math.abs(ry * fx - rx * fy)];
  const { length, width } = KINDS[v.kind];
  const ends = Math.abs(along) - length / 2 - rider.long * parallel - rider.wide * crossed;
  const sides = Math.abs(across) - width / 2 - rider.long * crossed - rider.wide * parallel;
  const [x, y] = ends > sides ? [fx * Math.sign(along), fy * Math.sign(along)] : [-fy * Math.sign(across), fx * Math.sign(across)];
  const size = Math.hypot(x, y * DEPTH) || 1;
  const [nx, ny] = [x / size, y * DEPTH / size];
  const [vx, vy] = [rider.vx - Math.cos(v.heading) * v.speed, rider.vy - Math.sin(v.heading) * v.speed];
  return { gap: Math.max(ends, sides) * size, along, nx, ny, closing: -(vx * nx + vy * ny), passing: Math.hypot(vx, vy) };
}
