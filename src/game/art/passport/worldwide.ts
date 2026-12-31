import { COUNTRIES, type Country } from '../../life/papers.ts';
import { INK, label, title, type Piece, type PieceSet } from '../landmarks/kit.ts';
import { mix } from '../figure/solid.ts';
import { Pix } from '../pix.ts';
import { stamp } from './hall.ts';
import { DESKS, ROOM } from './plan.ts';

const WALL = '#e6e2d6';
const TEAL = '#1f3d4a';

const sky = (p: Pix, x: number, y: number, w: number, h: number, top: string, low: string): void => {
  for (let j = 0; j < h; j++) p.rect(x, y + j, w, 1, mix(top, low, j / h));
};

/** A picture of each place as the place would like to be seen. 48 by 44. */
export const POSTERS: Record<Country, (p: Pix, x: number, y: number) => void> = {
  emirates: (p, x, y) => {
    sky(p, x, y, 48, 44, '#f0a860', '#fbe2b0');
    for (const [dx, w, h] of [[4, 6, 12], [11, 5, 18], [30, 6, 15], [37, 7, 10]] as const) p.rect(x + dx, y + 36 - h, w, h, '#b57a5a');
    for (let i = 0; i < 30; i++) p.rect(x + 23 - (i >> 3), y + 6 + i, 1 + (i >> 2), 1, i % 5 ? '#8a5a4c' : '#a8705a');
    p.rect(x + 23, y + 2, 1, 5, '#8a5a4c');
    p.oval(x + 8, y + 44, 22, 7, '#e0b070');
    p.oval(x + 38, y + 45, 20, 9, '#d09a58');
  },
  singapore: (p, x, y) => {
    sky(p, x, y, 48, 44, '#7fc4dc', '#d8f0ee');
    for (const dx of [6, 18, 30]) p.rect(x + dx, y + 12, 7, 22, '#8fa3b0');
    p.rect(x + 3, y + 9, 40, 3, '#5f7484');
    p.rect(x + 1, y + 10, 4, 2, '#5f7484');
    p.rect(x, y + 34, 48, 10, '#4f9fb0');
    p.oval(x + 39, y + 28, 5, 5, '#f4f1e4');
    p.rect(x + 36, y + 30, 7, 9, '#e2ddc8');
    for (let i = 0; i < 7; i++) p.dot(x + 33 - i, y + 29 + i * i / 6, '#ffffff');
  },
  japan: (p, x, y) => {
    sky(p, x, y, 48, 44, '#9fc4e0', '#f7dce0');
    p.oval(x + 38, y + 10, 5, 5, '#e0483f');
    for (let i = 0; i < 24; i++) p.rect(x + 24 - 3 - i * 0.85, y + 13 + i, 6 + i * 1.7, 1, i < 8 ? '#ffffff' : '#5f78a0');
    p.rect(x, y + 37, 48, 7, '#6a9a68');
    p.line(x, y + 4, x + 19, y + 9, '#6a4a3c');
    for (const [dx, dy] of [[3, 3], [7, 7], [11, 5], [15, 9], [18, 7], [5, 9]]) p.oval(x + dx, y + dy, 2, 2, '#f4a8bc');
  },
  switzerland: (p, x, y) => {
    sky(p, x, y, 48, 44, '#5f9fd0', '#cfe8f4');
    for (let i = 0; i < 28; i++) {
      p.rect(x + 26 - i * 0.5, y + 6 + i, i * 0.95 + 2, 1, i < 14 ? '#ffffff' : '#a9bccb');
      p.rect(x + 26 + i * 0.12, y + 6 + i, i * 0.34 + 1, 1, '#8296a8');
    }
    p.oval(x + 12, y + 44, 26, 12, '#5f9a50');
    p.oval(x + 40, y + 46, 18, 12, '#4f8a48');
    p.rect(x + 8, y + 32, 9, 5, '#8a5a3a');
    p.rect(x + 7, y + 30, 11, 2, '#c43c33');
  },
  britain: (p, x, y) => {
    sky(p, x, y, 48, 44, '#8f9aa8', '#c9ced4');
    p.rect(x + 28, y + 6, 9, 32, '#b58f5a');
    p.rect(x + 27, y + 9, 11, 10, '#cfa96c');
    p.oval(x + 32, y + 14, 3, 3, '#f7f0d8');
    p.rect(x + 32, y + 11, 1, 4, INK);
    p.rect(x + 31, y + 1, 3, 6, '#5f7a6a');
    p.rect(x, y + 28, 28, 10, '#a08050');
    p.rect(x, y + 38, 48, 6, '#5f7484');
    p.rect(x + 5, y + 30, 17, 9, '#c43c33');
    for (const dx of [7, 12, 17]) p.rect(x + dx, y + 31, 3, 3, '#f7e6b0');
    for (let i = 0; i < 16; i++) p.rect(x + (i * 13) % 47, y + (i * 7) % 26, 1, 3, '#eef2f6', 0.7);
  },
};

const CAPTIONS: Record<Country, string> = { emirates: 'EMIRATES', singapore: 'SINGAPORE', japan: 'JAPAN', switzerland: 'SWISS', britain: 'BRITAIN' };

/** Hours between here and each of the four walls between five posters. */
const CLOCKS = [{ x: 206, hour: 2 }, { x: 318, hour: 6 }, { x: 430, hour: 10 }, { x: 542, hour: 4 }] as const;

function clock(p: Pix, x: number, hour: number): void {
  p.oval(x, 40, 8, 8, '#8f7a4a');
  p.oval(x, 40, 7, 7, '#fbf8ee');
  for (const [dx, dy] of [[0, -6], [6, 0], [0, 6], [-6, 0]] as const) p.dot(x + dx, 40 + dy, INK);
  const turn = hour / 12 * Math.PI * 2;
  p.line(x, 40, x + Math.round(Math.sin(turn) * 3.4), 40 - Math.round(Math.cos(turn) * 3.4), INK);
  p.line(x, 40, x, 35, '#a8322b');
  p.rect(x - 7, 56, 14, 22, '#a08a5a');
  p.rect(x - 6, 57, 12, 20, '#fbf8ee');
  for (let i = 0; i < 5; i++) p.rect(x - 4, 60 + i * 3, i % 2 ? 6 : 8, 1, '#8f887a');
}

/** Every price in the room, in figures, where everybody can read them. */
function prices(p: Pix, x: number, y: number): void {
  p.rect(x, y, 38, 46, '#8f7a4a');
  p.rect(x + 1, y + 1, 36, 44, TEAL);
  label(p, x + 19, y + 4, 'PRICES', '#f7e6b0');
  for (let i = 0; i < 5; i++) {
    p.rect(x + 4, y + 13 + i * 6, 14, 2, '#cfe4ea');
    p.rect(x + 26, y + 13 + i * 6, [7, 5, 4, 8, 8][i], 2, '#f7e6b0');
  }
}

/** A woven compass in the middle of the carpet, for people who have not decided yet. */
function compass(p: Pix, x: number, y: number): void {
  p.oval(x, y, 46, 24, '#c9a24a', 0.45);
  p.oval(x, y, 44, 22, '#4a3c5a');
  p.oval(x, y, 34, 16, '#c9a24a', 0.3);
  p.oval(x, y, 32, 15, '#54466a');
  for (let i = 0; i < 20; i++) {
    const wide = 4 * (1 - i / 20);
    p.rect(x - wide, y - i, wide * 2 + 1, 1, '#d8b866', 0.8);
    p.rect(x - wide, y + i, wide * 2 + 1, 1, '#a8863c', 0.8);
  }
  for (let i = 0; i < 40; i++) {
    const tall = 3 * (1 - i / 40);
    p.rect(x - i, y - tall, 1, tall * 2 + 1, '#a8863c', 0.8);
    p.rect(x + i, y - tall, 1, tall * 2 + 1, '#d8b866', 0.8);
  }
}

/** Carpet, soft light, and a price list. Nobody hints at anything. It is unnerving. */
export function paintWorldwide(): Pix {
  const p = new Pix(ROOM.w, ROOM.h);
  p.rect(0, 0, ROOM.w, ROOM.h, INK);
  p.rect(4, 0, ROOM.w - 8, 108, WALL);
  p.rect(4, 0, ROOM.w - 8, 14, TEAL);
  title(p, 340, 2, 'WORLDWIDE VISAS', '#ffffff');
  p.rect(4, 100, ROOM.w - 8, 8, '#c9c2ae');
  p.rect(4, 100, ROOM.w - 8, 1, '#ffffff');
  p.rect(4, 108, ROOM.w - 8, 182, '#5a4a6a');
  for (let y = 108; y < 290; y += 6) for (let x = 4 + (y / 6 % 2) * 6; x < ROOM.w - 4; x += 12) p.rect(x, y, 5, 3, '#64547a');
  for (let i = 0; i < 7; i++) p.rect(4, 108 + i, ROOM.w - 8, 1, INK, 0.28 - i * 0.04);
  p.rect(0, 290, ROOM.w, 10, TEAL);
  p.rect(90, 176, 570, 3, '#c9a24a', 0.5);
  p.rect(90, 268, 570, 3, '#c9a24a', 0.5);
  compass(p, 448, 224);
  prices(p, 74, 42);
  for (const { x, hour } of CLOCKS) clock(p, x, hour);
  p.rect(26, 54, 38, 56, '#2c3a40');
  p.rect(28, 56, 34, 54, '#cfe4ea');
  p.rect(44, 56, 2, 54, '#2c3a40');
  for (const [i, id] of COUNTRIES.entries()) {
    const { x } = DESKS[i];
    p.rect(x - 27, 26, 54, 60, '#a08a5a');
    p.rect(x - 26, 27, 52, 58, '#fbf8ee');
    const poster = new Pix(48, 44);
    POSTERS[id](poster, 0, 0);
    stamp(p, poster, x - 24, 29);
    label(p, x, 76, CAPTIONS[id], TEAL);
    for (let r = 0; r < 12; r++) p.rect(x - 34 + r, 14 + r, 68 - r * 2, 1, '#fff6d0', 0.16);
  }
  return p;
}

const desk: Piece = {
  w: 60, h: 32, shade: 56,
  draw: p => {
    p.rect(0, 8, 60, 4, '#f7f5ee');
    p.rect(0, 8, 60, 1, '#ffffff');
    p.rect(3, 12, 54, 19, '#c9c2ae');
    p.rect(3, 12, 54, 1, '#8f887a');
    p.rect(3, 26, 54, 5, TEAL);
    p.box(36, 0, 14, 9, '#2c3a40', '#5a6d76', '#1a2429');
    p.rect(10, 6, 13, 2, '#ffffff');
    p.rect(26, 4, 3, 4, '#c43c33');
  },
};
const sofa: Piece = {
  w: 56, h: 24, shade: 54,
  draw: p => {
    p.rect(2, 0, 52, 14, '#3f7a80');
    p.rect(2, 0, 52, 1, '#6fa8ac');
    p.rect(0, 5, 6, 17, '#35686e');
    p.rect(50, 5, 6, 17, '#2a545a');
    p.rect(6, 12, 44, 7, '#4f8f94');
    p.rect(27, 12, 1, 7, '#35686e');
    p.rect(6, 19, 44, 3, '#2a545a');
  },
};
const biscuit: Piece = {
  w: 24, h: 18, shade: 20,
  draw: p => {
    p.rect(0, 6, 24, 3, '#f7f5ee');
    p.rect(11, 9, 2, 8, '#8f887a');
    p.oval(12, 5, 7, 2, '#ffffff');
    p.oval(12, 4, 2, 1, '#c98f4a');
  },
};
const plant: Piece = {
  w: 26, h: 40, shade: 16,
  draw: p => {
    for (const [dx, dy, r] of [[13, 10, 7], [7, 16, 6], [19, 16, 6], [13, 20, 8]] as const) p.oval(dx, dy, r, r - 1, '#3f7a4c');
    for (const [dx, dy] of [[11, 6], [6, 13], [18, 13], [12, 17], [15, 9]] as const) p.oval(dx, dy, 3, 2, '#6aa862');
    p.rect(12, 24, 2, 5, '#5b3a26');
    p.rect(6, 28, 14, 11, '#f7f5ee');
    p.rect(6, 28, 14, 2, '#ffffff');
    p.rect(17, 30, 3, 9, '#c9c2ae');
  },
};
const globe: Piece = {
  w: 26, h: 36, shade: 18,
  draw: p => {
    p.oval(13, 12, 12, 12, '#8f7a4a');
    p.oval(13, 12, 10, 10, '#4f9fb0');
    for (const [dx, dy, a, b] of [[10, 8, 4, 3], [17, 12, 3, 4], [9, 16, 3, 3], [15, 5, 3, 1]] as const) p.oval(dx, dy, a, b, '#6a9a58');
    p.oval(9, 7, 2, 2, '#ffffff', 0.5);
    p.rect(12, 24, 2, 7, '#8f7a4a');
    p.rect(6, 31, 14, 4, '#6a5a34');
    p.rect(6, 31, 14, 1, '#b59a5a');
  },
};
/** Two brass posts and a rope for a line that never forms. */
const rope: Piece = {
  w: 44, h: 22, shade: 40,
  draw: p => {
    for (const x of [1, 39]) {
      p.rect(x + 1, 2, 2, 18, '#c9a24a');
      p.rect(x, 0, 4, 3, '#f0d080');
      p.rect(x - 1, 19, 6, 2, '#8f7a4a');
    }
    for (let i = 0; i < 35; i++) p.rect(4 + i, 4 + Math.round(Math.sin(i / 34 * Math.PI) * 5), 1, 2, '#a8322b');
  },
};
export const worldwidePieces = { 'w-plant': plant, 'w-globe': globe, 'w-rope': rope, 'w-desk': desk, 'w-sofa': sofa, 'w-biscuit': biscuit } satisfies PieceSet;
