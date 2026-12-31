import type { ModelId } from '../../life/garage/catalogue.ts';
import { tone } from '../people.ts';
import { Model, turntable, type Stance, type Turntable } from '../voxel.ts';

/** Who can be made out through the windows. */
export interface Sitter {
  skin: string;
  hair: string;
  shirt: string;
  /** Would rather sit in the back. */
  behind?: boolean;
}

export interface CarLook {
  paint: string;
  driver?: Sitter;
  /** Up to three more: beside him first, then behind. */
  passengers?: readonly Sitter[];
  scratched?: boolean;
  brokenLamp?: boolean;
  brokenMirror?: boolean;
  /** Fresh from the showroom, with marigolds over the bonnet. */
  garland?: boolean;
}

interface Shape {
  l: number;
  w: number;
  /** Underside, and where the glass begins. */
  floor: number;
  belt: number;
  /** Outline from tail to nose, in blocks. */
  line: readonly (readonly [x: number, z: number])[];
  /** Painted roof, from and to. Everything else above the belt is glass. */
  roof: readonly [from: number, to: number];
  pillars: readonly number[];
  axles: readonly [rear: number, front: number];
  wheel: number;
  /** Where the front seats are. */
  seat: number;
  trim: (m: Model, look: CarLook) => void;
}

const [GLASS, SHINE, CHROME, BLACK] = ['#2f3d48', '#86a8b6', '#c9cfd4', '#2a2c33'];
const [HEAD, TAIL, PLATE] = ['#fff3b0', '#d2453a', '#f1f1ec'];

function heightAt(line: Shape['line'], x: number): number {
  const next = line.findIndex(([at]) => at >= x);
  if (next <= 0) return line[Math.max(0, next)][1];
  const [[x0, z0], [x1, z1]] = [line[next - 1], line[next]];
  return Math.round(z0 + (z1 - z0) * (x - x0) / (x1 - x0));
}

/** How far the glass leans in at a height. */
const inset = (z: number, belt: number): number => 1 + Math.floor((z - belt) / 3);

function shell(m: Model, { l, w, floor, belt, line, roof, pillars }: Shape, paint: string): void {
  m.box(0, 0, floor, l, w, 2, BLACK);
  for (let x = 0; x < l; x++) {
    const top = heightAt(line, x);
    m.box(x, 0, floor + 2, 1, w, Math.min(top, belt) - floor - 2, paint);
    const pillar = pillars.some(at => x === at || x === at + 1);
    // Barely above the belt is a bonnet or a boot, not a window.
    if (top - belt < 3) m.box(x, 1, belt, 1, w - 2, Math.max(0, top - belt), paint);
    else for (let z = belt; z < top; z++) {
      const by = inset(z, belt);
      const roofed = z === top - 1 && x >= roof[0] && x <= roof[1];
      m.box(x, by, z, 1, w - by * 2, 1, roofed ? paint : GLASS);
      if (pillar) m.pair(x, by, z, 1, 1, 1, paint);
    }
  }
  m.round(0, floor, l, belt - floor, 2);
}

/** A light on the glass, so that it reads as glass. */
function shine(m: Model, { belt, pillars }: Shape): void {
  for (const x of pillars.slice(0, -1)) m.pair(x + 5, inset(belt + 2, belt), belt + 2, 3, 1, 1, SHINE).pair(x + 4, inset(belt + 1, belt), belt + 1, 3, 1, 1, SHINE);
}

/** A face at the side window and through the windscreen. */
function sitter(m: Model, { belt, line, w }: Shape, x: number, right: boolean, { skin, hair, shirt }: Sitter): void {
  const rows = heightAt(line, x) - 1 - belt;
  for (let i = 0; i < rows; i++) {
    const z = belt + i;
    const y = right ? w - 1 - inset(z, belt) : inset(z, belt);
    m.box(x, y, z, 4, 1, 1, i === 0 ? shirt : i === rows - 1 ? hair : skin);
  }
  // Through the windscreen: hair, forehead, chin, going down the glass.
  const screen = line[line.findIndex(([at]) => at > x)][0] + 3;
  for (let i = 0; i < 4; i++) m.box(screen + i, right ? w - 9 : 5, heightAt(line, screen + i) - 1, 1, 4, 1, i ? skin : hair);
}

function people(m: Model, shape: Shape, { driver, passengers = [] }: CarLook): void {
  if (driver) sitter(m, shape, shape.seat, true, driver);
  const places: [number, boolean][] = [[shape.seat, false], [shape.seat - 11, true], [shape.seat - 11, false]];
  passengers.slice(0, 3).forEach((one, i) => sitter(m, shape, ...places[one.behind ? 2 : i], one));
}

/** Doors, lamps, plates and mirrors, which every car has somewhere. */
function fittings(m: Model, shape: Shape, look: CarLook): void {
  const { l, w, belt, floor, seat, pillars } = shape;
  const seam = tone(look.paint, 0.7);
  for (const x of pillars.slice(1)) m.pair(x, 0, floor + 2, 1, 1, belt - floor - 2, seam);
  for (const x of pillars.slice(0, -1)) m.pair(x + 3, 0, belt - 2, 3, 1, 1, tone(look.paint, 1.35));
  m.pair(3, 0, belt - 1, l - 8, 1, 1, tone(look.paint, 1.18));
  if (!look.brokenMirror) m.pair(seat + 9, 0, belt, 2, 1, 2, BLACK);
  else m.box(seat + 9, 0, belt, 2, 1, 2, BLACK);
  if (look.brokenLamp) m.box(l - 3, w - 6, floor + 3, 3, 5, 3, '#35242a');
  if (look.scratched) m.box(14, w - 1, belt - 3, 6, 1, 1, '#e8e2d8').box(19, w - 1, belt - 4, 5, 1, 1, '#e8e2d8').box(l - 1, 4, floor + 2, 1, 4, 1, '#8d8f98');
  if (look.garland) marigolds(m, shape);
}

/** Marigolds from mirror to mirror, down over the bonnet. */
function marigolds(m: Model, { l, w, line, belt }: Shape): void {
  for (let y = 1; y < w - 1; y++) {
    const x = l - 5 - Math.round(4 * Math.abs(y - (w - 1) / 2) / (w / 2));
    m.box(x, y, Math.min(belt, heightAt(line, x)), 2, 1, 1, y % 3 ? '#f2a52a' : '#e0552c');
  }
}

/** Lamps in both corners of the nose and of the tail. */
function lamps(m: Model, shape: Shape, z: number, wide: number, high: number, head = HEAD): void {
  m.pair(shape.l - 2, 1, z, 2, wide, high, head).pair(0, 1, z, 2, wide, high, TAIL);
}

function plates(m: Model, { l, w, floor }: Shape, electric = false): void {
  const color = electric ? '#4fae6c' : PLATE;
  const y = (w - 7) >> 1;
  m.box(l - 1, y, floor + 1, 1, 7, 2, color).box(0, y, floor + 3, 1, 7, 2, color);
}

const sparrow18: Shape = {
  l: 46, w: 19, floor: 3, belt: 10, line: [[0, 9], [2, 10], [5, 16], [8, 17], [27, 17], [35, 10], [44, 9], [45, 7]], roof: [6, 27], pillars: [6, 18, 29],
  axles: [9, 36], wheel: 3, seat: 21,
  trim: (m) => {
    // One hubcap has gone to live with somebody else, and the bumper is a different age from the car.
    m.box(45, 2, 5, 1, 15, 2, '#6d6f76').box(0, 3, 4, 1, 13, 2, '#6d6f76').pair(4, 0, 6, 38, 1, 1, '#8a8478').box(12, 0, 7, 5, 1, 2, '#c2b8a2').box(40, 14, 10, 1, 1, 6, BLACK);
    lamps(m, sparrow18, 6, 4, 2);
    plates(m, sparrow18);
  },
};

const sparrow: Shape = {
  l: 46, w: 20, floor: 3, belt: 10, line: [[0, 10], [2, 13], [5, 17], [9, 18], [26, 18], [36, 11], [43, 10], [45, 7]], roof: [5, 26], pillars: [6, 18, 29],
  axles: [9, 36], wheel: 3, seat: 21,
  trim: (m) => {
    m.box(45, 5, 5, 1, 10, 3, BLACK).pair(43, 1, 6, 3, 5, 3, HEAD).pair(0, 1, 8, 2, 3, 4, TAIL).box(4, 7, 17, 2, 6, 1, BLACK);
    plates(m, sparrow);
  },
};

const banker: Shape = {
  l: 52, w: 22, floor: 3, belt: 10, line: [[0, 10], [2, 11], [9, 11], [14, 16], [18, 17], [32, 17], [40, 11], [50, 10], [51, 7]], roof: [16, 32], pillars: [14, 24, 34],
  axles: [10, 41], wheel: 3, seat: 27,
  trim: (m) => {
    m.box(51, 6, 5, 1, 10, 4, BLACK).box(51, 6, 7, 1, 10, 1, CHROME).pair(4, 0, 5, 44, 1, 1, CHROME).box(0, 6, 9, 1, 10, 1, CHROME);
    lamps(m, banker, 7, 5, 2);
    plates(m, banker);
  },
};

/** A hatchback in hiking boots: dark skirts, rails and a face that has practised. */
function tall(shape: Shape, m: Model, rails: string): void {
  const { l, w, belt, axles, roof, line } = shape;
  m.pair(0, 0, shape.floor + 1, l, 1, 2, BLACK).box(0, 0, shape.floor, 2, w, 3, BLACK).box(l - 2, 0, shape.floor, 2, w, 2, BLACK);
  for (const x of axles) m.pair(x - 5, 0, belt - 4, 11, 1, 1, BLACK);
  m.pair(roof[0] + 1, 3, heightAt(line, roof[0] + 4), roof[1] - roof[0] - 2, 1, 1, rails);
}

const tiptoe: Shape = {
  l: 52, w: 23, floor: 5, belt: 13, line: [[0, 12], [1, 14], [3, 19], [6, 21], [31, 21], [38, 14], [49, 13], [51, 9]], roof: [4, 31], pillars: [4, 17, 32],
  axles: [10, 41], wheel: 4, seat: 23,
  trim: (m) => {
    tall(tiptoe, m, CHROME);
    m.box(51, 5, 9, 1, 13, 2, BLACK).pair(49, 1, 10, 3, 5, 1, '#f4fbff').pair(50, 1, 7, 2, 3, 2, HEAD).pair(0, 1, 10, 1, 4, 3, TAIL);
    plates(m, tiptoe);
  },
};

const hum: Shape = {
  l: 51, w: 22, floor: 4, belt: 12, line: [[0, 11], [1, 13], [5, 18], [10, 19], [29, 19], [40, 12], [48, 11], [50, 8]], roof: [6, 29], pillars: [6, 18, 31],
  axles: [9, 41], wheel: 4, seat: 23,
  trim: (m, { paint }) => {
    // No grille, because there is nothing behind it that needs to breathe.
    m.box(50, 2, 9, 1, 18, 1, '#dff7ff').box(0, 2, 10, 1, 18, 1, '#ff4f40').box(8, 3, 18, 20, 16, 1, BLACK).box(9, 4, 18, 18, 14, 1, tone(paint, 0.45)).pair(4, 0, 5, 42, 1, 1, BLACK);
    plates(m, hum, true);
  },
};

const diplomat: Shape = {
  l: 58, w: 23, floor: 3, belt: 10, line: [[0, 9], [2, 11], [8, 12], [16, 16], [20, 17], [34, 17], [45, 11], [56, 9], [57, 7]], roof: [18, 34], pillars: [15, 26, 36],
  axles: [11, 47], wheel: 4, seat: 29,
  trim: (m) => {
    m.box(57, 4, 4, 1, 15, 3, BLACK).pair(54, 1, 8, 4, 6, 1, '#f4fbff').box(0, 2, 9, 1, 19, 1, TAIL).pair(6, 0, 4, 46, 1, 1, '#4a7ab8').pair(15, 1, 11, 22, 1, 1, CHROME);
    plates(m, diplomat);
  },
};

const chairman: Shape = {
  l: 60, w: 24, floor: 6, belt: 15, line: [[0, 14], [1, 21], [3, 24], [6, 25], [37, 25], [42, 17], [57, 16], [59, 12]], roof: [2, 38], pillars: [2, 13, 25, 38],
  axles: [11, 47], wheel: 5, seat: 29,
  trim: (m) => {
    tall(chairman, m, CHROME);
    m.box(59, 5, 9, 1, 14, 6, CHROME).box(59, 7, 9, 1, 1, 6, BLACK).box(59, 11, 9, 1, 2, 6, BLACK).box(59, 16, 9, 1, 1, 6, BLACK).pair(57, 1, 11, 3, 4, 3, HEAD).pair(0, 1, 12, 1, 3, 7, TAIL);
    // The spare wheel rides outside, like a medal.
    m.pair(12, 0, 6, 34, 1, 1, CHROME).box(0, 8, 9, 1, 8, 8, BLACK).box(0, 10, 11, 1, 4, 4, CHROME);
    plates(m, chairman);
  },
};

const envoy: Shape = {
  l: 66, w: 24, floor: 3, belt: 11, line: [[0, 10], [2, 12], [13, 12], [20, 17], [24, 18], [39, 18], [49, 12], [63, 11], [65, 8]], roof: [22, 39], pillars: [20, 30, 41],
  axles: [13, 53], wheel: 4, seat: 34,
  trim: (m) => {
    m.box(65, 8, 5, 1, 8, 6, CHROME).box(65, 9, 6, 1, 6, 4, BLACK).box(64, 11, 11, 1, 2, 2, CHROME).pair(20, 1, 12, 21, 1, 1, CHROME).pair(4, 0, 5, 56, 1, 1, CHROME).pair(62, 1, 8, 4, 5, 2, '#f4fbff').pair(0, 1, 8, 1, 5, 2, TAIL);
    m.pair(13, 0, 4, 1, 1, 1, CHROME).pair(53, 0, 4, 1, 1, 1, CHROME);
    plates(m, envoy);
  },
};

const salon: Shape = {
  l: 64, w: 25, floor: 3, belt: 11, line: [[0, 11], [2, 13], [12, 17], [22, 19], [38, 19], [54, 11], [62, 9], [63, 7]], roof: [14, 24], pillars: [12, 27, 41],
  axles: [11, 52], wheel: 5, seat: 32,
  trim: (m) => {
    // One line from nose to tail, and a roof made of evening.
    m.box(63, 2, 7, 1, 21, 1, '#dff7ff').box(0, 2, 10, 1, 21, 1, '#ff4f40').pair(6, 0, 5, 52, 1, 1, '#8fe6ff').box(25, 5, 18, 13, 15, 1, '#3b5566').box(27, 7, 18, 3, 11, 1, SHINE);
    plates(m, salon, true);
  },
};

const comet: Shape = {
  l: 60, w: 25, floor: 2, belt: 8, line: [[0, 9], [3, 10], [16, 11], [22, 13], [31, 13], [42, 8], [55, 6], [59, 4]], roof: [22, 31], pillars: [20, 33],
  axles: [11, 47], wheel: 4, seat: 27,
  trim: (m, { paint }) => {
    m.box(0, 0, 12, 5, 25, 1, paint).pair(2, 2, 10, 2, 1, 2, BLACK).pair(16, 0, 4, 7, 1, 3, BLACK).box(6, 6, 10, 10, 13, 1, BLACK);
    for (let x = 7; x < 16; x += 3) m.box(x, 6, 11, 1, 13, 1, tone(paint, 0.7));
    m.box(59, 3, 2, 1, 19, 1, BLACK).pair(50, 2, 7, 5, 3, 1, '#f4fbff').pair(0, 2, 7, 1, 6, 1, '#ff4f40').pair(0, 8, 4, 1, 3, 2, CHROME).box(32, 11, 13, 2, 3, 1, tone(paint, 0.7));
    plates(m, comet);
  },
};

const SHAPES: Partial<Record<ModelId, Shape>> = { sparrow18, sparrow, banker, tiptoe, hum, diplomat, chairman, envoy, salon, comet };

function car(shape: Shape, look: CarLook): Model {
  const m = new Model(shape.l, shape.w, heightAt(shape.line, shape.roof[0] + 4) + 3);
  shell(m, shape, look.paint);
  shine(m, shape);
  people(m, shape, look);
  shape.trim(m, look);
  fittings(m, shape, look);
  for (const x of shape.axles) {
    m.pair(x - shape.wheel - 1, 0, 0, shape.wheel * 2 + 3, 1, shape.wheel + 3, null).wheel(x, shape.wheel, 3);
  }
  return m;
}

/** Rows of a car’s sheet: weight thrown to one side, then on to the nose and on to the tail. */
export const CAR_POSES = ['level', 'left', 'right', 'dive', 'squat'] as const;
export type CarPose = typeof CAR_POSES[number];
export const CAR_HEADINGS = 32;

const STANCES: Record<CarPose, Stance> = {
  level: {}, left: { lean: 0.07 }, right: { lean: -0.07 }, dive: { pitch: -0.025, pivot: 0 }, squat: { pitch: 0.025, pivot: 0 },
};

export function carSheet(id: ModelId, look: CarLook, poses: readonly CarPose[] = CAR_POSES): Turntable {
  const model = car(SHAPES[id]!, look);
  return turntable(poses.map(pose => ({ model, stance: STANCES[pose] })), CAR_HEADINGS);
}
