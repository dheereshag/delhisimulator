import { Model, turntable, type Turntable } from '../voxel.ts';

/** Facing right, down, left and up. */
export const BIKE_HEADINGS = 4;

const [L, W, H] = [26, 11, 22];

function step(paint: string, light: string, dark: string): Model {
  const m = new Model(L, W, H).wheel(4, 3, 3, null).wheel(21, 3, 3, null);
  m.box(1, 2, 4, 11, 7, 6, paint).box(1, 2, 3, 10, 7, 1, dark).round(1, 3, 11, 7).pair(2, 2, 9, 9, 1, 1, light);
  m.box(1, 3, 10, 12, 5, 2, '#2c2422').box(0, 4, 6, 1, 3, 2, '#d2453a').box(0, 4, 4, 1, 3, 1, '#f1f1ec');
  m.box(12, 3, 3, 5, 5, 1, dark).box(17, 2, 3, 2, 7, 9, paint).box(19, 3, 4, 1, 5, 7, light).box(19, 4, 7, 4, 3, 1, paint);
  m.box(17, 0, 12, 2, 11, 1, '#33302f').box(18, 4, 12, 2, 3, 2, paint).box(20, 4, 12, 1, 3, 2, '#f3dd9a').box(6, 9, 3, 5, 1, 2, '#77797d');
  return m.pair(17, 0, 13, 1, 1, 2, '#343033').pair(17, 0, 15, 1, 2, 2, '#c6f6fa');
}

function motorcycle(tank: string): Model {
  const m = new Model(L, W, H).wheel(4, 4, 1, null).wheel(21, 4, 1, null);
  m.box(6, 4, 4, 11, 3, 4, '#3a3d48').box(8, 2, 3, 4, 7, 2, '#c9cfd4').box(1, 4, 9, 12, 3, 2, '#2c2422').box(12, 3, 9, 7, 5, 4, tank).box(13, 3, 12, 4, 5, 1, '#f1f1ec');
  m.box(19, 4, 8, 2, 3, 5, '#3a3d48').box(18, 0, 13, 1, 11, 1, '#33302f').box(21, 4, 10, 1, 3, 3, '#fff3b0').box(0, 4, 8, 1, 3, 2, '#d2453a');
  return m.pair(18, 0, 14, 1, 1, 2, '#343033').pair(18, 0, 16, 1, 2, 2, '#c6f6fa');
}

/** Under an old bed sheet, because it is new. */
function covered(cloth: string, stripe: string): Model {
  const m = new Model(L, W, H).wheel(4, 3, 3, null).wheel(21, 3, 3, null);
  m.box(1, 1, 3, 22, 9, 8, cloth).box(1, 2, 11, 12, 7, 1, cloth).box(15, 1, 11, 6, 9, 4, cloth).box(17, 0, 13, 3, 11, 3, cloth);
  for (let x = 3; x < 22; x += 5) m.pair(x, 1, 3, 1, 1, 8, stripe).box(x, 1, x > 14 ? 14 : 11, 1, 9, 1, stripe);
  return m.round(1, 3, 22, 9);
}

/** What was up is now across, and so is the mirror. */
function lying(up: Model): Model {
  const down = new Model(up.l, up.h, up.w);
  for (let x = 0; x < up.l; x++) for (let y = 0; y < up.w; y++) for (let z = 0; z < up.h; z++) {
    const color = up.at(x, y, z);
    if (color) down.box(x, z, up.w - 1 - y, 1, 1, 1, up.shade(color, 1));
  }
  return down;
}

/** Standing, and lying down thinking about it. */
const parked = (model: Model): Turntable => turntable([{ model, stance: { lean: -0.1 } }, { model: lying(model) }], BIKE_HEADINGS);

export const bikes = {
  'bike-pink': parked(step('#d85a92', '#ffc2da', '#7a2f52')),
  'bike-maroon': parked(step('#8a3038', '#d08a84', '#4c1a22')),
  'bike-silver': parked(step('#9aa2a8', '#e4e8ea', '#565d64')),
  'bike-blue': parked(step('#3a62a0', '#9cc0e6', '#223a62')),
  'bike-cream': parked(step('#d8c79a', '#fff4d4', '#8a7850')),
  'bike-black': parked(motorcycle('#a5382f')),
  'bike-green': parked(motorcycle('#3f7a4a')),
  'bike-covered': parked(covered('#c9b8d8', '#8a6aa8')),
  'bike-sheet': parked(covered('#d8a88a', '#a84a3a')),
} satisfies Record<string, Turntable>;
export type BikeId = keyof typeof bikes;

/** Firoz's living, with nobody in it and a wire from somebody's kitchen. */
function rickshaw(): Model {
  const m = new Model(35, 15, 24);
  m.box(1, 0, 4, 27, 15, 3, '#2f8f7a').box(28, 3, 4, 4, 9, 8, '#2f8f7a').box(30, 4, 12, 1, 7, 2, '#33302f').box(32, 6, 9, 1, 3, 2, '#fff6b9').pair(1, 0, 6, 27, 1, 1, '#fff1cf');
  m.box(2, 1, 7, 5, 13, 4, '#7a3550').box(1, 1, 11, 2, 13, 5, '#7a3550').box(12, 1, 7, 4, 13, 4, '#7a3550').box(20, 2, 7, 4, 11, 4, '#2c2422');
  for (const x of [1, 17, 27]) m.pair(x, 0, 7, 1, 1, 14, '#c9cfd4');
  m.box(0, 0, 21, 30, 15, 1, '#c43c33').box(1, 1, 22, 28, 13, 1, '#c43c33').round(0, 21, 30, 1);
  for (let x = 0; x < 30; x += 3) m.pair(x, 0, 20, 2, 1, 1, x % 2 ? '#f2bd37' : '#e8e2d0');
  return m.pair(0, 1, 5, 1, 2, 1, '#d2453a').wheel(7, 3, 2).wheel(29, 3, 1, null);
}

export const parkedRickshaw: Turntable = turntable([{ model: rickshaw() }], BIKE_HEADINGS);
