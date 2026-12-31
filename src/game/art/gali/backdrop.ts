import type { Pix } from '../pix.ts';
import { paintGround } from './ground.ts';
import { paintRoad } from './road.ts';
import { drawHouse, heightOf, slot, type House } from './houses.ts';
import { damp, INK, rawBrick } from './masonry.ts';
import { LANE, MOUTH, PAVEMENT, RUN, WALL } from './plan.ts';
import { roofscape } from './roofs.ts';
import { FRONT_HOUSES, INNER_HOUSES, MIDDLE_HOUSES } from './shopfronts.ts';
import type { Sheets } from './openings.ts';

type Job = (s: Sheets) => void;
type Region = readonly [left: number, top: number, right: number, bottom: number, seed: number];

const SOUTH = RUN[1] + RUN[3];
/** Everybody who lives near the lane but not on it. */
const BEYOND: readonly Region[] = [[0, 0, LANE.w, 62, 2], [0, 62, 22, PAVEMENT, 13]];
/** These stand between the lane and the main road, so they are drawn again in front of whatever is behind them. */
export const FRONTAGE: readonly Region[] = [[20, SOUTH, MOUTH[0], PAVEMENT, 17], [MOUTH[0] + MOUTH[2], SOUTH, LANE.w, PAVEMENT, 19]];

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

/** Where the lane stops being a lane and becomes somebody's back wall. */
const lastWall: Job = ({ day: p }) => {
  const [x, y, w, h] = [RUN[0] + RUN[2], WALL, 36, RUN[3]];
  rawBrick(p, x, y, w, h);
  p.rect(x, y, w, h, INK, 0.3);
  p.rect(x, y, w, 3, '#a89e90');
  p.rect(x, y, 2, h, INK, 0.45);
};

/** Along the south side: the backs of low walls, seen from above. */
const copings: Job = ({ day: p }) => {
  const [left, , wide] = MOUTH;
  for (const [x, w] of [[20, left - 20], [left + wide, RUN[0] + RUN[2] - left - wide]] as const) {
    p.rect(x, SOUTH, w, 2, '#c4baa6');
    p.rect(x, SOUTH + 2, w, 2, '#8a8073');
    p.rect(x, SOUTH + 4, w, 2, INK, 0.35);
  }
  for (const x of [left - 2, left + wide]) {
    p.rect(x, SOUTH, 2, PAVEMENT - SOUTH, '#a89e90');
    p.rect(x + 1, SOUTH, 1, PAVEMENT - SOUTH, '#6d665c');
  }
};

/** The whole lane, in pieces small enough to paint one per frame. */
export const LANE_JOBS: readonly Job[] = [
  ...BEYOND.map(region => beyond(region)), ...FRONTAGE.map(region => beyond(region, 0.2)), lastWall, cowshed,
  ...[...INNER_HOUSES, ...MIDDLE_HOUSES, ...FRONT_HOUSES].map(each => house(WALL, each)),
  ({ day }) => paintRoad(day), ({ day }) => paintGround(day), copings,
];
