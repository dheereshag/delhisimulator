import type { ModelId } from '../../life/garage/catalogue.ts';
import { tone } from '../people.ts';
import { Model } from '../voxel.ts';

/** A two-wheeler that somebody can be put on. Every one is eleven blocks wide, or the arms would not reach. */
export interface Mount {
  l: number;
  /** Where the tyres touch the road, from the tail. */
  rear: number;
  front: number;
  /** How far forward and up the rider sits, compared with the old scooter. */
  seat: readonly [forward: number, up: number];
  /** Knees either side of a tank instead of both feet on a board. */
  astride: boolean;
  build: (m: Model, paint: string, spun: boolean) => Model;
}

export const MOUNT_WIDTH = 11;
const [DARK, SEAT, STEEL, CHROME] = ['#33302f', '#2c2422', '#77797d', '#c9cfd4'];
const [TAIL, PLATE, LAMP] = ['#d2453a', '#f1f1ec', '#fff3b0'];

/** Two marks on the hub that swap places as it rolls. */
function rolling(m: Model, xs: readonly number[], radius: number, width: number, spun: boolean): void {
  const y = (MOUNT_WIDTH - width) / 2;
  for (const x of xs) {
    m.wheel(x, radius, width, null).box(x + (spun ? -1 : 1), y, radius + 1, 1, width, 1, '#6d747b').box(x + (spun ? 1 : -1), y, radius - 1, 1, width, 1, '#6d747b');
  }
}

/** Bars with a mirror on each side. */
function bars(m: Model, x: number, z: number, mirrors = true): void {
  m.box(x, 0, z, 1, 11, 1, DARK).pair(x, 0, z, 1, 2, 1, '#6b5a4c');
  if (mirrors) m.pair(x, 0, z + 1, 1, 1, 2, DARK).pair(x, 0, z + 3, 1, 2, 1, '#c6f6fa');
}

// --- With a board for the feet ---

function button(m: Model, paint: string, spun: boolean): Model {
  const light = tone(paint, 1.3);
  rolling(m, [4, 20], 3, 3, spun);
  m.box(0, 2, 4, 12, 7, 6, paint).round(0, 4, 12, 6, 2).pair(2, 2, 8, 8, 1, 1, light).pair(4, 2, 5, 5, 1, 2, CHROME).box(1, 3, 10, 11, 5, 2, '#6b4a34').box(1, 3, 11, 11, 5, 1, '#8a6a4a');
  m.box(11, 3, 3, 6, 5, 1, tone(paint, 0.7)).box(16, 1, 3, 2, 9, 9, paint).round(16, 3, 2, 9).box(18, 3, 4, 1, 5, 7, light).box(18, 4, 7, 4, 3, 1, paint);
  m.box(17, 3, 12, 2, 5, 3, paint).box(19, 4, 12, 1, 3, 3, LAMP).box(18, 5, 3, 1, 1, 9, CHROME).box(0, 4, 7, 1, 3, 2, TAIL).box(0, 4, 5, 1, 3, 1, PLATE);
  bars(m, 16, 13);
  return m;
}

function duffel(m: Model, paint: string, spun: boolean): Model {
  const dark = tone(paint, 0.7);
  rolling(m, [4, 21], 3, 3, spun);
  // Two boots: one under the seat and one behind it, in case of melons.
  m.box(0, 1, 5, 13, 9, 6, paint).round(0, 5, 13, 6).box(0, 1, 5, 13, 9, 1, dark).box(1, 2, 11, 12, 7, 2, SEAT).box(0, 2, 11, 3, 7, 4, dark).box(0, 2, 15, 3, 7, 1, paint);
  m.box(12, 2, 3, 6, 7, 1, dark).box(17, 0, 3, 3, 11, 10, paint).round(17, 3, 3, 10).box(20, 3, 4, 1, 5, 8, tone(paint, 1.25)).box(20, 4, 7, 4, 3, 1, dark).box(16, 2, 8, 1, 7, 3, '#4b3c37');
  m.box(18, 2, 13, 3, 7, 2, paint).box(21, 3, 13, 1, 5, 1, LAMP).pair(0, 1, 8, 1, 3, 2, TAIL).box(0, 4, 6, 1, 3, 2, PLATE);
  bars(m, 18, 14);
  return m;
}

function hush(m: Model, paint: string, spun: boolean): Model {
  rolling(m, [3, 19], 2, 1, spun);
  m.box(1, 3, 4, 8, 5, 4, paint).round(1, 4, 8, 4).box(4, 5, 8, 2, 1, 3, STEEL).box(2, 3, 11, 6, 5, 1, SEAT).box(7, 3, 3, 10, 5, 1, tone(paint, 0.75)).box(16, 4, 3, 1, 3, 9, paint);
  m.box(17, 5, 4, 1, 1, 8, STEEL).box(18, 2, 8, 3, 7, 3, '#b9a07a').box(18, 3, 10, 3, 5, 1, null).box(18, 4, 8, 3, 3, 1, '#8d6244').box(17, 4, 12, 1, 3, 2, LAMP).box(0, 4, 5, 1, 3, 1, TAIL);
  bars(m, 16, 13, false);
  return m;
}

function lunchbox(m: Model, paint: string, spun: boolean): Model {
  rolling(m, [4, 20], 3, 1, spun);
  m.box(0, 2, 5, 11, 7, 5, paint).box(3, 1, 4, 5, 9, 5, '#2f3a42').pair(3, 1, 7, 5, 1, 1, '#7ff0b4').box(4, 4, 10, 3, 3, 1, STEEL).box(1, 3, 10, 10, 5, 2, SEAT).box(0, 2, 11, 2, 7, 1, STEEL);
  m.box(10, 2, 3, 7, 7, 1, '#3f474d').box(16, 2, 3, 2, 7, 9, paint).box(18, 3, 5, 1, 5, 4, '#e9e5da').box(18, 4, 6, 3, 3, 1, paint).box(16, 3, 12, 3, 5, 3, paint).box(19, 3, 13, 1, 5, 1, '#e8fbff').box(0, 3, 7, 1, 5, 1, TAIL).box(0, 4, 5, 1, 3, 1, PLATE);
  bars(m, 16, 14);
  return m;
}

function kettle(m: Model, paint: string, spun: boolean): Model {
  const dark = '#23272d';
  rolling(m, [4, 21], 3, 3, spun);
  // The tail floats: there is nothing under it, and everybody asks.
  m.box(0, 3, 9, 6, 5, 2, paint).box(4, 2, 5, 9, 7, 5, paint).round(4, 5, 9, 5).box(2, 3, 11, 11, 5, 1, dark).box(5, 2, 5, 7, 7, 2, dark).pair(4, 2, 8, 8, 1, 1, '#8fe6ff');
  m.box(12, 3, 3, 6, 5, 2, dark).box(17, 2, 4, 2, 7, 8, paint).box(18, 3, 9, 2, 5, 4, paint).box(20, 3, 10, 1, 5, 1, '#eafcff').box(19, 4, 6, 4, 3, 1, dark).box(19, 4, 13, 1, 3, 2, '#6a7f8c').box(0, 3, 10, 1, 5, 1, '#ff4436').box(1, 4, 7, 1, 3, 2, PLATE);
  bars(m, 17, 13);
  return m;
}

// --- With an engine, or something shaped like one, between the knees ---

function milkman(m: Model, paint: string, spun: boolean): Model {
  rolling(m, [4, 23], 4, 1, spun);
  m.box(7, 4, 4, 9, 3, 4, '#5a5f66').pair(9, 3, 4, 4, 1, 3, STEEL).box(1, 8, 4, 10, 1, 2, CHROME).box(2, 4, 9, 12, 3, 2, SEAT).box(2, 4, 11, 10, 3, 1, '#4b3c37').box(13, 3, 9, 7, 5, 3, paint).pair(13, 3, 10, 7, 1, 1, TAIL);
  m.box(0, 3, 10, 3, 5, 1, STEEL).box(4, 4, 8, 3, 3, 2, paint).box(21, 4, 6, 1, 3, 6, STEEL).box(21, 4, 9, 4, 3, 1, paint).box(2, 4, 9, 3, 3, 1, paint).box(22, 4, 12, 2, 3, 3, paint).box(24, 4, 12, 1, 3, 3, LAMP).pair(16, 1, 4, 1, 1, 5, STEEL).box(16, 1, 4, 1, 9, 1, STEEL);
  m.box(0, 4, 8, 1, 3, 2, TAIL).box(0, 4, 6, 1, 3, 1, PLATE);
  bars(m, 20, 14);
  return m;
}

function mosquito(m: Model, paint: string, spun: boolean): Model {
  rolling(m, [4, 22], 4, 3, spun);
  m.box(7, 4, 4, 9, 3, 5, '#3a3d48').pair(9, 3, 4, 5, 1, 2, '#565d64').box(5, 8, 4, 5, 2, 2, '#4a4e58').box(0, 4, 13, 5, 3, 1, paint).box(2, 4, 12, 6, 3, 1, SEAT).box(6, 4, 10, 6, 3, 2, SEAT).box(11, 3, 9, 7, 5, 4, paint).box(13, 2, 9, 5, 7, 2, paint).box(12, 5, 13, 4, 1, 1, DARK);
  m.box(20, 4, 5, 1, 3, 7, '#c8a64a').box(19, 4, 9, 6, 3, 1, DARK).box(20, 3, 11, 4, 5, 2, paint).box(24, 4, 11, 1, 3, 1, '#eafcff').box(0, 4, 12, 1, 3, 1, TAIL).box(1, 4, 8, 1, 3, 2, PLATE).box(1, 5, 10, 2, 1, 2, DARK).pair(16, 2, 12, 2, 1, 1, tone(paint, 1.3));
  bars(m, 19, 13);
  return m;
}

function colonel(m: Model, paint: string, spun: boolean): Model {
  const gold = '#e3bf62';
  rolling(m, [5, 24], 4, 3, spun);
  m.box(1, 4, 9, 9, 3, 1, paint).box(0, 4, 6, 1, 3, 4, paint).box(21, 4, 9, 7, 3, 1, paint).box(27, 4, 6, 1, 3, 3, paint);
  m.box(8, 4, 3, 9, 3, 6, CHROME).pair(10, 3, 3, 4, 1, 4, '#9aa2a8').box(11, 4, 6, 4, 3, 3, '#565d64').box(1, 9, 4, 14, 2, 2, CHROME).box(1, 9, 4, 2, 2, 2, '#8d959c');
  m.box(1, 3, 11, 5, 5, 2, '#5a3a28').box(7, 3, 10, 6, 5, 2, '#5a3a28').box(13, 3, 9, 8, 5, 4, paint).round(13, 9, 8, 4).pair(14, 3, 11, 6, 1, 1, gold).pair(14, 2, 9, 5, 1, 3, paint).pair(7, 3, 7, 4, 1, 3, paint);
  m.box(22, 3, 5, 1, 5, 8, STEEL).box(22, 3, 12, 3, 5, 4, paint).box(25, 3, 12, 1, 5, 4, LAMP).box(0, 4, 10, 1, 3, 2, TAIL).box(0, 3, 7, 1, 5, 2, PLATE);
  bars(m, 21, 15);
  return m;
}

function foothill(m: Model, paint: string, spun: boolean): Model {
  rolling(m, [5, 25], 4, 1, spun);
  m.box(8, 4, 5, 10, 3, 5, '#3f434b').pair(10, 3, 4, 5, 1, 3, STEEL).box(2, 4, 11, 14, 3, 2, SEAT).box(14, 3, 10, 7, 5, 5, paint).pair(15, 2, 11, 5, 1, 3, paint).box(0, 3, 12, 4, 5, 1, STEEL);
  // Two tin boxes for the Himalayas. They hold vegetables.
  m.pair(1, 0, 7, 7, 3, 5, '#aeb6ba').pair(1, 0, 11, 7, 3, 1, '#d3dadc').pair(4, 0, 7, 1, 1, 5, '#6d747b');
  m.box(23, 4, 6, 1, 3, 9, STEEL).box(22, 4, 11, 8, 3, 1, paint).box(23, 3, 13, 2, 5, 3, paint).box(25, 4, 13, 1, 3, 3, LAMP).box(24, 3, 16, 1, 5, 4, '#a9c6d0').box(0, 4, 10, 1, 3, 2, TAIL).box(0, 4, 7, 1, 3, 2, PLATE).pair(17, 1, 4, 1, 1, 7, STEEL);
  bars(m, 21, 16);
  return m;
}

function monsoon(m: Model, paint: string, spun: boolean): Model {
  const glow = '#8fe6ff';
  rolling(m, [4, 23], 4, 3, spun);
  m.box(7, 3, 3, 11, 5, 7, '#262a31').pair(8, 3, 5, 9, 1, 1, glow).pair(8, 3, 7, 9, 1, 1, '#3c424c').box(0, 4, 12, 4, 3, 1, paint).box(3, 4, 11, 9, 3, 1, SEAT).box(11, 3, 10, 9, 5, 3, paint).pair(12, 2, 9, 7, 1, 3, paint).pair(13, 2, 9, 3, 1, 1, tone(paint, 0.6));
  m.box(21, 4, 5, 1, 3, 7, '#565d64').box(20, 4, 9, 6, 3, 1, '#262a31').box(21, 3, 11, 3, 5, 3, '#262a31').box(24, 3, 11, 1, 5, 3, glow).box(24, 4, 12, 1, 3, 1, '#262a31').box(0, 4, 11, 1, 3, 1, '#ff4436').box(1, 4, 8, 1, 3, 2, PLATE).box(1, 5, 10, 2, 1, 1, DARK);
  bars(m, 20, 14);
  return m;
}

export const MOUNTS: Partial<Record<ModelId, Mount>> = {
  button: { l: 24, rear: 4, front: 20, seat: [-1, 0], astride: false, build: button },
  duffel: { l: 26, rear: 4, front: 21, seat: [1, 1], astride: false, build: duffel },
  hush: { l: 23, rear: 3, front: 19, seat: [-1, 0], astride: false, build: hush },
  lunchbox: { l: 24, rear: 4, front: 20, seat: [-1, 0], astride: false, build: lunchbox },
  kettle: { l: 25, rear: 4, front: 21, seat: [0, 0], astride: false, build: kettle },
  milkman: { l: 28, rear: 4, front: 23, seat: [2, 0], astride: true, build: milkman },
  mosquito: { l: 27, rear: 4, front: 22, seat: [1, 0], astride: true, build: mosquito },
  colonel: { l: 29, rear: 5, front: 24, seat: [2, 0], astride: true, build: colonel },
  foothill: { l: 30, rear: 5, front: 25, seat: [3, 1], astride: true, build: foothill },
  monsoon: { l: 28, rear: 4, front: 23, seat: [2, 0], astride: true, build: monsoon },
};
