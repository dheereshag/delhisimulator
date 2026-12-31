import type { Pix } from '../pix.ts';
import { chance, stain } from './masonry.ts';
import { LANE, PAVEMENT } from './plan.ts';

/** From the wall of the last house to the kerb, and the kerb itself. */
const [PATH, KERB] = [22, 4];
const TAR = PAVEMENT + PATH + KERB;

/** Slabs, most of them level. */
function footpath(p: Pix): void {
  p.rect(0, PAVEMENT, LANE.w, PATH, '#a8a194');
  p.specks(0, PAVEMENT, LANE.w, PATH, ['#b5aea0', '#8f887c'], 900, 6, 0.6);
  for (const row of [0, 11]) {
    p.rect(0, PAVEMENT + row, LANE.w, 1, '#8a8377');
    for (let x = row ? 7 : 0; x < LANE.w; x += 14) p.rect(x, PAVEMENT + row, 1, 11, '#8a8377');
  }
  p.rect(0, PAVEMENT, LANE.w, 5, '#1f1a22', 0.2);
  for (let x = 0; x < LANE.w; x += 12) p.rect(x, PAVEMENT + PATH, 12, KERB, (x / 12) % 2 ? '#d9b45a' : '#33302f');
  p.rect(0, PAVEMENT + PATH + KERB - 1, LANE.w, 1, '#1f1a22', 0.4);
}

/** The near half of the main road, with everything it has been through. */
function tar(p: Pix): void {
  const deep = LANE.h - TAR;
  p.rect(0, TAR, LANE.w, deep, '#4d4a50');
  p.specks(0, TAR, LANE.w, deep, ['#5a575e', '#423f45'], 2600, 3, 0.7);
  for (let i = 0; i < 9; i++) stain(p, Math.round(chance(i, 71) * LANE.w), TAR + 8 + Math.round(chance(i, 72) * (deep - 16)), 22, 6, i % 2 ? '#3d3a40' : '#5f5c63', 0.45, i);
  for (let x = 6; x < LANE.w; x += 38) p.rect(x, TAR + 38, 22, 2, '#e0c07a', 0.8);
}

/** The main road as it is seen from the lane: near, loud, and somebody else's. */
export function paintRoad(p: Pix): void {
  footpath(p);
  tar(p);
}
