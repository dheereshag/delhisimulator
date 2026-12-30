import type { Pix } from '../pix.ts';
import { meterWall, type House } from './houses.ts';
import { INK, pipe } from './masonry.ts';
import { board, door, grille, hangings, lattice, PAINTS, painted, poster, shineAt, window, type Sheets } from './openings.ts';

type Ground = House['ground'];

/** The room behind a raised shutter. */
function shop({ day: p }: Sheets, x: number, y: number, w: number, h: number, inside: string): void {
  p.rect(x - 2, y - 2, w + 4, h + 2, '#4c3a30');
  p.rect(x - 2, y - 2, w + 4, 1, '#8a6a51');
  p.rect(x, y, w, h, inside);
  p.rect(x, y, w, 4, '#8f9496');
  for (let i = 0; i < 4; i += 2) p.rect(x, y + i, w, 1, '#5c6264');
  p.rect(x, y + 4, w, 2, INK, 0.55);
  p.rect(x, y + 6, 2, h - 6, INK, 0.4);
}

function shelf(p: Pix, x: number, y: number, w: number, colors: readonly string[]): void {
  for (let i = 0; i < w - 1; i += 3) p.rect(x + i, y - 3 - (i % 2), 2, 3 + (i % 2), colors[(i / 3) % colors.length]);
  p.rect(x, y, w, 1, '#a67a4e');
}

/** Number 11. The oldest paint in the lane, and the only gate that is never locked, because the lock is. */
const aman: Ground = (s, _w, base) => {
  const { day: p } = s;
  grille(p, 28, base, 20, 33);
  shineAt(s, 22, base - 29, 12, 26, '#ffb65a');
  p.rect(14, base - 38, 28, 3, '#8c8273');
  p.rect(14, base - 38, 28, 1, '#c9bda8');
  board(p, 43, base - 34, ['11'], '#2f6a8a', '#ffffff');
  meterWall(s, 40, base - 20, 3);
  painted(p, 2, base - 24, ['TO', 'LET'], '#7a2f2a', '#d9cda8');
  lattice(s, 47, base - 41, 8, 5, { base: '#5d9896', light: '#86bdb4', dark: '#3d6e6f' });
};

/** Sixty-one years old, forty of them at this window. */
const tailor: Ground = (s, _w, base) => {
  const { day: p } = s;
  shop(s, 20, base - 34, 38, 34, '#33262c');
  shelf(p, 23, base - 21, 32, ['#b0563f', '#3f7d96', '#d8a13f', '#6b8a4a', '#8a4a78', '#efe3c4']);
  for (const [x, c] of [[25, '#2f3a56'], [31, '#7a3540'], [51, '#4d5a42']] as const) {
    p.rect(x, base - 18, 5, 10, c);
    p.rect(x + 2, base - 19, 1, 2, '#c9bda8');
  }
  p.box(36, base - 11, 15, 3, '#a67a4e', '#cfa271', '#6b4a2e');
  p.rect(38, base - 8, 1, 8, '#3a3335');
  p.rect(48, base - 8, 1, 8, '#3a3335');
  p.rect(40, base - 17, 9, 3, '#20242a');
  p.rect(40, base - 14, 2, 3, '#20242a');
  p.oval(49, base - 15, 2, 2, '#3b4148');
  shineAt(s, 23, base - 27, 32, 24, '#ffd08a');
  board(p, 10, base - 46, ['QADIR TAILOR'], '#7a3540', '#ffe9b8');
  window(s, 5, base - 30, 9, 12, { base: '#bd7d76', light: '#dba298', dark: '#87514e' }, 5, false);
  hangings(p, 60, base - 30, 14, 9);
};

/** The parlour is upstairs. Downstairs there is only a staircase and a promise. */
const parlour: Ground = (s, _w, base) => {
  const { day: p } = s;
  p.rect(17, base - 34, 21, 34, '#d0c3a6');
  p.rect(19, base - 32, 17, 32, '#241d24');
  for (let i = 0; i < 7; i++) p.rect(19 + i, base - 3 - i * 4, 17 - i, 3, i % 2 ? '#887a96' : '#9d8cb0');
  shineAt(s, 21, base - 30, 13, 18, '#ff9ad0');
  board(p, 1, base - 47, ['LOVELY BEAUTY'], '#c04b83', '#ffffff');
  board(p, 39, base - 32, ['HAIR', 'AND', 'FACE'], '#f3e2ea', '#a02f68');
  p.rect(2, base - 27, 13, 16, '#efe0d0');
  p.oval(8, base - 21, 3, 4, '#c98b62');
  p.rect(5, base - 26, 7, 4, INK);
  p.rect(4, base - 24, 2, 9, INK);
  for (const x of [7, 10]) p.dot(x, base - 21, INK);
  p.rect(7, base - 18, 3, 1, '#c0364a');
  p.rect(2, base - 12, 13, 1, '#a02f68');
};

/** Two brothers, two doors, one mother. */
const ashok: Ground = (s, _w, base) => {
  door(s, 24, base, PAINTS.green);
  board(s.day, 33, base - 38, ['A'], '#efe3c4', '#274a3b');
  s.day.box(38, base - 9, 9, 9, '#9d9385', '#c9bda8', '#5e564e');
  poster(s.day, 2, base - 28, '#e0cf9a');
};

const alok: Ground = (s, _w, base) => {
  door(s, 25, base, PAINTS.maroon, true);
  board(s.day, 36, base - 38, ['A'], '#efe3c4', '#4c1f29');
  painted(s.day, 37, base - 24, ['NO', 'BALL'], '#efe3c4');
  poster(s.day, 3, base - 30, '#c9d8d2');
};

/** The corner, with the barber's mirror on one nail. */
const corner: Ground = (s, w, base) => {
  const { day: p } = s;
  painted(p, 4, base - 42, ['STICK NO', 'BILLS'], '#efe3c4');
  for (const [x, up, c, words] of [[3, 29, '#e6c95a', 'ROOMS'], [14, 24, '#d98a78', 'TUITION'], [2, 15, '#a9c4b8', undefined]] as const) poster(p, x, base - up, c, words);
  p.box(w - 17, base - 32, 13, 15, '#77502f', '#a67a4e', '#4a301d');
  p.rect(w - 15, base - 30, 9, 11, '#a9c9cf');
  p.line(w - 14, base - 21, w - 8, base - 29, '#e6f6f6');
  p.rect(w - 18, base - 14, 15, 2, '#a67a4e');
  for (const [i, c] of ['#d84a3a', '#5fa8c8', '#e6e0d0', '#3f7058'].entries()) p.rect(w - 17 + i * 3, base - 17, 2, 3, c);
  shineAt(s, w - 12, base - 36, 3, 2, '#fff2c8');
};

/** Three feet wide, under somebody else's stairs. */
const phones: Ground = (s, w, base) => {
  const { day: p } = s;
  shop(s, 6, base - 32, 25, 32, '#1f2c38');
  shelf(p, 8, base - 20, 21, ['#5fa8c8', '#20242a', '#e6e0d0', '#d84a3a']);
  p.box(5, base - 12, 27, 12, '#3f6f94', '#7fb0c8', '#294b66');
  for (let i = 0; i < 5; i++) p.rect(8 + i * 5, base - 14, 3, 2, i % 2 ? '#9fe6f0' : '#20242a');
  p.text(9, base - 9, 'PHONE', '#ffffff');
  shineAt(s, 8, base - 28, 21, 15, '#8fd8ff');
  board(p, 0, base - 47, ['SHABNAM', 'REPAIRS'], '#f0c84a', '#5a1f3a');
  pipe(p, w - 4, base - 44, base);
};

/** The house nearest the tap. Nobody has ever asked who decided that. */
const kanta: Ground = (s, _w, base) => {
  const { day: p } = s;
  door(s, 18, base, PAINTS.blue);
  board(p, 24, base - 48, ['TAP', '5 TO 7'], '#efe3c4', '#1f4560');
  p.rect(2, base - 14, 1, 14, '#8f9496');
  p.box(0, base - 16, 6, 3, '#b08a3a', '#e6c95a', '#6b5424');
  p.rect(5, base - 13, 1, 3, '#7fb0c8');
};

/** A shelf in the wall, a lamp, and whichever flowers were cheapest. */
const shrine: Ground = (s, w, base) => {
  const { day: p } = s;
  const x = w - 22;
  p.box(x - 3, base - 12, 22, 12, '#d8cdb2', '#f3ead2', '#8f8267');
  p.rect(x - 1, base - 34, 18, 22, '#e6d9b6');
  for (let i = 0; i < 6; i++) p.rect(x + 2 + i, base - 35 - i, 12 - i * 2, 1, i % 2 ? '#d8743a' : '#e6d9b6');
  p.rect(x + 2, base - 29, 12, 16, '#7a2f2a');
  p.oval(x + 8, base - 22, 3, 5, '#e08a3a');
  p.dot(x + 8, base - 24, '#fff2c8');
  for (let i = 0; i < 12; i += 2) p.rect(x + 2 + i, base - 30 + (i % 4 ? 1 : 0), 2, 2, i % 4 ? '#f0a030' : '#e6c93a');
  p.rect(x + 6, base - 15, 4, 2, '#c98a3a');
  p.dot(x + 8, base - 16, '#ffd98a');
  shineAt(s, x + 4, base - 26, 8, 11, '#ffae4a');
  painted(p, 2, base - 23, ['PLEASE', 'DO NOT', 'PARK'], '#8f2f2a');
};

/** The wicket is painted, so it can never be stolen and never falls. */
const pinky: Ground = (s, _w, base) => {
  const { day: p } = s;
  door(s, 28, base, PAINTS.wood);
  for (const x of [44, 47, 50]) p.rect(x, base - 17, 1, 17, '#f6efd8');
  p.rect(43, base - 18, 9, 1, '#f6efd8');
  painted(p, 40, base - 34, ['ONE', 'HAND', 'OUT'], '#f6efd8');
  window(s, 3, base - 30, 9, 11, { base: '#bb9150', light: '#dbb776', dark: '#836233' }, 14);
};

const lastDoor: Ground = (s, w, base) => {
  door(s, 12, base, PAINTS.green, true);
  meterWall(s, 26, base - 14, 2);
  arrowSign(s.day, w - 22, base - 42);
};

/** Somebody's cousin asked the way once too often. */
export function arrowSign(p: Pix, x: number, y: number): void {
  board(p, x, y, ['MAIN', 'ROAD', ''], '#f0c84a', '#3a2a24');
  p.rect(x + 9, y + 16, 1, 6, '#8f2f2a');
  for (let i = 1; i < 3; i++) for (const side of [-1, 1]) p.dot(x + 9 + i * side, y + 21 - i, '#8f2f2a');
}

/** Everything the lane has finished with, sorted by a man who reads. */
const scrap: Ground = (s, w, base) => {
  const { day: p } = s;
  shop(s, 5, base - 36, w - 12, 36, '#2a2626');
  for (let i = 0; i < 6; i++) {
    const [x, tall] = [8 + i * 7, 7 + (i * 5) % 11];
    for (let y = 0; y < tall; y += 2) p.rect(x, base - 2 - y, 6, 2, ['#cfc4a4', '#b0563f', '#e6dcc0', '#7f9aa6'][(i + y / 2) % 4]);
  }
  p.oval(w - 14, base - 7, 5, 5, '#6d6a68');
  p.oval(w - 14, base - 7, 3, 3, '#2a2626');
  shineAt(s, 8, base - 28, w - 22, 14, '#ffc06a');
  board(p, 4, base - 47, ['BALDEV PAPER', 'IRON BOOKS'], '#3f7058', '#ffffff');
};

const mill: Ground = (s, w, base) => {
  const { day: p } = s;
  shop(s, 10, base - 34, 34, 34, '#3c342c');
  p.box(14, base - 16, 14, 16, '#5a7a70', '#8fb0a4', '#38524a');
  p.rect(17, base - 24, 8, 8, '#b9bfc0');
  for (let i = 0; i < 4; i++) p.rect(17 - i, base - 25 - i, 8 + i * 2, 1, '#d9dedc');
  for (const x of [31, 37]) {
    p.rect(x, base - 9, 6, 9, '#e6dcc0');
    p.rect(x, base - 9, 6, 1, '#fff6dd');
    p.rect(x + 1, base - 5, 4, 2, '#b0563f');
  }
  p.specks(4, base - 30, w - 8, 30, ['#fff6e2'], 60, 4, 0.55);
  shineAt(s, 13, base - 28, 28, 12, '#fff0c8');
  board(p, 8, base - 47, ['FRESH FLOUR'], '#efe3c4', '#7a2f2a');
};

const hostel: Ground = (s, _w, base) => {
  door(s, 26, base, PAINTS.blue);
  board(s.day, 3, base - 47, ['ROOMS FOR BOYS'], '#2f4f7a', '#ffffff');
  painted(s.day, 38, base - 28, ['QUIET', 'PLEASE'], '#efe3c4');
  poster(s.day, 2, base - 27, '#e6c95a', 'EXAM');
};

const soda: Ground = (s, w, base) => {
  const { day: p } = s;
  shop(s, 6, base - 32, 30, 32, '#2b3330');
  shelf(p, 8, base - 21, 26, ['#e0722f', '#5fae5a', '#d84a3a', '#e6c95a']);
  p.box(4, base - 11, 34, 11, '#a03a34', '#d8746a', '#6b2420');
  p.text(12, base - 8, 'SODA', '#ffe9b8');
  shineAt(s, 8, base - 28, 26, 15, '#ffe0a0');
  painted(p, 42, base - 38, ['THANK', 'YOU', 'COME', 'AGAIN'], '#efe3c4');
  p.rect(w - 1, base - 44, 1, 44, INK);
};

const [I, M, F] = [90, 456, 742];

/** Along the inner lane, from his own gate to the barber's corner. */
export const INNER_HOUSES: readonly House[] = [
  { x: I, w: 60, wash: 'sea', seed: 3, floors: ['windows', 'balcony'], ground: aman, holes: [[8, 62, 9, 7], [50, 48, 6, 5], [38, 88, 8, 4], [6, 10, 5, 4]], wet: 19 },
  { x: I + 64, w: 76, wash: 'rose', seed: 8, floors: ['balcony', 'windows'], ground: tailor, holes: [[70, 58, 6, 6], [6, 90, 5, 4]] },
  { x: I + 144, w: 60, wash: 'lilac', seed: 5, floors: ['balcony', 'balcony'], ground: parlour, holes: [[4, 12, 5, 5]] },
  { x: I + 208, w: 50, wash: 'ochre', seed: 12, floors: ['raw', 'balcony'], ground: ashok, holes: [[44, 50, 6, 6]] },
  { x: I + 260, w: 52, wash: 'leaf', seed: 17, floors: ['raw', 'windows'], ground: alok, holes: [[5, 52, 5, 7]] },
  { x: I + 316, w: 50, wash: 'indigo', seed: 21, floors: ['stairs', 'windows'], ground: corner, holes: [[44, 56, 7, 5], [22, 88, 6, 4]] },
];

export const MIDDLE_HOUSES: readonly House[] = [
  { x: M, w: 38, wash: 'cement', seed: 4, floors: ['raw', 'stairs', 'windows'], ground: phones },
  { x: M + 42, w: 54, wash: 'cream', seed: 9, floors: ['balcony', 'windows'], ground: kanta, holes: [[48, 14, 6, 5]] },
  { x: M + 100, w: 52, wash: 'rose', seed: 14, floors: ['windows', 'balcony', 'windows'], ground: shrine, holes: [[6, 84, 6, 5]] },
  { x: M + 156, w: 24, wash: 'sea', seed: 6, floors: ['windows', 'windows'], ground: (s, _w, base) => window(s, 7, base - 30, 10, 12, { base: '#5d9896', light: '#86bdb4', dark: '#3d6e6f' }, 31) },
  { x: M + 180, w: 56, wash: 'ochre', seed: 23, floors: ['balcony', 'windows', 'balcony'], ground: pinky, holes: [[52, 60, 6, 6]] },
  { x: M + 240, w: 46, wash: 'leaf', seed: 28, floors: ['raw', 'windows'], ground: lastDoor, holes: [[42, 16, 5, 6]] },
];

export const FRONT_HOUSES: readonly House[] = [
  { x: F, w: 60, wash: 'cement', seed: 31, floors: ['windows', 'balcony'], ground: scrap, holes: [[54, 56, 5, 5]] },
  { x: F + 64, w: 56, wash: 'cream', seed: 35, floors: ['stairs', 'windows'], ground: mill },
  { x: F + 124, w: 66, wash: 'indigo', seed: 39, floors: ['raw', 'balcony', 'windows'], ground: hostel, holes: [[8, 86, 7, 5]] },
  { x: F + 194, w: 64, wash: 'lilac', seed: 44, floors: ['balcony', 'windows'], ground: soda, holes: [[56, 52, 6, 7]] },
];
