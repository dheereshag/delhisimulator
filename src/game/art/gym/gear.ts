import type { HouseId } from '../../life/gym.ts';
import { tones, type Clay, type Print, type Tones } from './clay.ts';
import { add, scale, unit, vec, type Vec } from './vec.ts';

/** What the same machine looks like in three different lives. */
export interface Finish {
  steel: Tones;
  frame: Tones;
  pad: Tones;
  accent: Tones;
  /** Plates by size, largest first. Popular has never bought two alike. */
  plates: readonly Tones[];
  ring: Tones;
  floor: Tones;
}

const finish = (steel: string, frame: string, pad: string, accent: string, plates: string[], ring: string, floor: string): Finish =>
  ({ steel: tones(steel), frame: tones(frame), pad: tones(pad), accent: tones(accent), plates: plates.map(tones), ring: tones(ring), floor: tones(floor) });

export const FINISH: Record<HouseId, Finish> = {
  popular: finish('#a39a90', '#7a4a34', '#7c2f35', '#3f7f78', ['#6b4a3a', '#4c5560', '#7d5c34', '#5a3f45'], '#8c6a50', '#4b4540'),
  fittown: finish('#c4c8cf', '#e8e2dc', '#e2701f', '#d93a7c', ['#e2701f', '#2f3038', '#d93a7c', '#2f3038'], '#f2ece4', '#34343c'),
  twentyfour: finish('#d3e0e8', '#526373', '#56697a', '#7fd0ea', ['#343f4a', '#3b4651', '#343f4a', '#3b4651'], '#c4e2ee', '#2c3843'),
};

const X = vec(1, 0, 0);
const Y = vec(0, 1, 0);

/** A square tube between two places. */
export const tube = (clay: Clay, from: Vec, to: Vec, half: number, color: Tones): Clay => clay.limb([from, to], [half, half], color);

export interface PlateSize { kg: number; radius: number; thick: number }
const SIZES: readonly PlateSize[] = [{ kg: 20, radius: 25, thick: 5 }, { kg: 10, radius: 20, thick: 4 }, { kg: 5, radius: 15, thick: 3.4 }, { kg: 2.5, radius: 11, thick: 3 }];

/** What hangs on each end of a bar that itself weighs twenty. */
export function platesFor(load: number): PlateSize[] {
  const found: PlateSize[] = [];
  let left = Math.max(0, load - 20) / 2;
  for (const size of SIZES) for (; left >= size.kg; left -= size.kg) found.push(size);
  return found;
}

function face({ ring }: Finish, color: Tones, turn: number): Print {
  return (u, v) => {
    if (u < 0.16) return ring;
    if (u > 0.9) return color;
    // Three holes to carry it by, so that a turning plate can be seen to turn.
    const spoke = Math.cos((v + turn) * 3);
    if (u > 0.45 && u < 0.66 && spoke > 0.55) return tones('#17131a');
    return u > 0.8 ? ring : color;
  };
}

export interface Bar {
  at: Vec;
  /** Half its length, in pixels. */
  half?: number;
  load: number;
  /** -1 to 1: positive drops the right end. */
  tilt?: number;
  /** Pixels its ends hang below the middle, or the middle above the ends. */
  sag?: number;
  turn?: number;
}

/** Where a point along a bar is, `along` pixels to the right of the middle. */
export const onBar = ({ at, tilt = 0, sag = 0, half = 62 }: Bar, along: number): Vec => add(at, vec(along, along * tilt * 0.3 + sag * (along / half) ** 2));

export function barbell(clay: Clay, finish: Finish, bar: Bar): void {
  const { half = 62, load, turn = 0 } = bar;
  const points = Array.from({ length: 9 }, (_, i) => onBar(bar, (i / 4 - 1) * half));
  clay.limb(points, points.map((_, i) => i === 0 || i === 8 ? 2.4 : 1.6), finish.steel);
  for (const side of [-1, 1]) {
    let out = half - 12;
    const axis = unit(add(onBar(bar, side * half), onBar(bar, side * (half - 12)), -1));
    for (const [i, { radius, thick }] of platesFor(load).entries()) {
      out += thick / 2;
      const color = finish.plates[(i + (side > 0 ? 1 : 0)) % finish.plates.length];
      clay.disc(onBar(bar, side * out), axis, radius, thick - 0.6, color, face(finish, color, turn));
      out += thick / 2;
    }
    clay.disc(onBar(bar, side * (out + 1.4)), axis, 3.6, 2.4, finish.accent);
  }
}

/** A cushion on legs. `long` runs away from us. */
export function benchSeat(clay: Clay, { pad, frame }: Finish, at: Vec, width: number, long: number): void {
  clay.crate(add(at, vec(0, 3)), width, 6, long, pad);
  for (const end of [-1, 1]) {
    const z = at.z + end * (long / 2 - 6);
    tube(clay, vec(at.x, at.y + 6, z), vec(at.x, -2, z), 2.4, frame);
    tube(clay, vec(at.x - width * 0.6, -1.6, z), vec(at.x + width * 0.6, -1.6, z), 2, frame);
  }
}

/** Two posts with hooks, and pins where a bar can be dropped without a story. */
export function rack(clay: Clay, { frame, steel, accent }: Finish, x: number, z: number, tall: number, hook: number, pins?: number): void {
  for (const side of [-1, 1]) {
    const post = vec(side * x, 0, z);
    clay.crate(add(post, vec(0, -tall / 2)), 5, tall, 5, frame);
    clay.crate(add(post, vec(0, -1.5)), 7, 3, 30, frame);
    clay.crate(add(post, vec(0, hook + 2, 4)), 5, 3, 7, accent);
    for (let y = -tall + 6; y < -8; y += 7) clay.mark(add(post, vec(0, y, 3)), 0xff17131a);
    if (pins !== undefined) tube(clay, add(post, vec(0, pins)), add(post, vec(0, pins, 38)), 1.6, steel);
  }
  if (tall > 100) clay.crate(vec(0, -tall + 2, z), x * 2, 4, 4, frame);
}

/** The stack of a cable machine: `lifted` plates are up by `rise` pixels. */
export function stack(clay: Clay, { frame, steel, accent, plates }: Finish, at: Vec, count: number, lifted: number, rise: number): void {
  for (let i = 0; i < count; i++) {
    const up = i < lifted ? rise : 0;
    clay.crate(add(at, vec(0, -(count - i) * 5 + 2 - up)), 22, 4, 14, i === lifted - 1 ? accent : plates[1]);
  }
  for (const side of [-1, 1]) tube(clay, add(at, vec(side * 8, 0, 8)), add(at, vec(side * 8, -128, 8)), 0.9, steel);
  clay.crate(add(at, vec(0, -130)), 30, 5, 18, frame);
}

/** A flat piece of rubber that says where the exercise is. */
export const mat = (clay: Clay, { floor }: Finish, at: Vec, w: number, d: number): Clay => clay.crate(add(at, vec(0, 0.6)), w, 1.6, d, floor);

export const wheel = (clay: Clay, at: Vec, radius: number, thick: number, rim: Tones, hub: Tones, turn: number, spokes = 5): Clay =>
  clay.disc(at, X, radius, thick, rim, (u, v) => u > 0.82 ? rim : u < 0.22 ? hub : Math.cos((v + turn) * spokes) > 0.86 ? hub : null);

/** A rope or a cable through some places. */
export const line = (clay: Clay, points: readonly Vec[], half: number, color: Tones): Clay => clay.limb(points, points.map(() => half), color);

export const upright = (at: Vec, tall: number): Vec => add(at, scale(Y, -tall));
