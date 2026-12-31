import type { Rect } from '../../map.ts';
import { PLOT, STRIP, STRIPS } from './plan.ts';

type Spot = Readonly<{ x: number; y: number }>;

/** Every piece of land he can work: the plot with the house on it, and three that are only fields. */
export const ACRE_IDS = ['plot', 'ribbon', 'long', 'corner'] as const;
export type AcreId = typeof ACRE_IDS[number];

export interface Acre {
  /** What he ploughs, fence to fence. */
  rect: Rect;
  /** Left top corner of each strip. All of them are STRIP.w by STRIP.h. */
  strips: readonly Spot[];
  /** Middle of the pump's feet. Everything he buys to water with stands around it. */
  pump: Spot;
  /** The board with the name on it. */
  board: Spot;
}

/** Where the farm's own line begins, and what feeds it and everybody else. */
export const METER: Spot = { x: 488, y: 632 };
export const TRANSFORMER: Spot = { x: 592, y: 622 };

const rows = (x: number, ys: readonly number[]): Spot[] => ys.map(y => ({ x, y }));

export const ACRES: Record<AcreId, Acre> = {
  plot: { rect: PLOT, strips: rows(STRIP.x, STRIPS), pump: { x: 144, y: 768 }, board: { x: 486, y: 780 } },
  /** Three strips end to end between the last houses and the river. */
  ribbon: { rect: [506, 935, 1270, 62], strips: [{ x: 544, y: 946 }, { x: 938, y: 946 }, { x: 1398, y: 946 }], pump: { x: 520, y: 976 }, board: { x: 926, y: 936 } },
  /** North of the plot, on the sandy side. */
  long: { rect: [14, 355, 420, 231], strips: rows(54, [376, 430, 484, 538]), pump: { x: 32, y: 398 }, board: { x: 428, y: 596 } },
  /** Two rows of three, where the lane leaves the old road. */
  corner: { rect: [440, 355, 842, 188], strips: [...rows(486, [376, 433, 490]), ...rows(898, [376, 433, 490])], pump: { x: 459, y: 398 }, board: { x: 1300, y: 556 } },
};

interface Place { acre: AcreId; x: number; y: number }
/** Every strip there is, in the order in which they are written down. */
export const PLACES: readonly Place[] = ACRE_IDS.flatMap(acre => ACRES[acre].strips.map(at => ({ acre, ...at })));
export const stripsOf = (acre: AcreId): number[] => PLACES.flatMap((place, i) => place.acre === acre ? [i] : []);

/** Where the ditch above a strip begins, and the feeder it hangs on. */
const FEEDER = 15;
/** Ditches of a field: one down the side of every row of strips, and one above each strip. */
export function ditchesOf(acre: AcreId): Rect[] {
  const { strips } = ACRES[acre];
  const above = strips.map(({ x, y }): Rect => [x - FEEDER + 1, y - 7, STRIP.w + FEEDER - 1, 4]);
  const columns = [...new Set(strips.map(({ x }) => x))].map((x): Rect => {
    const ys = strips.filter(strip => strip.x === x).map(({ y }) => y);
    const top = acre === 'plot' ? 768 : ys[0] - 7;
    return [x - FEEDER, top, 5, Math.max(...ys) - top - 3];
  });
  return [...columns, ...above];
}
