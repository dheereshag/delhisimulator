import { bare, chance, damp, drips, INK, plastered, rawBrick, WASH, type Wash } from '../gali/masonry.ts';
import { door, PAINTS, window, type DoorPaint, type Sheets } from '../gali/openings.ts';
import { tank } from '../gali/houses.ts';
import type { Piece } from '../landmarks/kit.ts';
import { Pix } from '../pix.ts';

const MUD: Wash = { base: '#b98f60', light: '#d8b282', dark: '#8a6540' };
const LIME: Wash = { base: '#dcd3bd', light: '#f4eedb', dark: '#a99f88' };
const SKY: Wash = { base: '#7fa6b8', light: '#aacbd6', dark: '#56788a' };

/** Draws once for the day and once for what shines, so that both always agree. */
export function lamplit(w: number, h: number, paint: (s: Sheets) => void, more: Partial<Piece> = {}): Piece {
  return { w, h, draw: day => paint({ day, lit: new Pix(w, h) }), lit: lit => paint({ day: new Pix(w, h), lit }), ...more };
}

type OnRoof = 'cot' | 'hay' | 'tank' | 'washing' | 'panel' | 'fuel' | 'dish' | 'chillies';

interface Cottage {
  w: number;
  wash: Wash;
  paint: DoorPaint;
  seed: number;
  on: ReadonlyArray<readonly [thing: OnRoof, x: number]>;
  /** A second storey over part of the first. */
  upper?: readonly [x: number, w: number];
  /** Bricks that are waiting for the plaster to be afforded. */
  raw?: boolean;
  porch?: boolean;
  /** Somebody has painted flowers and peacocks along the wall. */
  painted?: boolean;
}

const [ROOF, PARAPET, WALL, UPPER] = [24, 6, 42, 36];

function roofTop(p: Pix, x: number, y: number, w: number, wash: Wash): void {
  p.rect(x, y, w, ROOF, '#c9b795');
  p.rect(x, y, w, 2, wash.dark);
  p.rect(x, y, 2, ROOF, wash.light);
  p.rect(x + w - 3, y, 3, ROOF, wash.dark);
  p.specks(x + 2, y + 2, w - 5, ROOF - 2, ['#b5a27f', '#ddcdab', '#a08d6c'], w * 2, x + w, 0.6);
  p.rect(x, y + ROOF, w, PARAPET, wash.base);
  p.rect(x, y + ROOF, w, 1, wash.light);
  p.rect(x, y + ROOF + PARAPET - 1, w, 1, wash.dark);
  p.rect(x + 1, y + ROOF - 3, w - 2, 3, INK, 0.16);
}

/** A string cot, seen from above and in front. The one with a shape under the sheet is having the better summer. */
export function cot(p: Pix, x: number, y: number, sheet?: string): void {
  p.rect(x + 1, y + 3, 24, 8, '#d9c08a');
  for (let i = 0; i < 24; i += 2) p.rect(x + 1 + i, y + 3 + i / 2 % 2, 1, 7, '#b99a62');
  p.box(x, y + 2, 26, 2, '#8d6244', '#b98a62', '#5f3f2a');
  p.box(x, y + 10, 26, 2, '#8d6244', '#b98a62', '#5f3f2a');
  for (const dx of [0, 24]) p.rect(x + dx, y, 2, 15, '#6b4a34');
  if (!sheet) return;
  p.rect(x + 7, y + 3, 17, 8, sheet);
  p.rect(x + 7, y + 3, 17, 1, '#ffffff', 0.45);
  p.rect(x + 9, y + 5, 12, 3, '#ffffff', 0.2);
  p.rect(x + 2, y + 4, 5, 5, '#f1ecdc');
  p.rect(x + 3, y + 4, 4, 4, '#8f5b38');
  p.rect(x + 3, y + 4, 2, 4, '#211b1a');
}

/** Cakes of dried dung in a stack like a beehive: the oldest fuel there is, and tidier than most kitchens. */
export function fuelStack(p: Pix, x: number, y: number, w: number, h: number): void {
  for (let row = 0; row * 4 < h - 3; row++) {
    const from = y + h - row * 4 - 3;
    const inset = Math.max(0, Math.round((row * 4 - h * 0.45) * 0.42));
    for (let i = inset + 3 + (row % 2) * 3; i < w - inset - 2; i += 7) {
      p.oval(x + i, from, 3, 2, '#5b452b');
      p.oval(x + i, from - 1, 3, 1, '#8f7148');
      p.rect(x + i - 2, from - 2, 3, 1, '#b3946a');
    }
  }
}

const ROOF_THINGS: Record<OnRoof, (p: Pix, x: number, y: number, seed: number) => void> = {
  cot: (p, x, y, seed) => cot(p, x, y + 2, seed % 2 ? ['#c4606a', '#5f8ab0', '#7a9a5a'][seed % 3] : undefined),
  hay: (p, x, y) => {
    p.oval(x + 13, y + 8, 13, 9, '#c9a04a');
    p.oval(x + 12, y + 5, 10, 6, '#e2bf68');
    for (let i = 0; i < 40; i++) p.rect(x + 2 + chance(i, 1) * 22, y + chance(i, 2) * 14, 1, 3, i % 2 ? '#f4dc92' : '#a8803a');
  },
  tank: (p, x, y) => tank(p, x, y + 2, '#2b2f36'),
  washing: (p, x, y, seed) => {
    p.rect(x, y - 6, 1, 20, '#6b5a4a');
    p.rect(x + 36, y - 6, 1, 20, '#6b5a4a');
    p.rect(x, y - 5, 37, 1, '#d9d2c0');
    for (const [i, color] of ['#c43c4a', '#f1ecdc', '#3f8f7a', '#e8a13f'].entries()) {
      p.rect(x + 2 + i * 9, y - 4, 7, 9 + (i + seed) % 3 * 2, color);
      p.rect(x + 2 + i * 9, y - 4, 2, 9 + (i + seed) % 3 * 2, '#ffffff', 0.2);
    }
  },
  panel: (p, x, y) => {
    p.rect(x + 2, y + 12, 1, 4, '#6d747b');
    p.rect(x + 20, y + 12, 1, 4, '#6d747b');
    p.box(x, y, 24, 13, '#26406f', '#8fb0d8', '#16264a');
    for (let i = 5; i < 24; i += 6) p.rect(x + i, y + 1, 1, 11, '#5f82b4');
    p.rect(x + 1, y + 6, 22, 1, '#5f82b4');
  },
  fuel: (p, x, y) => fuelStack(p, x, y - 2, 24, 18),
  dish: (p, x, y) => {
    p.rect(x + 5, y + 8, 1, 7, '#5b5750');
    p.oval(x + 5, y + 4, 5, 5, '#aebccb');
    p.oval(x + 4, y + 3, 3, 3, '#eef4f8');
    p.line(x + 5, y + 4, x + 10, y, '#4b4440');
  },
  chillies: (p, x, y) => {
    p.rect(x, y + 3, 26, 13, '#e6d9b6');
    p.specks(x + 1, y + 4, 24, 11, ['#c4291f', '#e8482f', '#9a1f1a'], 170, x);
  },
};

/** A band of drawings along the foot of a wall: lamps, birds, and one bicycle. */
function murals(p: Pix, x: number, base: number, w: number, door: number): void {
  p.rect(x, base - 11, w, 11, '#b5563f');
  p.rect(x, base - 12, w, 1, '#f4eedb');
  for (let i = 5; i < w - 4; i += 11) {
    if (Math.abs(i - door) < 15) continue;
    p.oval(x + i, base - 6, 2, 2, '#f4eedb');
    p.dot(x + i, base - 6, '#b5563f');
    for (const [dx, dy] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) p.dot(x + i + dx, base - 6 + dy, '#f0c04a');
  }
}

function porch(p: Pix, x: number, base: number, w: number): void {
  for (let i = 0; i < 12; i++) p.rect(x - 2, base - 37 + i, w + 4, 1, i % 4 === 3 ? '#8a4a34' : i % 4 ? '#b8664a' : '#d58a66');
  for (let i = 0; i < w + 4; i += 5) p.rect(x - 2 + i, base - 37, 1, 12, '#7d3f2c', 0.6);
  p.rect(x - 2, base - 25, w + 4, 1, '#5f2f22');
  p.rect(x, base - 24, w, 4, INK, 0.25);
  for (const at of [x, x + w - 3]) p.box(at, base - 24, 3, 24, '#8d6244', '#c79a6c', '#5f3f2a');
}

function wall(s: Sheets, { w, wash, paint, seed, raw, painted, porch: covered }: Cottage, top: number): void {
  const { day: p } = s;
  const base = top + WALL;
  if (raw) rawBrick(p, 0, top, w, WALL);
  else plastered(p, 0, top, w, WALL, wash, seed);
  p.rect(0, top, w, 4, INK, 0.22);
  p.rect(w - 3, top, 3, WALL, INK, 0.16);
  if (!raw && !painted) bare(p, Math.round(w * 0.86), base - 9, 7, 4, wash, seed);
  drips(p, 4, top + 1, w - 8, seed);
  const middle = Math.round(w * (chance(seed, 3) > 0.5 ? 0.32 : 0.62));
  if (painted) murals(p, 0, base, w, middle);
  else damp(p, 0, base, w, 7, seed);
  for (const x of [8, w - 24]) if (Math.abs(x + 8 - middle) > 21) window(s, x, top + 13, 15, 12, wash, seed + x);
  door(s, middle, base, paint, chance(seed, 8) > 0.6);
  if (covered) porch(p, middle - 20, base, 40);
}

function upperFloor(s: Sheets, { wash, seed, raw }: Cottage, x: number, w: number): void {
  const { day: p } = s;
  roofTop(p, x, 14, w, wash);
  const top = 14 + ROOF + PARAPET;
  if (raw) rawBrick(p, x, top, w, UPPER - PARAPET);
  else plastered(p, x, top, w, UPPER - PARAPET, wash, seed + 1);
  p.rect(x, top, w, 3, INK, 0.2);
  p.rect(x + w - 3, top, 3, UPPER - PARAPET, INK, 0.16);
  for (let at = x + 8; at < x + w - 18; at += 26) window(s, at, top + 8, 14, 11, wash, seed + at);
}

function cottage(look: Cottage): Piece {
  const { w, wash, on, upper, seed } = look;
  const roof = 14 + (upper ? UPPER : 0);
  const h = roof + ROOF + PARAPET + WALL;
  return lamplit(w + 2, h, s => {
    for (const p of [s.day, s.lit]) p.offset(1);
    roofTop(s.day, 0, roof, w, wash);
    if (upper) upperFloor(s, look, ...upper);
    for (const [thing, x] of on) ROOF_THINGS[thing](s.day, x, upper && x >= upper[0] && x < upper[0] + upper[1] ? 18 : roof + 4, seed + x);
    wall(s, look, roof + ROOF + PARAPET);
    s.day.offset(0);
  }, { outline: true, shade: w, solid: [[-w / 2, -16, w, 14]] });
}

/** Two villages' worth of houses. No two families could agree on a colour. */
export const cottages = {
  'house-mud': cottage({ w: 92, wash: MUD, paint: PAINTS.blue, seed: 4, painted: true, on: [['chillies', 8], ['cot', 52]] }),
  'house-lime': cottage({ w: 104, wash: LIME, paint: PAINTS.green, seed: 9, porch: true, on: [['washing', 10], ['tank', 82]] }),
  'house-brick': cottage({ w: 88, wash: WASH.brick, paint: PAINTS.maroon, seed: 13, raw: true, on: [['fuel', 6], ['dish', 60]] }),
  'house-tall': cottage({ w: 112, wash: SKY, paint: PAINTS.wood, seed: 21, upper: [0, 66], on: [['panel', 14], ['hay', 78]] }),
  'house-rose': cottage({ w: 96, wash: WASH.rose, paint: PAINTS.blue, seed: 30, on: [['cot', 10], ['washing', 48]] }),
  'house-big': cottage({ w: 130, wash: LIME, paint: PAINTS.maroon, seed: 17, painted: true, upper: [70, 60], on: [['cot', 10], ['cot', 40], ['panel', 88]] }),
  'house-leaf': cottage({ w: 84, wash: WASH.leaf, paint: PAINTS.wood, seed: 25, on: [['hay', 6], ['tank', 60]] }),
  'house-old': cottage({ w: 98, wash: MUD, paint: PAINTS.green, seed: 38, porch: true, on: [['fuel', 64], ['chillies', 14]] }),
} satisfies Record<string, Piece>;
