import type { Pix } from '../pix.ts';
import { drawHouse, heightOf, meterWall, slot, type House } from './houses.ts';
import { chance, damp, INK, pipe } from './masonry.ts';
import { board, door, grille, PAINTS, painted, poster, sheets, shineAt, type Sheets } from './openings.ts';
import { roofscape } from './roofs.ts';

type Ground = House['ground'];

/** What the main road sees of Lane No. 9: two rows of houses, and a gap that most people take for a drain. */
export const COVER = { w: 272, h: 304 } as const;
/** The gap itself. */
export const GAP = { left: 120, right: 152 } as const;

function shutter({ day: p }: Sheets, x: number, base: number, w: number, h: number, color: string, light: string): void {
  p.rect(x - 2, base - h - 2, w + 4, h + 2, '#4c3a30');
  p.rect(x, base - h, w, h, color);
  for (let y = 2; y < h; y += 3) p.rect(x, base - h + y, w, 1, INK, 0.28);
  for (let y = 1; y < h; y += 3) p.rect(x, base - h + y, w, 1, light, 0.5);
  p.rect(x + Math.floor(w / 2) - 2, base - 6, 4, 2, '#d8b35e');
}

const keys: Ground = (s, _w, base) => {
  const { day: p } = s;
  p.rect(6, base - 30, 32, 30, '#2a2426');
  p.rect(6, base - 30, 32, 3, '#8f9496');
  for (let i = 0; i < 20; i++) p.rect(9 + (i % 10) * 3, base - 25 + Math.floor(i / 10) * 6, 1, 4, i % 3 ? '#d8b35e' : '#c9cfd4');
  p.box(5, base - 12, 34, 12, '#6b4a34', '#a67a4e', '#46301f');
  p.oval(32, base - 14, 3, 2, '#5c6264');
  shineAt(s, 8, base - 27, 28, 14, '#ffd08a');
  board(p, 4, base - 43, ['KEYS 2 MIN'], '#d8a13f', '#4a2320');
};

const copies: Ground = (s, w, base) => {
  shutter(s, 7, base, 30, 28, '#5f7f88', '#9cc0c6');
  board(s.day, 5, base - 43, ['TYPING', 'COPIES'], '#efe3c4', '#2f4f7a');
  meterWall(s, w - 15, base - 24, 2);
  painted(s.day, 10, base - 18, ['LUNCH'], '#efe3c4');
};

/** Leaves, lime, one red cloth, and a radio that only gets the cricket. */
const leaves: Ground = (s, w, base) => {
  const { day: p } = s;
  grille(p, 46, base, 16, 30);
  p.rect(3, base - 34, 34, 34, '#5a2f2a');
  p.rect(3, base - 34, 34, 2, '#a8584a');
  p.rect(5, base - 30, 30, 16, '#2b1d1f');
  for (let i = 0; i < 9; i++) p.rect(6 + i * 3, base - 28, 2, 3 + (i % 3), ['#e6c95a', '#c9cfd4', '#8a4a34'][i % 3]);
  p.rect(6, base - 22, 28, 1, '#a67a4e');
  p.rect(16, base - 25, 8, 6, '#b07a52');
  p.rect(16, base - 27, 8, 3, '#f4f1e6');
  p.dot(18, base - 23, INK);
  p.dot(21, base - 23, INK);
  p.rect(14, base - 19, 12, 5, '#e8e2d0');
  p.box(2, base - 14, 36, 14, '#b5382f', '#e8746a', '#7a2320');
  for (let i = 0; i < 5; i++) p.oval(8 + i * 6, base - 15, 3, 2, i % 2 ? '#4f8a3f' : '#6fae52');
  p.rect(6, base - 10, 28, 1, '#f0c84a');
  p.rect(6, base - 4, 28, 1, '#f0c84a');
  p.rect(0, base - 38, 41, 5, '#d8a13f');
  for (let x = 0; x < 41; x += 6) p.rect(x, base - 38, 3, 5, '#b5382f');
  shineAt(s, 5, base - 30, 30, 15, '#ffe0a0');
  painted(p, 4, base - 45, ['BETEL LEAF'], '#ffe9b8', '#5a2f2a');
  pipe(p, w - 4, base - 44, base);
};

const closed: Ground = (s, w, base) => {
  shutter(s, 5, base, 26, 27, '#8a6a42', '#d0a03c');
  door(s, w - 13, base, PAINTS.maroon, false, 14, 29);
  poster(s.day, 9, base - 20, '#e8e2d0', 'TO LET');
  board(s.day, 3, base - 42, ['TUITION', 'UPSTAIRS'], '#3f7058', '#ffffff');
};

const HOUSES: readonly House[] = [
  { x: 0, w: 58, wash: 'ochre', seed: 52, floors: ['balcony', 'windows', 'balcony'], ground: keys, holes: [[52, 56, 5, 5]] },
  { x: 62, w: GAP.left - 62, wash: 'sea', seed: 57, floors: ['raw', 'windows', 'balcony'], ground: copies, holes: [[52, 20, 5, 6], [6, 84, 6, 4]] },
  { x: GAP.right, w: 58, wash: 'rose', seed: 61, floors: ['windows', 'balcony', 'windows'], ground: leaves, holes: [[52, 60, 5, 5]] },
  { x: 214, w: 58, wash: 'cement', seed: 66, floors: ['raw', 'balcony', 'windows'], ground: closed, holes: [[8, 54, 6, 5]] },
];

/** As much of the lane as the sun gets to: bricks, a drain, and other people's back wheels. */
function gap(s: Sheets): void {
  const { day: p } = s;
  const [x, w] = [GAP.left, GAP.right - GAP.left];
  const top = 168;
  for (let y = top; y < COVER.h; y++) for (let i = 0; i < w; i++) {
    const row = Math.floor(y / 5);
    const seam = y % 5 === 4 || (i + (row % 2) * 6) % 12 === 0;
    p.dot(x + i, y, seam ? '#7c705f' : ['#a39279', '#9b8a72', '#aa9a80'][Math.floor(chance(Math.floor((i + (row % 2) * 6) / 12), row) * 3)]);
  }
  p.rect(x + 3, top, 2, COVER.h - top, '#3a3b36');
  for (let y = 0; y < 60; y++) p.rect(x, top + y, w, 1, '#181218', 0.82 - y * 0.0125);
  p.rect(x, top, 5, COVER.h - top, INK, 0.35);
  p.rect(x + w - 6, top, 6, COVER.h - top, INK, 0.45);
  for (const [y, c, l] of [[246, '#8a3038', '#d08a84'], [262, '#3a62a0', '#9cc0e6']] as const) wheel(p, x + w - 9, y, c, l);
  p.rect(x, COVER.h - 3, w, 3, '#b8ad98');
  p.rect(x, COVER.h - 1, w, 1, '#7a7062');
  for (let y = 257; y < COVER.h; y++) s.lit.rect(x + 5, y, w - 11, 1, '#ffb65a', 0.1 + 0.34 * (1 - Math.abs(y - 268) / 40));
}

/** Somebody's scooter from behind. */
function wheel(p: Pix, x: number, y: number, color: string, light: string): void {
  p.rect(x, y + 6, 3, 6, INK);
  p.rect(x - 2, y - 1, 7, 8, color);
  p.rect(x - 2, y - 1, 1, 8, light);
  p.rect(x - 1, y - 4, 5, 3, '#2a2426');
  p.rect(x, y + 2, 3, 2, '#ff5a3a');
  p.rect(x - 3, y - 7, 9, 1, '#5c6264');
}

/** The name, on the only plank that reached both sides, and everything else that crosses. */
function across(s: Sheets): void {
  const { day: p } = s;
  for (const [y0, y1, sag] of [[196, 190, 9], [203, 199, 7], [214, 205, 10]] as const) {
    for (let i = 0; i <= 44; i++) p.dot(114 + i, Math.round(y0 + (y1 - y0) * i / 44 + Math.sin(i / 44 * Math.PI) * sag), INK);
  }
  for (const [i, c] of ['#e8e2d0', '#b0563f', '#4a7ba8', '#d8a13f'].entries()) p.rect(122 + i * 7, 207 + Math.round(Math.sin((i + 0.7) / 4 * Math.PI) * 6), 6, 9 + (i % 2) * 3, c);
  p.rect(112, 254, 48, 1, '#4a3226');
  p.rect(113, 243, 46, 12, INK, 0.4);
  p.rect(112, 241, 48, 12, '#6b4a2e');
  p.rect(113, 242, 46, 10, '#f0c84a');
  p.rect(113, 242, 46, 1, '#fff0a8');
  p.text(116, 244, 'LANE NO', '#7a2320');
  p.rect(144, 248, 1, 1, '#7a2320');
  p.text(149, 244, '9', '#7a2320');
  p.oval(151, 246, 5, 4, '#f0c84a');
  p.text(150, 244, '9', '#b5382f');
  for (const x of [116, 155]) p.rect(x, 234, 1, 8, '#5b5750');
  p.rect(136, 253, 1, 7, INK);
  p.rect(135, 260, 3, 3, '#ffe29a');
  s.lit.rect(113, 249, 46, 3, '#ffe29a', 0.35);
  s.lit.rect(135, 260, 3, 3, '#fff0c8');
}

export function paintFrontage(): Sheets {
  const s = sheets(COVER.w, COVER.h);
  roofscape(s, 0, 0, COVER.w, 176, 23);
  s.day.rect(0, 0, COVER.w, 176, '#241d33', 0.3);
  gap(s);
  for (const house of HOUSES) {
    const top = COVER.h - heightOf(house);
    for (const p of [s.day, s.lit]) p.offset(house.x, top);
    drawHouse(s, house);
    for (const p of [s.day, s.lit]) p.offset(0, 0);
    if (house.x + house.w !== GAP.left) slot(s.day, house.x + house.w, top + 30, COVER.h);
  }
  across(s);
  damp(s.day, 0, COVER.h, GAP.left, 6, 3);
  return s;
}
