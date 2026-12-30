import { mix } from '../figure/solid.ts';
import { board, INK, label, title } from '../landmarks/kit.ts';
import { Pix } from '../pix.ts';
import { parked } from '../plane/outside.ts';
import { DESKS, DOOR, HALL, LANES, OPEN_DESK, ROOMS, STALLS } from './plan.ts';

export const LIVERY = { green: '#1f6b57', deep: '#174f41', gold: '#f2b33d', cream: '#f6f3e8', ink: '#13282a' } as const;
const SIGN = { back: '#23262e', ink: '#f7d04a' } as const;
const FLOOR = { base: '#c9cbc6', light: '#d6d8d2', line: '#b4b7b2', shine: '#e8eae4' };
const WALL = { base: '#dfe0da', low: '#b9bcb8', dark: '#8d918f' } as const;
const NIGHT = ['#1b2240', '#3a3f68', '#8a5f6c'] as const;
const BOOTH_LINE = 780;

/** Big polished tiles, with the lamps of the ceiling lying in them. */
export function floor(p: Pix, x: number, w: number, tone = FLOOR): void {
  p.rect(x, HALL.wall, w, HALL.foot - HALL.wall, tone.base);
  for (let y = HALL.wall; y < HALL.foot; y += 22) p.rect(x, y, w, 1, tone.line);
  for (let i = x - x % 32; i < x + w; i += 32) if (i >= x) p.rect(i, HALL.wall, 1, HALL.foot - HALL.wall, tone.line);
  for (let i = x + 20; i < x + w - 26; i += 96) for (let j = 0; j < 5; j++) p.rect(i + j * 3, HALL.wall + 18 + j * 34, 26 - j * 2, 12, tone.shine, 0.5 - j * 0.06);
  for (let i = 0; i < 6; i++) p.rect(x, HALL.wall + i, w, 1, INK, 0.24 - i * 0.04);
}

export function wall(p: Pix, x: number, w: number): void {
  p.rect(x, 0, w, HALL.wall, WALL.base);
  p.rect(x, 0, w, 12, '#6f7678');
  for (let i = x; i < x + w; i += 24) p.rect(i, 0, 1, 12, '#5d6466');
  p.rect(x, 12, w, 2, '#4c5254');
  for (let i = x + 48; i < x + w; i += 48) p.rect(i, 14, 1, 88, '#d0d2cb');
  p.rect(x, HALL.wall - 9, w, 9, WALL.low);
  p.rect(x, HALL.wall - 9, w, 1, '#f1f2ec');
  p.rect(x, HALL.wall - 1, w, 1, WALL.dark);
}

/** Yellow on black, as everywhere in the world where people are nervous. */
export function sign(p: Pix, cx: number, y: number, text: string): void {
  const w = text.length * 4 + 9;
  const x = Math.round(cx - w / 2);
  p.rect(x + 5, y - 6, 1, 6, '#4c5254');
  p.rect(x + w - 6, y - 6, 1, 6, '#4c5254');
  p.rect(x, y, w, 11, INK);
  p.rect(x + 1, y + 1, w - 2, 9, SIGN.back);
  p.text(x + 5, y + 3, text, SIGN.ink);
}

/** A glass wall across the hall with a gap to walk through. */
export function partition(p: Pix, x: number, tint = '#9cc4cc'): void {
  for (const [top, bottom] of [[HALL.wall - 40, DOOR.top - 12], [DOOR.bottom + 2, HALL.foot]] as const) {
    p.rect(x - 3, top, 6, bottom - top, tint, 0.55);
    p.rect(x - 3, top, 1, bottom - top, '#f4fbfa', 0.8);
    p.rect(x + 2, top, 1, bottom - top, '#5f7f86');
    p.rect(x - 4, bottom - 3, 8, 3, '#5d6466');
  }
}

/** Dawn over the apron, seen through a wall of glass. */
function apron(p: Pix, x: number, w: number, y = 18, h = 82): void {
  p.rect(x - 2, y - 2, w + 4, h + 4, '#4c5254');
  for (let j = 0; j < h; j++) p.rect(x, y + j, w, 1, j < h * 0.45 ? mix(NIGHT[0], NIGHT[1], j / (h * 0.45)) : mix(NIGHT[1], NIGHT[2], Math.min(1, (j - h * 0.45) / (h * 0.3))));
  p.rect(x, y + h - 26, w, 26, '#343a46');
  p.rect(x, y + h - 26, w, 1, '#4a5160');
  for (let i = 6; i < w - 6; i += 16) {
    p.rect(x + i, y + h - 27, 2, 1, '#ffd98a');
    p.rect(x + i + 7, y + h - 9, 2, 1, '#d8c25a', 0.6);
  }
  p.rect(x + w - 18, y + h - 54, 5, 28, '#4c5468');
  p.rect(x + w - 22, y + h - 61, 13, 8, '#5d667c');
  p.rect(x + w - 21, y + h - 59, 11, 3, '#bfe6ea');
}

function mullions(p: Pix, x: number, w: number, y = 18, h = 82): void {
  for (let i = x + 60; i < x + w; i += 60) p.rect(i, y, 2, h, '#4c5254');
  for (let i = x + 8; i < x + w - 26; i += 60) for (let j = 0; j < 20; j++) p.rect(i + 20 - j, y + 4 + j * 2, 6, 2, '#ffffff', 0.07);
}

// --- The rooms ---

function town(p: Pix, w: number): void {
  for (let y = 0; y < HALL.wall; y++) p.rect(0, y, w, 1, mix(NIGHT[0], '#2c3152', y / HALL.wall));
  for (const [x, y] of [[20, 18], [61, 40], [98, 12], [130, 55], [44, 70], [170, 20], [186, 63]]) p.rect(x, y, 1, 1, '#e8ecff', 0.8);
  p.rect(0, 74, 128, 38, '#1d2033');
  for (let i = 0; i < 26; i++) p.rect((i * 37) % 122, 80 + (i * 13) % 26, 2, 2, i % 3 ? '#ffd98a' : '#ff9a5a', 0.75);
}

function road(p: Pix, w: number): void {
  p.rect(0, HALL.wall, w, HALL.h - HALL.wall, '#3c3d46');
  p.specks(0, HALL.wall, 104, HALL.h - HALL.wall, ['#46474f', '#33343c'], 260, 5);
  for (let y = 120; y < HALL.h; y += 26) p.rect(20, y, 2, 13, '#d8d2b0', 0.7);
  p.rect(100, HALL.wall, 5, HALL.h - HALL.wall, '#f0c04a');
  for (let y = HALL.wall; y < HALL.h; y += 14) p.rect(100, y, 5, 7, '#23262e');
  p.rect(105, HALL.wall, w - 105, HALL.h - HALL.wall, '#8b8780');
  for (let y = HALL.wall; y < HALL.h; y += 16) for (let x = 105 + (y / 16 % 2) * 8; x < w; x += 16) p.rect(x, y, Math.min(15, w - x), 15, (x + y) % 3 ? '#938f88' : '#87837c');
}

/** The road, the pavement, and the whole length of the glass front seen from outside. */
function kerb(p: Pix): void {
  const w = ROOMS.kerb.to;
  town(p, w);
  road(p, w);
  p.rect(96, 0, w - 96, 20, '#5d6466');
  p.rect(96, 18, w - 96, 3, '#ffe2a0');
  title(p, 158, 5, 'DEPARTURES', SIGN.ink);
  p.rect(120, 21, w - 120, HALL.wall - 21, '#6f98a0');
  for (let x = 120; x < w; x += 24) p.rect(x, 21, 2, HALL.wall - 21, '#4c5254');
  p.rect(120, 58, w - 120, 2, '#4c5254');
  p.rect(122, 60, w - 124, 50, '#ffe9b8', 0.35);
  p.rect(120, 108, w - 120, 4, '#5d6466');
}

function counter(p: Pix, x: number, open: boolean, n: number): void {
  p.rect(x - 28, 30, 56, 16, INK);
  p.rect(x - 27, 31, 54, 14, open ? LIVERY.green : '#3d4448');
  p.rect(x - 27, 31, 54, 1, '#ffffff', 0.25);
  label(p, x, 33, open ? 'GARUDA LITE' : 'CLOSED', open ? LIVERY.gold : '#9aa2a4');
  label(p, x, 39, open ? 'BAG DROP' : String(n), open ? LIVERY.cream : '#9aa2a4');
  p.rect(x - 26, 70, 52, 34, '#a9adab');
  p.rect(x - 26, 70, 52, 2, '#8d918f');
  p.rect(x - 24, 74, 48, 28, '#4a5054');
  for (let i = 0; i < 6; i++) p.rect(x - 24, 76 + i * 5, 48, 1, '#5d6468');
}

function checkIn(p: Pix): void {
  const { from, to } = ROOMS.desk;
  wall(p, from, to - from);
  floor(p, from, to - from);
  for (const [i, x] of DESKS.entries()) counter(p, x, x === OPEN_DESK, i + 1);
  board(p, 224, 20, 36, 30, '#23262e', '', SIGN.ink);
  for (let i = 0; i < 4; i++) {
    p.rect(227, 24 + i * 6, 16, 2, SIGN.ink);
    p.rect(247, 24 + i * 6, 9, 2, i === 1 ? '#ff7a5a' : '#8fe0a8');
  }
}

function border(p: Pix): void {
  const { from, to } = ROOMS.border;
  wall(p, from, to - from);
  floor(p, from, to - from, { base: '#b9c0c6', light: '#c6cdd2', line: '#a5adb4', shine: '#dbe2e6' });
  p.rect(from + 20, 18, to - from - 40, 30, LIVERY.ink);
  title(p, (from + to) / 2, 23, 'PASSPORT CONTROL', '#f4f1e4');
  label(p, (from + to) / 2, 38, 'NO PHOTOGRAPHS. NO SMILING. NO HURRY.', '#9fb8bc');
  for (const [i, y] of LANES.entries()) {
    p.rect(from + 12, y + 15, 128, 2, '#d0503f', 0.5);
    p.rect(BOOTH_LINE, y - 12, 3, 24, '#f0c04a');
    label(p, from + 20, y - 2, String(i + 1), '#7d868e');
  }
}

function trays(p: Pix): void {
  const { from, to } = ROOMS.trays;
  wall(p, from, to - from);
  floor(p, from, to - from);
  sign(p, (from + to) / 2, 24, 'SECURITY');
  board(p, from + 16, 48, 54, 42, '#f6f3e8', '', INK);
  for (const [i, text] of ['NO KNIVES', 'NO LIQUIDS', 'NO FIRE', 'NO PICKLE'].entries()) label(p, from + 43, 54 + i * 8, text, i === 3 ? '#a8322b' : '#4a4f55');
  p.rect(to - 62, 48, 46, 42, '#cfd8dc');
  p.rect(to - 60, 50, 42, 38, '#e8eef0');
  label(p, to - 39, 58, 'SHOES', '#4a4f55');
  label(p, to - 39, 66, 'STAY ON', '#4a4f55');
  label(p, to - 39, 76, 'MOSTLY', '#8a9096');
}

function shopfront(p: Pix, x: number, w: number, name: string, color: string, ink: string): void {
  p.rect(x - w / 2, 16, w, 88, INK);
  p.rect(x - w / 2 + 1, 17, w - 2, 86, mix(color, '#ffffff', 0.72));
  p.rect(x - w / 2 + 1, 17, w - 2, 15, color);
  p.rect(x - w / 2 + 1, 17, w - 2, 1, '#ffffff', 0.35);
  label(p, x, 22, name, ink);
  p.rect(x - w / 2 + 1, 32, w - 2, 2, '#fff3c8');
}

function shelves(p: Pix, x: number, w: number, colors: readonly string[]): void {
  for (let row = 0; row < 3; row++) {
    p.rect(x - w / 2 + 5, 55 + row * 17, w - 10, 2, '#7a5a40');
    for (let i = 0; i < (w - 14) / 5; i++) {
      const tall = 7 + (i * 5 + row * 3) % 5;
      p.rect(x - w / 2 + 7 + i * 5, 55 + row * 17 - tall, 4, tall, colors[(i * 3 + row) % colors.length]);
      p.rect(x - w / 2 + 7 + i * 5, 55 + row * 17 - tall, 1, tall, '#ffffff', 0.35);
    }
  }
}

function lounge(p: Pix, x: number): void {
  p.rect(x - 46, 16, 92, 88, '#3a2a30');
  p.rect(x - 44, 18, 88, 84, '#54303c');
  title(p, x, 24, 'THE LOUNGE', '#e2c676');
  p.rect(x - 18, 44, 36, 58, '#2a1c22');
  p.rect(x - 16, 46, 32, 56, '#e8b86a');
  p.rect(x - 16, 46, 32, 20, '#f4d090');
  p.oval(x - 5, 84, 7, 9, '#8a4a3a');
  p.rect(x + 5, 78, 8, 2, '#5a3a2a');
  p.rect(x + 6, 71, 2, 7, '#f7f3e4');
}

function shops(p: Pix): void {
  const { dosa, books, duty } = STALLS;
  shopfront(p, dosa, 72, 'RICE CREPES', '#c4552f', '#fff3d8');
  for (let i = 0; i < 4; i++) {
    p.rect(dosa - 30, 40 + i * 9, 34, 6, '#23262e');
    p.rect(dosa - 28, 42 + i * 9, 14, 2, '#f4f1e4');
    p.rect(dosa - 7, 42 + i * 9, 9, 2, SIGN.ink);
  }
  p.oval(dosa + 20, 60, 11, 8, '#e8b45a');
  p.oval(dosa + 20, 60, 8, 5, '#f4cd7a');
  shopfront(p, books, 70, 'BOOKS', '#3f5f8a', '#f4f1e4');
  shelves(p, books, 70, ['#c43c33', '#f0c04a', '#4a7a5a', '#7a4a8a', '#f4f1e4']);
  shopfront(p, duty, 96, 'DUTY FREE', '#23252e', '#e2c676');
  shelves(p, duty, 96, ['#c9a24a', '#8a4a2a', '#e8e2d0', '#a8c8d8', '#6a2436']);
  lounge(p, STALLS.lounge);
}

/** `gate` is written over the door. The plane waits behind the glass. */
function gates(p: Pix, gate: number): void {
  const { from, to } = ROOMS.gate;
  wall(p, from, to - from);
  floor(p, from, to - from, { base: '#8f9aa2', light: '#9aa5ad', line: '#838e96', shine: '#aab5bc' });
  p.rect(from, 176, to - from, 30, '#7a8f98', 0.5);
  shops(p);
  apron(p, 1412, 200);
  parked(p, 1424, 48);
  mullions(p, 1412, 200);
  p.rect(1626, 40, 48, 72, '#4c5254');
  p.rect(1628, 42, 44, 70, '#2a2f38');
  for (let i = 0; i < 6; i++) p.rect(1630 + i * 3, 44 + i * 3, 40 - i * 6, 68 - i * 3, mix('#5d6672', '#e8d8a8', i / 6));
  p.rect(1614, 16, 72, 20, INK);
  p.rect(1615, 17, 70, 18, LIVERY.green);
  title(p, 1650, 21, `GATE ${gate}`, LIVERY.gold);
}

/** The whole of it, from the road to the door of the plane. */
export function paintDepartures(gate: number): Pix {
  const p = new Pix(HALL.w, HALL.h);
  p.rect(0, 0, HALL.w, HALL.h, INK);
  kerb(p);
  checkIn(p);
  border(p);
  trays(p);
  gates(p, gate);
  for (const x of [ROOMS.kerb.to, ROOMS.desk.to, ROOMS.border.to, ROOMS.trays.to]) partition(p, x);
  p.rect(ROOMS.desk.from, HALL.foot, HALL.w, HALL.h - HALL.foot, '#4c5254');
  p.rect(ROOMS.desk.from, HALL.foot, HALL.w, 1, '#8d918f');
  return p;
}
