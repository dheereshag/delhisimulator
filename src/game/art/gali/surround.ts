import { HOME_VIEW, type Rect } from '../../map.ts';
import type { Pix } from '../pix.ts';
import { chance, INK } from './masonry.ts';

/** The part of the building that is his landlady's idea of a flat. */
const HOLE: Rect = [16, 48, 262, 264];
/** The floors he can stand on, the two doorways and the gate. The city behind the rest must not show through. */
const HIS: readonly Rect[] = [[32, 64, 146, 96], [93, 160, 22, 16], [32, 176, 224, 80], [198, 96, 70, 104], [220, 200, 24, 8], [120, 270, 32, 34]];

const [WALL, EDGE, CUT] = ['#1d1719', '#5e4c42', '#3a2e2c'];
const [FLOOR, THING, CLOTH] = ['#2d2526', '#40332f', '#4b3a38'];

/** The rest of the building, asleep in the dark: a floor, a bed or two, and whoever is on the other side of the wall. */
const ROOMS: ReadonlyArray<readonly [x: number, y: number, w: number, h: number]> = [
  [-156, -56, 84, 62], [-64, -56, 72, 84], [-156, 14, 84, 70], [-64, 36, 72, 60], [-156, 92, 60, 88], [-88, 104, 96, 76], [-156, 188, 92, 72], [-56, 188, 64, 72], [-156, 268, 70, 88], [-78, 268, 86, 88],
  [16, -56, 92, 92], [116, -56, 70, 92], [194, -56, 78, 92], [280, -56, 64, 80], [352, -56, 76, 80], [280, 32, 84, 66], [372, 32, 56, 66], [280, 106, 60, 84], [348, 106, 80, 84],
  [280, 198, 92, 62], [380, 198, 48, 62], [280, 268, 66, 88], [354, 268, 74, 88], [16, 322, 88, 40], [168, 322, 104, 40],
  [-220, -56, 56, 90], [-220, 42, 56, 80], [-220, 130, 56, 74], [-220, 212, 56, 90], [436, -56, 56, 84], [436, 36, 56, 70], [436, 114, 56, 88], [436, 210, 56, 90],
];

function sleeper(p: Pix, x: number, y: number, seed: number): void {
  p.rect(x, y, 16, 26, THING);
  p.rect(x + 1, y + 7, 14, 18, seed % 2 ? CLOTH : '#363a44');
  p.oval(x + 8, y + 4, 2, 2, '#5a463c');
  if (seed % 3 === 0) p.oval(x + 12, y + 6, 2, 2, '#5a463c');
}

function room(p: Pix, [x, y, w, h]: readonly [number, number, number, number], seed: number): void {
  p.rect(x, y, w, h, FLOOR);
  p.rect(x, y, w, 16, '#352b2a');
  p.rect(x, y + 16, w, 1, INK, 0.6);
  p.specks(x, y + 17, w, h - 17, ['#352c2c', '#262021'], Math.round(w * h * 0.03), seed, 0.7);
  if (h > 50) sleeper(p, x + 6, y + 22, seed);
  if (h > 50 && w > 60) sleeper(p, x + 27, y + 24, seed + 1);
  p.box(x + w - 20, y + 9, 14, 13, THING, CLOTH, INK);
  p.rect(x + Math.round(w * 0.45), y + 4, 9, 8, '#463836');
  if (chance(seed, 3) > 0.7) p.rect(x + w - 24, y + h - 14, 16, 8, CLOTH);
}

/** Everything around his room and passage. It is dark because it is none of his business. */
export function paintSurround(p: Pix): void {
  const [left, top, w, h] = HOME_VIEW;
  p.offset(-left, -top);
  p.rect(left, top, w, h, WALL);
  for (const [i, each] of ROOMS.entries()) room(p, each, i + 3);
  const [x, y, wide, tall] = HOLE;
  p.rect(x - 3, y - 3, wide + 6, tall + 6, EDGE);
  p.rect(x - 2, y - 2, wide + 4, tall + 4, WALL);
  for (const [l, t, w, h] of HIS) p.rect(l - 3, t - 3, w + 6, h + 6, CUT);
  for (const [l, t, w, h] of HIS) p.clear(l, t, w, h);
  // The step down to the gate
  p.rect(127, 256, 18, 14, '#6f665c');
  p.rect(127, 256, 18, 1, INK, 0.4);
  for (const step of [260, 265]) p.rect(127, step, 18, 1, '#8d8375');
  p.offset(0, 0);
}
