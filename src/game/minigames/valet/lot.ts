import type { ModelId } from '../../life/garage/catalogue.ts';
import type { Rect } from '../../map.ts';
import { SIZE, type Car, type Nose } from './rules.ts';

/** Behind the Palmyra, measured on the ground. */
export const LOT = { w: 514, h: 600 } as const;
export const BAY = { left: 160, w: 38, h: 74, aRow: 7 } as const;
const ROWS = [120, 406] as const;
const BAYS = BAY.aRow * ROWS.length;
export const EDGE = { left: 74, right: 440, top: 116, bottom: 484 } as const;
/** Where the guests get out without looking back. */
export const START: Car = { x: 116, y: 300, heading: 0, speed: 0, wheel: 0 };
/** Where a dog takes the air. */
export const STROLL = { y: 238, from: 214, to: 408, pace: 20 } as const;

export const WALLS: readonly Rect[] = [
  [0, 0, LOT.w, EDGE.top], [0, EDGE.bottom, LOT.w, LOT.h - EDGE.bottom], [0, 0, EDGE.left, LOT.h], [EDGE.right, 0, LOT.w - EDGE.right, LOT.h],
];

export const bayAt = (index: number): Rect => [BAY.left + index % BAY.aRow * BAY.w, ROWS[Math.floor(index / BAY.aRow)], BAY.w, BAY.h];
const upper = (index: number): boolean => index < BAY.aRow;
/** Which way the bonnet points: nose in is away from the aisle. */
export const headingFor = (index: number, nose: Nose): number => (upper(index) === (nose === 'in') ? -1 : 1) * Math.PI / 2;

export interface Parked { index: number; x: number; y: number; heading: number; model: ModelId; paint: number }
export interface Errand { index: number; nose: Nose; model: ModelId; paint: number; dog: boolean }
export interface Shift { parked: readonly Parked[]; errands: readonly Errand[] }

const FLEET: readonly ModelId[] = ['envoy', 'salon', 'comet'];
/** How many of the bays that nobody needs are taken anyway. */
const FULL = 0.5;
/** Somebody always stands a little on the line. */
const OFF = 4;

const pick = <T>(from: readonly T[], roll: () => number): T => from[Math.floor(roll() * from.length)];

function neighbour(index: number, roll: () => number): Parked {
  const [x, y] = bayAt(index);
  return { index, x: x + BAY.w / 2 + (roll() - 0.5) * OFF, y: y + BAY.h / 2, heading: headingFor(index, roll() < 0.7 ? 'in' : 'out'), model: pick(FLEET, roll), paint: Math.floor(roll() * 3) };
}

/** Two cars, one for each side. In the second shift of a day one of them has to be backed in. */
export function planShift(turn: number, roll: () => number): Shift {
  const inner = (): number => 1 + Math.floor(roll() * (BAY.aRow - 2));
  const goals = [inner(), BAY.aRow + inner()];
  const beside = goals.flatMap(index => [index - 1, index + 1]);
  const taken = Array.from({ length: BAYS }, (_, i) => i).filter(i => !goals.includes(i) && (beside.includes(i) || roll() < FULL));
  return {
    parked: taken.map(index => neighbour(index, roll)),
    errands: goals.map((index, i) => ({ index, nose: turn > 0 && i > 0 ? 'out' : 'in', model: FLEET[(turn + i) % FLEET.length], paint: Math.floor(roll() * 3), dog: turn + i === 1 })),
  };
}

/** The ground a parked car stands on. */
export const footprint = ({ x, y }: { x: number; y: number }): Rect => [x - SIZE.w / 2, y - SIZE.l / 2, SIZE.w, SIZE.l];
