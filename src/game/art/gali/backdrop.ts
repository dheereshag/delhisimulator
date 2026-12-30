import type { Pix } from '../pix.ts';
import { paintGround } from './ground.ts';
import { drawHouse, heightOf, slot, type House } from './houses.ts';
import { damp, INK, rawBrick } from './masonry.ts';
import { FRONT_WALL, INNER_WALL, MIDDLE_WALL } from './plan.ts';
import { roofscape } from './roofs.ts';
import { FRONT_HOUSES, INNER_HOUSES, MIDDLE_HOUSES } from './shopfronts.ts';
import type { Sheets } from './openings.ts';

type Job = (s: Sheets) => void;
type Region = readonly [left: number, top: number, right: number, bottom: number, seed: number];

/** Everybody who lives near the lane but not on it. */
const BEYOND: readonly Region[] = [
  [0, 0, 456, 62, 2], [0, 62, 22, 178, 13], [456, 0, 1000, 232, 5], [742, 232, 1000, 412, 9],
  [0, 180, 430, 400, 3], [0, 400, 430, 620, 11], [430, 380, 540, 620, 7], [540, 404, 624, 620, 8], [624, 380, 712, 620, 15],
];
/** These hide the main road, so they are drawn again in front of whatever drives past. */
export const FRONTAGE: readonly Region[] = [[712, 572, 906, 620, 17], [948, 572, 1000, 620, 19]];

function shade(p: Pix, [left, top, right, bottom]: Region, alpha: number): void {
  p.rect(left, top, right - left, bottom - top, '#241d33', alpha);
}

const beyond = (region: Region, alpha = 0.34): Job => (s) => {
  roofscape(s, ...region);
  shade(s.day, region, alpha);
};

const house = (base: number, each: House): Job => (s) => {
  const top = base - heightOf(each);
  for (const p of [s.day, s.lit]) p.offset(each.x, top);
  drawHouse(s, each);
  for (const p of [s.day, s.lit]) p.offset(0, 0);
  slot(s.day, each.x + each.w, top + 30, base);
};

/** Tin on bamboo, and the warmest room in the lane from November to February. */
const cowshed: Job = ({ day: p }) => {
  rawBrick(p, 22, 60, 68, 84);
  p.rect(22, 60, 68, 40, INK, 0.25);
  p.rect(22, 60, 68, 3, '#a89e90');
  p.rect(28, 104, 56, 40, '#2a211f');
  for (let i = 0; i < 9; i++) p.rect(20 + i * 8, 92 + Math.floor(i / 3), 8, 15, i % 2 ? '#8a8f90' : '#a3a8a8');
  for (let i = 0; i < 72; i += 4) p.rect(20 + i, 92 + Math.floor(i / 24), 1, 15, '#5f6466');
  for (const [x, y] of [[30, 95], [58, 98], [74, 96]] as const) p.rect(x, y, 7, 4, '#8a4a34', 0.7);
  p.rect(20, 107, 72, 2, INK, 0.45);
  for (const x of [27, 55, 84]) p.rect(x, 108, 2, 36, '#8a6a42');
  p.box(32, 133, 22, 9, '#8f8477', '#b8ad9c', '#5e564e');
  for (let i = 0; i < 20; i++) p.line(33 + i, 134, 32 + i + (i % 3), 129 + (i % 4), i % 2 ? '#c9ab62' : '#8fa04a');
  p.rect(60, 122, 22, 22, '#b89a52');
  for (let i = 0; i < 40; i++) p.dot(60 + (i * 7) % 22, 122 + (i * 5) % 22, i % 2 ? '#dcc27a' : '#8a7038');
  damp(p, 22, 144, 68, 8, 3);
};

/** Where the front lane stops being a lane and becomes somebody's back wall. */
const lastWall: Job = ({ day: p }) => {
  rawBrick(p, 964, 440, 36, 132);
  p.rect(964, 440, 36, 132, INK, 0.3);
  p.rect(964, 440, 36, 3, '#a89e90');
  p.rect(964, 440, 2, 132, INK, 0.45);
};

/** Kerbs of the south side: the backs of low walls, seen from above. */
const copings: Job = ({ day: p }) => {
  for (const [x, y, w] of [[90, 178, 340], [430, 380, 110], [540, 404, 84], [624, 380, 88], [742, 572, 164], [948, 572, 16]] as const) {
    p.rect(x, y, w, 2, '#c4baa6');
    p.rect(x, y + 2, w, 2, '#8a8073');
    p.rect(x, y + 4, w, 2, INK, 0.35);
  }
  for (const [x, y, h] of [[428, 180, 200], [540, 382, 22], [622, 382, 22], [710, 382, 190], [742, 382, 4]] as const) {
    p.rect(x, y, 2, h, '#a89e90');
    p.rect(x + 1, y, 1, h, '#6d665c');
  }
};

/** The whole lane, in pieces small enough to paint one per frame. */
export const LANE_JOBS: readonly Job[] = [
  ...BEYOND.map(region => beyond(region)), ...FRONTAGE.map(region => beyond(region, 0.2)), lastWall, cowshed,
  ...INNER_HOUSES.map(each => house(INNER_WALL, each)), ...MIDDLE_HOUSES.map(each => house(MIDDLE_WALL, each)), ...FRONT_HOUSES.map(each => house(FRONT_WALL, each)),
  ({ day }) => paintGround(day), copings,
];
