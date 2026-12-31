import type { HouseLook } from '../../life/farm.ts';
import { chance, INK, plastered, rawBrick, WASH, type Wash } from '../gali/masonry.ts';
import { door, PAINTS, shineAt, window, type DoorPaint, type Sheets } from '../gali/openings.ts';
import { bulbs, label, leaves, shine, wire, type Piece, type PieceSet } from '../landmarks/kit.ts';
import { Pix } from '../pix.ts';
import { cot, lamplit } from './cottages.ts';

export const HOUSE_SIZE = { w: 172, h: 150 } as const;

const WALLS: Record<HouseLook['wall'], Wash> = {
  lime: { base: '#e4dcc8', light: '#f8f2e2', dark: '#aaa089' }, butter: { base: '#e6c878', light: '#f8e2a4', dark: '#ae8f48' },
  sky: { base: '#93b8c8', light: '#c0dbe4', dark: '#62879a' }, rose: { base: '#dca496', light: '#f2c8bc', dark: '#a8705f' }, brick: WASH.brick,
};
const DOORS: Record<HouseLook['door'], DoorPaint> = { blue: PAINTS.blue, green: PAINTS.green, red: { leaf: '#b03a30', light: '#e07a68', dark: '#74221c' }, wood: PAINTS.wood };

/** Everything the picture depends on. */
export interface HouseState {
  /** Finished stages, 0 to 6. */
  built: number;
  /** Share of the stage being built now, 0 to 1. */
  rising: number;
  look: HouseLook;
  name: string;
}

const [BASE, LEFT, MIDDLE, RIGHT] = [HOUSE_SIZE.h, 12, 92, 160];
const [WALL, UPPER] = [40, 34];
const FLOOR_TOP = BASE - WALL;

function wall(p: Pix, x: number, y: number, w: number, h: number, { wall: id }: HouseLook, seed: number): void {
  if (id === 'brick') rawBrick(p, x, y, w, h);
  else plastered(p, x, y, w, h, WALLS[id], seed);
  p.rect(x, y, w, 3, INK, 0.2);
  p.rect(x + w - 3, y, 3, h, INK, 0.13);
}

/** Clay tiles climbing away from him, or a flat roof to put a cot on. */
function roof(p: Pix, x: number, base: number, w: number, look: HouseLook): void {
  if (look.roof === 'tiles') {
    for (let i = 0; i < 24; i++) {
      const inset = Math.round((23 - i) * 0.45);
      p.rect(x - 4 + inset, base - 24 + i, w + 8 - inset * 2, 1, i % 5 === 4 ? '#85422d' : i % 5 ? '#bb5f42' : '#dd8862');
    }
    for (let i = 6; i < w + 4; i += 6) p.line(x - 4 + i + 9 - i * 18 / (w + 8), base - 24, x - 4 + i, base - 1, '#7a3a28', 0.55);
    p.rect(x + 6, base - 25, w - 12, 2, '#e8a07c');
    return;
  }
  p.rect(x, base - 24, w, 19, '#cdbb98');
  p.specks(x, base - 24, w, 19, ['#b6a380', '#e0d0ae'], w * 2, x + 3, 0.6);
  p.box(x - 2, base - 7, w + 4, 7, WALLS[look.wall].base, WALLS[look.wall].light, WALLS[look.wall].dark);
  p.rect(x - 2, base - 24, 2, 18, WALLS[look.wall].light);
  p.rect(x + w, base - 24, 2, 18, WALLS[look.wall].dark);
}

function room(s: Sheets, look: HouseLook): void {
  wall(s.day, LEFT, FLOOR_TOP, MIDDLE - LEFT, WALL, look, 4);
  window(s, LEFT + 9, FLOOR_TOP + 11, 18, 14, WALLS[look.wall], 12);
  door(s, LEFT + 53, BASE, DOORS[look.door]);
}

function kitchen(s: Sheets, look: HouseLook): void {
  const { day: p } = s;
  wall(p, MIDDLE, FLOOR_TOP, RIGHT - MIDDLE, WALL - 4, look, 9);
  window(s, MIDDLE + 10, FLOOR_TOP + 10, 16, 13, WALLS[look.wall], 5);
  p.rect(MIDDLE + 36, FLOOR_TOP + 6, 22, 30, '#3a2a24');
  shineAt(s, MIDDLE + 36, FLOOR_TOP + 6, 22, 30, '#ffc873');
  p.box(MIDDLE + 38, FLOOR_TOP + 22, 18, 8, '#c4ccd2', '#ffffff', '#7d878e');
  for (const [x, c] of [[40, '#c43c33'], [46, '#e8a13f'], [52, '#3f8f7a']] as const) p.rect(MIDDLE + x, FLOOR_TOP + 11, 4, 5, c);
  p.box(MIDDLE - 2, BASE - 5, RIGHT - MIDDLE + 6, 5, '#b9ae95', '#ded4bc', '#857a64');
}

function verandaRoof({ day: p }: Sheets): void {
  const [x, w, y] = [MIDDLE - 4, RIGHT - MIDDLE + 10, FLOOR_TOP - 6];
  for (let i = 0; i < 13; i++) p.rect(x, y + i, w, 1, i % 4 === 3 ? '#85422d' : i % 4 ? '#bb5f42' : '#dd8862');
  for (let i = 0; i < w; i += 5) p.rect(x + i, y, 1, 13, '#7a3a28', 0.6);
  p.rect(x, y + 13, w, 1, '#5f2f22');
  p.rect(x + 2, y + 14, w - 4, 4, INK, 0.22);
  for (const at of [x + 2, x + 38, x + w - 5]) p.box(at, y + 14, 3, BASE - y - 17, '#8d6244', '#c79a6c', '#5f3f2a');
}

function upstairs(s: Sheets, look: HouseLook): void {
  const top = FLOOR_TOP - UPPER;
  wall(s.day, LEFT, top, MIDDLE - LEFT, UPPER, look, 14);
  for (const x of [LEFT + 10, LEFT + 48]) window(s, x, top + 9, 18, 14, WALLS[look.wall], x);
  s.day.box(LEFT - 2, FLOOR_TOP - 3, MIDDLE - LEFT + 4, 4, '#cdbb98', '#efe2c4', '#8f8064');
  roof(s.day, LEFT, top, MIDDLE - LEFT, look);
}

function lights(s: Sheets): void {
  const rows = [bulbs(LEFT - 4, FLOOR_TOP - UPPER + 2, MIDDLE + 4, FLOOR_TOP - UPPER + 2, 3, 7), bulbs(MIDDLE, FLOOR_TOP + 9, RIGHT + 4, FLOOR_TOP + 9, 3, 6)];
  wire(s.day, LEFT - 4, FLOOR_TOP - UPPER + 1, MIDDLE + 4, FLOOR_TOP - UPPER + 1, 3);
  wire(s.day, MIDDLE, FLOOR_TOP + 8, RIGHT + 4, FLOOR_TOP + 8, 3);
  for (const row of rows) {
    for (const [i, [x, y]] of row.entries()) s.day.rect(x, y, 1, 2, ['#ffce5a', '#ff7a4a', '#7fe6c8', '#ff6d92'][i % 4]);
    shine(s.lit, row);
  }
}

/** Painted by Munni. One letter faces the wrong way, and it stays that way. */
function nameBoard({ day: p }: Sheets, name: string): void {
  const text = name.toUpperCase();
  const w = text.length * 4 + 7;
  const x = LEFT + 53 - w / 2;
  p.box(x, FLOOR_TOP - 1, w, 9, '#f4eedb', '#ffffff', '#a99f88');
  const letters = new Pix(text.length * 4, 5);
  label(letters, text.length * 2, 0, text, '#a5281f');
  const backwards = text.search(/[BCDEFGJKLNPRSZ]/);
  for (let i = 0; i < letters.w * 5; i++) {
    if (!letters.data[i * 4 + 3]) continue;
    const [at, y] = [i % letters.w, Math.floor(i / letters.w)];
    const inside = at % 4;
    p.dot(x + 4 + (Math.floor(at / 4) === backwards ? at - inside + 2 - inside : at), FLOOR_TOP + 1 + y, '#a5281f');
  }
}

// --- While it is going up ---

function scaffold(p: Pix, x: number, y: number, w: number, base: number): void {
  for (let at = x; at <= x + w; at += 16) p.rect(at, y - 8, 1, base - y + 8, '#c9a060');
  for (let at = y; at < base - 4; at += 15) {
    p.rect(x - 3, at, w + 6, 2, '#a87a4a');
    p.rect(x - 3, at, w + 6, 1, '#d9ae78');
  }
}

function rising(p: Pix, x: number, w: number, base: number, full: number, share: number): void {
  const tall = Math.max(4, Math.round(full * share));
  rawBrick(p, x, base - tall, w, tall);
  // Nobody lays bricks from one end
  for (let i = 0; i < w; i += 8) if (chance(i, w) > 0.5) rawBrick(p, x + i, base - tall - 4, 8, 4);
  scaffold(p, x, base - full, w, base);
}

/** The house as it is today: `built` stages done, and one of them perhaps half way up. */
export function farmhouse({ built, rising: share, look, name }: HouseState): Piece {
  return lamplit(HOUSE_SIZE.w, HOUSE_SIZE.h, s => {
    const { day: p } = s;
    if (built === 2 && share) rising(p, LEFT, MIDDLE - LEFT, BASE, WALL, share);
    if (built < 3) return;
    room(s, look);
    if (built >= 5) upstairs(s, look);
    else {
      roof(p, LEFT, FLOOR_TOP, MIDDLE - LEFT, look);
      if (built === 4 && share) rising(p, LEFT, MIDDLE - LEFT, FLOOR_TOP - 6, UPPER, share);
    }
    if (built >= 4) { kitchen(s, look); verandaRoof(s); }
    else if (share) rising(p, MIDDLE, RIGHT - MIDDLE, BASE, WALL, share);
    if (built >= 6) lights(s);
    if (name) nameBoard(s, name);
  }, { outline: true });
}

// --- What stands around it ---

const post: Piece = { w: 6, h: 18, outline: true, solid: [[-2, -4, 4, 4]], draw: p => { p.box(1, 1, 4, 17, '#cfc6b2', '#ede6d6', '#8f8778'); p.rect(4, 2, 1, 15, '#a39a86'); } };
const rail: Piece = {
  w: 32, h: 14,
  draw: p => { for (const y of [2, 6, 10]) { p.rect(0, y, 32, 1, '#6d6a66'); for (let x = 5; x < 32; x += 9) p.rect(x, y - 1, 1, 3, '#a9a49a'); } },
};
/** Frames: shut, open. */
const gate: Piece = {
  w: 40, h: 26, frames: 2, outline: true,
  draw: (p, frame) => {
    p.box(0, 2, 4, 24, '#c98a58', '#f0b078', '#7d4f2e');
    if (frame) { p.box(4, 6, 6, 18, '#2f6a8a', '#6fa8c8', '#1f4560'); return; }
    for (let x = 5; x < 38; x += 5) p.rect(x, 5, 2, 20, '#2f6a8a');
    for (const y of [7, 15, 22]) p.rect(4, y, 35, 2, '#6fa8c8');
  },
};
const solarPump: Piece = {
  w: 44, h: 50, outline: true, shade: 36, solid: [[-16, -10, 32, 9]],
  draw: p => {
    for (let i = 0; i < 20; i++) p.rect(2 + i * 0.35, 2 + i, 34, 1, i % 6 === 5 ? '#8fb0d8' : '#26406f');
    for (let x = 8; x < 36; x += 7) p.line(x, 2, x + 7, 21, '#5f82b4');
    p.rect(20, 22, 3, 24, '#8d959c');
    p.oval(12, 43, 10, 5, '#b9ae95');
    p.oval(12, 42, 7, 3, '#3a4a50');
    p.box(27, 34, 13, 13, '#3f7a9a', '#8ab8d0', '#27506a');
    p.rect(40, 38, 3, 2, '#8d959c');
    p.rect(42, 38, 1, 9, '#a9d8e8');
  },
};
const oldWell: Piece = {
  w: 28, h: 16, outline: true, shade: 24, solid: [[-12, -10, 24, 9]],
  draw: p => { p.oval(14, 8, 12, 6, '#a89e90'); p.oval(14, 7, 9, 4, '#5b5348'); p.oval(14, 8, 7, 2, '#2a2826'); p.rect(3, 6, 6, 1, '#d4c9b6'); },
};
const shed: Piece = {
  w: 78, h: 56, outline: true, shade: 74, solid: [[-38, -26, 76, 24]],
  draw: p => {
    rawBrick(p, 3, 24, 72, 30);
    p.rect(8, 28, 62, 26, '#2a211f');
    for (let i = 0; i < 24; i++) p.rect(0, 2 + i, 78, 1, i % 4 === 3 ? '#a8803a' : i % 2 ? '#c9a04a' : '#dcb964');
    for (let x = 2; x < 78; x += 3) p.rect(x, 24 + chance(x, 2) * 3, 1, 4, '#c9a04a');
    p.rect(52, 40, 20, 14, '#c9a04a');
    p.specks(52, 40, 20, 14, ['#f0d98a', '#a8803a'], 70, 4);
    for (const x of [5, 39, 72]) p.rect(x, 26, 2, 29, '#8d6244');
  },
};
const coop: Piece = {
  w: 30, h: 26, outline: true, shade: 28, solid: [[-13, -9, 26, 8]],
  draw: p => {
    p.box(2, 9, 26, 16, '#a87a4a', '#d9ae78', '#6b4a2c');
    p.rect(10, 13, 9, 12, '#2a211f');
    for (let i = 0; i < 10; i++) p.rect(i * 0.6, i, 30 - i * 1.2, 1, i % 3 ? '#c43c33' : '#e8705a');
    p.rect(21, 13, 5, 6, '#e2bf68');
  },
};
const cotPiece = (sheet?: string): Piece => ({ w: 26, h: 16, outline: true, shade: 24, solid: [[-12, -10, 24, 8]], draw: p => cot(p, 0, 0, sheet) });
const flowers: Piece = {
  w: 40, h: 16, shade: 34,
  draw: p => {
    leaves(p, 20, 10, 18, 5, ['#35663e', '#4f8245', '#6da552', '#9cc866'], 4);
    for (let i = 0; i < 16; i++) p.oval(4 + chance(i, 4) * 32, 5 + chance(i, 5) * 8, 1, 1, ['#e8482f', '#f0c04a', '#e8608a', '#ffffff'][i % 4]);
  },
};
/** Frames: three opinions of the same flame. */
const bonfire: Piece = {
  w: 28, h: 30, frames: 3, shade: 24, solid: [[-9, -8, 18, 7]], lamps: [{ x: 0, y: -12, scale: 1.5, tint: 0xffa050 }],
  draw: (p, frame) => {
    for (const [a, b] of [[4, 23], [23, 4]]) { p.line(a, 27, b, 22, '#6b4a34'); p.line(a, 28, b, 23, '#4a3226'); }
    for (let y = 0; y < 22; y++) {
      const half = Math.sin((y + 2) / 22 * Math.PI * 0.8) * 7;
      const lean = Math.sin(y / 4 + frame * 2.1) * (2.4 - y / 11);
      p.rect(14 + lean - half, 4 + y, half * 2, 1, '#f0862a');
      if (y > 5) p.rect(14 + lean - half * 0.6, 4 + y, half * 1.2, 1, '#ffc84a');
      if (y > 12) p.rect(14 + lean - half * 0.3, 4 + y, half * 0.6, 1, '#fff2c0');
    }
  },
};
const bed: Piece = { w: 46, h: 10, draw: p => { p.box(0, 0, 46, 10, '#7a5a40', '#9c7650', '#5b4432'); for (let x = 3; x < 45; x += 6) { p.rect(x, 2, 3, 3, '#6da552'); p.dot(x + 1, 6, '#8cc06a'); } } };
const tarpaulin: Piece = {
  w: 46, h: 28, outline: true, shade: 40, solid: [[-20, -12, 40, 11]],
  draw: p => { p.oval(23, 16, 21, 11, '#2f7fc0'); p.oval(20, 12, 15, 6, '#5fa8e0'); for (const x of [8, 22, 37]) p.line(x, 8, x + 3, 26, '#215c90'); p.rect(5, 24, 4, 3, '#b5603f'); p.rect(36, 24, 4, 3, '#b5603f'); },
};

export const homestead: PieceSet = {
  post, rail, gate, 'solar-pump': solarPump, 'old-well': oldWell, shed, coop, cot: cotPiece(), 'cot-made': cotPiece('#5f8ab0'), flowers, bonfire, bed, tarpaulin,
};
