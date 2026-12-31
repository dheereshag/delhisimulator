import type { SeasonId } from '../../calendar.ts';
import type { Rect } from '../../map.ts';
import { chance, stain } from '../gali/masonry.ts';
import type { Pix } from '../pix.ts';
import { FIELDS, ROW_GAP, standing, type Field } from './crops.ts';
import { apron } from './wells.ts';
import { ACRES, ditchesOf, type AcreId } from './acres.ts';
import { DIGGINGS, EARTH, GARDEN, GATEWAY, HIGHWAY, LAND, LANE_DOWN, NARROW, OLD_ROAD, ONIONS, PLOT, POND, RAILWAY, RIVER, SPOTS, STRIP, TOLL, TURNING, UNDERPASS, VILLAGE_ROAD, WIDE } from './plan.ts';

type Tones = readonly [base: string, light: string, dark: string, tuft: string];
/** The verge, as each season leaves it. */
const GRASS: Record<SeasonId, Tones> = {
  smog: ['#93a061', '#a7b172', '#7c8a50', '#667a42'], winter: ['#84a05c', '#9ab56e', '#6c8a4b', '#56783f'], spring: ['#8fae5c', '#a9c470', '#74964a', '#5c8040'],
  summer: ['#b5a56a', '#c9ba80', '#998a55', '#847a48'], monsoon: ['#6f9f50', '#8abb63', '#56853f', '#437236'],
};
const SOIL: Tones = ['#9c7650', '#b48d64', '#7f5d3e', '#6b4d33'];
const DUST: Tones = ['#c0a274', '#d3b98c', '#a5875b', '#8f7249'];
const TAR: Tones = ['#5b5a61', '#68676e', '#4f4e55', '#45444b'];
const OLD_TAR: Tones = ['#6d6966', '#7d7874', '#5d5957', '#514d4c'];

/** Flat colour with a grain that never lines up. */
function ground(p: Pix, [left, top, w, h]: Rect, [base, light, dark]: Tones, seed: number): void {
  p.rect(left, top, w, h, base);
  for (let y = 0; y < h; y += 2) for (let x = Math.floor(chance(y, seed) * 7); x < w; x += 5 + Math.floor(chance(x, y + top, seed) * 9)) {
    p.rect(left + x, top + y, Math.min(2, w - x), 1, chance(x, y, seed + 1) > 0.5 ? light : dark, 0.6);
  }
}

function tufts(p: Pix, [left, top, w, h]: Rect, [, light, , tuft]: Tones, seed: number): void {
  for (let i = 0; i < w * h / 210; i++) {
    const [x, y] = [left + chance(i, seed, 1) * w, top + chance(i, seed, 2) * h];
    p.rect(x, y - 2, 1, 3, tuft);
    p.rect(x + 2, y - 3, 1, 4, tuft);
    p.rect(x + 1, y - 1, 1, 2, light);
  }
}

/** Land that ends without a ruler, and with its corners walked off. */
function rough(p: Pix, [left, top, w, h]: Rect, tones: Tones, seed: number, corner = 16): void {
  const round = Math.min(corner, w / 2 - 2, h / 2 - 2);
  for (let y = 0; y < h; y++) {
    const deep = Math.max(0, round - Math.min(y, h - 1 - y));
    const inset = round - Math.sqrt(Math.max(0, round ** 2 - deep ** 2));
    const [from, to] = [3, 4].map(salt => inset + chance(y >> 2, seed, salt) * 5);
    ground(p, [Math.round(left + from), top + y, Math.round(w - from - to), 1], tones, seed + y);
  }
  for (let x = round; x < w - round; x += 7) for (const y of [top, top + h - 1]) p.oval(left + x + 3, y, 5, 1 + Math.floor(chance(x, y, seed) * 3), tones[0]);
}

// --- Fields ---

function furrows(p: Pix, [left, top, w, h]: Rect, gap: number): void {
  for (let y = 4; y < h; y += gap) {
    p.rect(left + 2, top + y, w - 4, 2, SOIL[2]);
    p.rect(left + 2, top + y - 2, w - 4, 1, SOIL[1]);
  }
}

function water(p: Pix, [left, top, w, h]: Rect, seed: number): void {
  p.rect(left, top, w, h, '#7fa3a4');
  p.rect(left, top, w, 3, '#5d8287');
  for (let i = 0; i < w * h / 260; i++) p.rect(left + chance(i, seed) * (w - 14), top + 4 + chance(i, seed, 1) * (h - 6), 5 + chance(i, seed, 2) * 9, 1, i % 3 ? '#a9c8c4' : '#d8e8e0', 0.7);
}

/** A field and the low bank that says whose it is. */
function field(p: Pix, each: Field, season: SeasonId): void {
  const [left, top, w, h] = each.rect;
  const crop = standing(each, season);
  rough(p, [left - 6, top - 6, w + 12, h + 12], [GRASS[season][2], GRASS[season][0], GRASS[season][3], GRASS[season][3]], left, 6);
  if (crop === 'flooded') return water(p, each.rect, left);
  ground(p, each.rect, SOIL, left + top);
  furrows(p, each.rect, crop === 'ploughed' ? 7 : ROW_GAP);
}

// --- Roads ---

function tarmac(p: Pix, rect: Rect, tones: Tones, seed: number): void {
  ground(p, rect, tones, seed);
  const [left, top, w, h] = rect;
  for (let i = 0; i < (w * h) / 5200; i++) stain(p, left + 14 + chance(i, seed, 5) * (w - 28), top + 10 + chance(i, seed, 6) * (h - 20), 8 + chance(i, seed) * 14, 4 + chance(i, seed, 3) * 4, tones[2], 0.5, i + seed);
}

function shoulders(p: Pix, left: number, right: number, y: number, half: number): void {
  for (const [at, way] of [[y - half - 5, 1], [y + half, -1]] as const) {
    p.rect(left, at, right - left, 5, DUST[0]);
    for (let x = left; x < right; x += 6) p.oval(x + chance(x, at) * 5, at + (way > 0 ? 0 : 5), 4, 1 + Math.floor(chance(x, at, 2) * 2), DUST[0]);
    for (let x = left; x < right; x += 9) p.rect(x + chance(x, at, 4) * 8, at + 2, 2, 1, x % 2 ? DUST[1] : DUST[2]);
  }
}

function highway(p: Pix): void {
  const { y } = HIGHWAY;
  shoulders(p, 0, LAND.w, y, WIDE);
  tarmac(p, [0, y - WIDE, LAND.w, WIDE * 2], TAR, 3);
  for (const edge of [y - WIDE + 3, y + WIDE - 4]) p.rect(0, edge, LAND.w, 1, '#e8e4d6', 0.85);
  for (let x = 6; x < LAND.w; x += 34) p.rect(x, y - 1, 18, 2, '#f0d97a', 0.9);
  for (const lane of [y - 27, y - 13, y + 13, y + 27]) p.rect(0, lane - 1, LAND.w, 3, '#6b6a71', 0.35);
}

/** Two hundred and seventy metres where the road is being improved. */
function diggings(p: Pix): void {
  const [left, top, w, h] = DIGGINGS;
  rough(p, [left - 4, top, w + 8, h], ['#b08f62', '#c6a678', '#8f7049', '#7d6040'], 8);
  for (const y of [top + 18, top + 32, top + 52, top + 66]) for (let x = 0; x < w; x += 3) p.rect(left + x, y + Math.sin(x / 23 + y) * 3, 3, 2, '#8f7049', 0.7);
  p.specks(left, top, w, h, ['#8d8a86', '#d8ccb0', '#6d6a66'], 900, 5);
}

function turning(p: Pix): void {
  const { x, top, bottom } = TURNING;
  const from = top + WIDE;
  p.rect(x - WIDE - 5, from, WIDE * 2 + 10, bottom - from + WIDE, DUST[0]);
  tarmac(p, [x - WIDE, from - 4, WIDE * 2, bottom + WIDE - from + 4], OLD_TAR, 6);
  for (let y = from + 12; y < bottom - 30; y += 30) if (chance(y, 3) > 0.25) p.rect(x - 1, y, 2, 14, '#e8dcae', 0.6);
}

function oldRoad(p: Pix): void {
  const { y, from, to } = OLD_ROAD;
  shoulders(p, from, to, y, WIDE);
  tarmac(p, [from, y - WIDE, to - from, WIDE * 2], OLD_TAR, 9);
  for (let x = from + 50; x < to - 90; x += 34) if (chance(x, 8) > 0.3) p.rect(x, y - 1, 16, 2, '#e8dcae', 0.55);
  // Grass has been taking it back since the highway opened
  for (let x = from; x < to; x += 5) for (const [edge, way] of [[y - WIDE, 1], [y + WIDE - 1, -1]] as const) p.rect(x, edge + way * Math.floor(chance(x, edge) * 5), 4, 3, '#8a9a5c', 0.75);
}

/** Three contractors' worth of patches, and what the rain thought of them. */
function brokenRoad(p: Pix, rect: Rect, seed: number): void {
  const [left, top, w, h] = rect;
  rough(p, [left - 4, top - 4, w + 8, h + 8], DUST, seed);
  for (let i = 0; i < w * h / 900; i++) {
    const [x, y] = [left + 12 + chance(i, seed, 1) * (w - 24), top + 8 + chance(i, seed, 2) * (h - 16)];
    const [rx, ry] = [7 + chance(i, seed, 3) * 15, 3 + chance(i, seed, 4) * 5];
    stain(p, x, y + 1, rx + 1, ry + 1, '#8f7249', 0.8, i + seed);
    stain(p, x, y, rx, ry, OLD_TAR[i % 3], 1, i + seed);
  }
  p.specks(left, top, w, h, ['#8d8a86', '#e0d2b0', '#6d6a66', '#a08a66'], Math.round(w * h / 26), seed);
}

// --- Water, stones and rails ---

function railway(p: Pix): void {
  const { top, bottom } = RAILWAY;
  const tall = bottom - top;
  for (const [left, right] of [[0, UNDERPASS[0]], [UNDERPASS[0] + UNDERPASS[2], LAND.w]] as const) {
    ground(p, [left, top - 8, right - left, tall + 14], ['#8f9a5c', '#a3ad6d', '#76824a', '#67733f'], 4);
    p.rect(left, bottom - 10, right - left, 16, '#6d7746', 0.55);
    ground(p, [left, top, right - left, 26], ['#8a7a68', '#a0907c', '#6d5f50', '#5b4f42'], 5);
    for (let x = left + 2; x < right; x += 8) p.rect(x, top + 3, 4, 19, '#5b4636');
    for (const y of [top + 6, top + 16]) {
      p.rect(left, y, right - left, 2, '#b9bfc4');
      p.rect(left, y + 2, right - left, 1, '#4a4446');
    }
  }
}

function pond(p: Pix): void {
  const [left, top, w, h] = POND;
  const [cx, cy] = [left + w / 2, top + h / 2];
  p.oval(cx, cy + 1, Math.round(w / 2 + 8), Math.round(h / 2 + 7), '#a5875b');
  p.oval(cx, cy, Math.round(w / 2 + 3), Math.round(h / 2 + 3), '#7d6140');
  p.oval(cx, cy + 1, w / 2, h / 2, '#4f7672');
  p.oval(cx - 4, cy + 5, w / 2 - 12, h / 2 - 9, '#628a80');
  for (let i = 0; i < 46; i++) {
    const [a, far] = [chance(i, 3) * Math.PI * 2, Math.sqrt(chance(i, 4)) * 0.84];
    p.rect(cx + Math.cos(a) * far * w / 2 - 5, cy + Math.sin(a) * far * h / 2, 5 + chance(i, 5) * 9, 1, i % 3 ? '#86aaa0' : '#c4dcd0', 0.7);
  }
  for (const [x, y] of [[left + 26, top + 62], [left + 38, top + 70], [left + 160, top + 20], [left + 148, top + 14]] as const) p.oval(x, y, 5, 2, '#6d9a4e');
}

function river(p: Pix): void {
  p.rect(0, RIVER - 10, LAND.w, 6, '#7d6140');
  water(p, [0, RIVER - 4, LAND.w, LAND.h - RIVER + 4], 9);
  for (let x = 0; x < LAND.w; x += 6) p.oval(x + 3, RIVER - 9, 5, 1 + Math.floor(chance(x, 71) * 4), '#c9b184');
}

function ditch(p: Pix, x: number, y: number, w: number, h: number): void {
  p.rect(x - 1, y - 1, w + 2, h + 2, SOIL[1]);
  p.rect(x, y, w, h, '#6b5038');
}

/** Loam, river clay, sand and black earth, as they look turned over. */
const EARTHS: Record<AcreId, Tones> = {
  plot: SOIL, ribbon: ['#8b7a62', '#a2917a', '#6f614d', '#5a4e3e'], long: ['#bd9a63', '#d3b27c', '#a07f4d', '#8a6c40'], corner: ['#6b5140', '#806452', '#523d30', '#42302a'],
};

/** Strips and the ditches between them. */
function acre(p: Pix, id: AcreId): void {
  for (const { x, y } of ACRES[id].strips) {
    ground(p, [x, y, STRIP.w, STRIP.h], EARTHS[id], x + y);
    p.rect(x, y + STRIP.h, STRIP.w, 2, EARTHS[id][2]);
  }
  for (const rect of ditchesOf(id)) ditch(p, ...rect);
}

/** A field that is only a field: a trodden edge, and grass up to it. */
function openField(p: Pix, id: AcreId): void {
  for (const { x, y } of ACRES[id].strips) rough(p, [x - 21, y - 12, STRIP.w + 29, STRIP.h + 17], ['#a58a5e', '#b99e70', '#8c724a', '#7a6340'], x + y, 8);
  acre(p, id);
}

function farm(p: Pix): void {
  rough(p, PLOT, ['#a58a5e', '#b99e70', '#8c724a', '#7a6340'], 14);
  acre(p, 'plot');
  ground(p, ONIONS, SOIL, 21);
  for (let y = 5; y < ONIONS[3]; y += 8) for (let x = 3; x < ONIONS[2] - 2; x += 6) {
    p.line(ONIONS[0] + x, ONIONS[1] + y, ONIONS[0] + x - 1, ONIONS[1] + y - 4, '#6da552');
    p.line(ONIONS[0] + x + 1, ONIONS[1] + y, ONIONS[0] + x + 2, ONIONS[1] + y - 4, '#8cc06a');
  }
  rough(p, [GATEWAY.x - 20, GATEWAY.top, 40, GATEWAY.bottom - GATEWAY.top], DUST, 6);
}

function tollPaint(p: Pix): void {
  for (const x of [TOLL.x - 118, TOLL.x + 112]) for (let i = 0; i < 5; i++) p.rect(x + i * 6, HIGHWAY.y - WIDE + 5, 3, WIDE * 2 - 10, '#e8e4d6', 0.75);
}

type Job = (p: Pix, season: SeasonId) => void;
const BAND = 100;

/** Everything flat, a piece at a time, so that no single frame has to paint two villages. */
export const GROUND_JOBS: readonly Job[] = [
  ...Array.from({ length: Math.ceil(LAND.h / BAND) }, (_, i): Job => (p, season) => {
    const band: Rect = [0, i * BAND, LAND.w, Math.min(BAND, LAND.h - i * BAND)];
    ground(p, band, GRASS[season], i + 1);
    tufts(p, band, GRASS[season], i + 1);
  }),
  ...Array.from({ length: 6 }, (_, i): Job => (p, season) => { for (const [n, each] of FIELDS.entries()) if (n % 6 === i) field(p, each, season); }),
  p => (['ribbon', 'long', 'corner'] as const).forEach(id => openField(p, id)),
  p => EARTH.forEach((rect, i) => rough(p, rect, DUST, i + 30)),
  (p, season) => { farm(p); rough(p, GARDEN, GRASS[season], 3, 24); tufts(p, GARDEN, GRASS[season], 3); },
  highway,
  p => { diggings(p); tollPaint(p); },
  p => { turning(p); oldRoad(p); },
  p => brokenRoad(p, [VILLAGE_ROAD.from, VILLAGE_ROAD.y - NARROW, VILLAGE_ROAD.to - VILLAGE_ROAD.from, NARROW * 2], 12),
  p => brokenRoad(p, [LANE_DOWN.x - NARROW, OLD_ROAD.y + WIDE - 4, NARROW * 2, VILLAGE_ROAD.y - OLD_ROAD.y - WIDE], 17),
  railway,
  p => { pond(p); river(p); },
  p => [SPOTS.squareWell, SPOTS.well, SPOTS.fieldWell].forEach(({ x, y }, i) => apron(p, x, y, i + 3)),
];

// --- The road, once it is one ---

function lay(p: Pix, w: number, h: number, seed: number, paint: string | null): void {
  p.rect(0, 0, w, h, '#b9ae95');
  ground(p, w > h ? [0, 3, w, h - 6] : [3, 0, w - 6, h], ['#4c4b52', '#57565d', '#424148', '#3a393f'], seed);
  if (!paint) return;
  if (w > h) for (let x = 8; x < w; x += 34) p.rect(x, h / 2 - 1, 18, 2, paint);
  else for (let y = 8; y < h; y += 34) p.rect(w / 2 - 1, y, 2, 18, paint);
}

const SLAB = 128;
/** Laid end to end over the broken one. `fresh` is the good one, `thin` is the one that lasted a day. The rest is what lands on fields. */
export const surfaces = {
  fresh: { w: SLAB, h: NARROW * 2, draw: (p: Pix) => lay(p, SLAB, NARROW * 2, 4, '#f4f1e2') },
  'fresh-down': { w: NARROW * 2, h: SLAB, draw: (p: Pix) => lay(p, NARROW * 2, SLAB, 5, '#f4f1e2') },
  thin: { w: SLAB, h: NARROW * 2, draw: (p: Pix) => { lay(p, SLAB, NARROW * 2, 6, null); p.specks(0, 3, SLAB, NARROW * 2 - 6, ['#8f7249', '#c0a274'], 260, 3); } },
  seed: { w: 2, h: 2, draw: (p: Pix) => p.rect(0, 0, 2, 2, '#ffe08a') },
  'seed-astray': { w: 2, h: 2, draw: (p: Pix) => p.rect(0, 0, 2, 2, '#b89a6a') },
  straw: { w: 1, h: 6, draw: (p: Pix) => p.rect(0, 0, 1, 6, '#e2bf68') },
};
export { SLAB };

/** A hole big enough to have a name. The water in it is older than Munni. */
export const holePicture = (rx: number, ry: number, wet: boolean): { w: number; h: number; draw: (p: Pix) => void } => ({
  w: rx * 2 + 6, h: ry * 2 + 6,
  draw: p => {
    const [cx, cy] = [rx + 3, ry + 3];
    p.oval(cx, cy + 1, rx + 1, ry + 1, '#d3b98c');
    p.oval(cx, cy, rx, ry, '#5f4a34');
    p.oval(cx, cy + 1, rx - 1, ry - 1, '#7a6044');
    if (!wet) return p.specks(3, 3, rx * 2, ry * 2, ['#5f4a34', '#97795a'], rx, 4, 0.7);
    p.oval(cx, cy + 1, rx - 3, ry - 2, '#6d8f90');
    p.rect(cx - rx / 2, cy, rx * 0.7, 1, '#c4dcd8');
  },
});
