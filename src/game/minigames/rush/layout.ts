import { COUNTER } from '../../art/stall/counter.ts';
import { SLOTS } from './service.ts';

export interface Spot { x: number; y: number }

/** Where everything stands on a screen of any size. Built around a stage in the middle, so that a wide window stays playable. */
export interface Layout {
  w: number;
  h: number;
  /** The edge of the counter that people lean on. */
  edge: number;
  /** Feet of the four glasses. */
  glasses: readonly Spot[];
  /** Middle of the bottom of each thing at hand. */
  stove: Spot;
  till: Spot;
  slate: Spot;
  gauge: Spot;
  tin: (i: number, count: number) => Spot;
  /** Left edge of the tray, and the distance between two of its glasses. */
  tray: { x: number; y: number; step: number };
}

const STAGE = 450;

export function layoutFor(w: number, h: number): Layout {
  const stage = Math.min(w, STAGE);
  const left = Math.round((w - stage) / 2);
  const edge = h - COUNTER + 2;
  const [from, to] = [left + 112, left + stage - 58];
  const step = Math.min(30, Math.floor((stage - 24) / 12));
  return {
    w, h, edge,
    glasses: Array.from({ length: SLOTS }, (_, i) => ({ x: Math.round(left + stage * (0.27 + i * 0.2)), y: edge + 33 })),
    stove: { x: left + 50, y: h - 18 },
    till: { x: left + stage - 28, y: h - 18 },
    slate: { x: left + 27, y: edge - 10 },
    gauge: { x: left + 9, y: h - 6 },
    tin: (i, count) => ({ x: Math.round(from + (to - from) * (i + 0.5) / count), y: h - 18 }),
    tray: { x: Math.round((w - step * 12) / 2), y: edge + 54, step },
  };
}
