import { mix } from '../figure/solid.ts';
import type { Pix, Sprite } from '../pix.ts';
import { INK } from '../landmarks/kit.ts';

/** Edge of one square of a suitcase. */
export const CELL = 14;

type Draw = (p: Pix) => void;
const light = (color: string): string => mix(color, '#ffffff', 0.35);
const dark = (color: string): string => mix(color, '#1d1719', 0.35);

/** One shirt in a row of folded ones, collar up. */
function shirt(p: Pix, x: number, y: number, color: string, stripe?: string): void {
  p.box(x, y, 19, 24, color, light(color), dark(color));
  if (stripe) for (let i = 2; i < 19; i += 4) p.rect(x + i, y + 1, 1, 22, stripe);
  p.rect(x + 4, y + 1, 11, 4, light(color));
  p.rect(x + 8, y + 2, 3, 3, dark(color));
  p.rect(x + 9, y + 5, 1, 18, dark(color), 0.6);
  for (const dy of [8, 13, 18]) p.dot(x + 9, y + dy, '#f7f1de');
}

function shirts(p: Pix): void {
  shirt(p, 1, 3, '#d9e4ea', '#8fb0cc');
  shirt(p, 21, 3, '#3f7f9a');
  p.rect(1, 1, 38, 2, '#d8a23c');
  p.rect(2, 26, 38, 1, '#a34a3a');
}

function jeans(p: Pix): void {
  p.box(1, 1, 40, 13, '#3d5478', '#5f7ba6', '#28374f');
  p.box(1, 14, 26, 13, '#8a7a58', '#a99a76', '#5f5239');
  p.rect(1, 1, 5, 13, '#4c678f');
  for (const x of [9, 22, 34]) p.rect(x, 2, 2, 4, '#c08a4a');
  p.rect(12, 8, 8, 1, '#c08a4a');
  p.rect(7, 18, 18, 1, '#6b5d42');
}

function jacket(p: Pix): void {
  const red = '#b5472f';
  for (let row = 0; row < 3; row++) p.box(1, 1 + row * 9, 40, 9, red, '#d96a48', '#7f2e20');
  p.box(1, 28, 12, 13, red, '#d96a48', '#7f2e20');
  p.box(29, 28, 12, 13, red, '#d96a48', '#7f2e20');
  p.rect(20, 3, 2, 24, '#f0c04a');
  p.rect(14, 1, 14, 5, '#5f2318');
  p.rect(5, 12, 7, 1, '#5f2318');
  p.rect(30, 12, 7, 1, '#5f2318');
}

function shoes(p: Pix): void {
  for (const x of [2, 15]) {
    p.oval(x + 5, 7, 5, 6, '#4a2f22');
    p.rect(x, 9, 11, 14, '#4a2f22');
    p.oval(x + 5, 22, 5, 4, '#35211a');
    p.oval(x + 5, 21, 3, 3, '#1d1719');
    p.rect(x + 2, 3, 4, 2, '#8a5f45');
    for (const dy of [9, 12, 15]) p.rect(x + 3, dy, 5, 1, '#d9c9a8');
  }
}

function wash(p: Pix): void {
  p.box(1, 3, 26, 10, '#5fa39a', '#93cec4', '#376a63');
  p.rect(2, 5, 24, 1, '#f7f1de');
  p.rect(22, 4, 3, 3, '#f0c04a');
  p.oval(9, 10, 2, 2, '#f7f1de');
  p.rect(18, 0, 2, 4, '#e88fa0');
}

function papers(p: Pix): void {
  p.box(9, 1, 18, 12, '#f1ead6', '#ffffff', '#b9ad8c');
  for (const y of [4, 6, 8, 10]) p.rect(16, y, 9, 1, '#8c8674');
  p.box(1, 1, 12, 12, '#24386a', '#40598f', '#152245');
  p.oval(7, 6, 2, 2, '#e2b84c');
  p.rect(4, 10, 6, 1, '#e2b84c');
}

function bank(p: Pix): void {
  p.box(1, 1, 12, 26, '#2b3036', '#59626b', '#14171a');
  for (let i = 0; i < 4; i++) p.rect(4, 5 + i * 3, 6, 2, i < 3 ? '#6fcf6a' : '#3f474e');
  p.rect(5, 24, 4, 2, '#aeb6ba');
}

function camera(p: Pix): void {
  p.box(1, 4, 26, 11, '#2b2d33', '#5b5f69', '#15161a');
  p.rect(16, 1, 7, 3, '#4a4d55');
  p.rect(3, 2, 4, 2, '#c43c33');
  p.oval(8, 16, 7, 7, '#17181c');
  p.oval(8, 16, 5, 5, '#3a5f86');
  p.oval(6, 14, 1, 1, '#d7ecff');
  p.rect(20, 7, 5, 4, '#8a5f45');
}

function pickle(p: Pix): void {
  p.box(3, 7, 22, 20, '#c9772a', '#eab45a', '#7f4216');
  p.specks(4, 9, 20, 16, ['#8a3a18', '#e8b23c', '#5c7a2c', '#a8322b'], 60, 4);
  p.rect(4, 8, 2, 17, '#ffe6b0', 0.6);
  p.box(4, 1, 20, 6, '#a8322b', '#d9614f', '#6d1d19');
  p.rect(7, 13, 14, 9, '#f7f1de');
  p.text(8, 15, 'MUM', '#a8322b');
}

function cooker(p: Pix): void {
  p.box(1, 9, 41, 31, '#b9c1c4', '#eef2f3', '#6f787d');
  p.rect(4, 11, 4, 26, '#eef2f3', 0.8);
  p.rect(36, 11, 4, 27, '#8d979b');
  p.box(3, 2, 37, 8, '#d3d9db', '#ffffff', '#7d868a');
  p.rect(18, 0, 6, 4, '#23262a');
  p.box(41, 15, 15, 7, '#23262a', '#50565c', '#121416');
  p.rect(52, 17, 2, 3, '#aeb6ba');
  p.oval(20, 27, 7, 5, '#a3acb0');
  p.rect(1, 33, 41, 1, '#8d979b');
}

function bat(p: Pix): void {
  p.box(28, 1, 69, 12, '#d9b878', '#f1d9a2', '#a07f45');
  p.rect(28, 6, 69, 1, '#c09c5c');
  p.rect(60, 3, 24, 7, '#a8322b');
  p.text(63, 4, 'SIX', '#f7f1de');
  p.rect(23, 3, 5, 8, '#c09c5c');
  p.box(1, 5, 23, 4, '#23262a', '#50565c', '#121416');
  for (let i = 3; i < 23; i += 3) p.rect(i, 5, 1, 4, '#4f8f6a');
}

function sweets(p: Pix): void {
  p.box(1, 1, 40, 26, '#e6893a', '#f7b56a', '#a3571c');
  p.rect(4, 4, 34, 20, '#f7e9c0');
  for (let i = 0; i < 10; i++) p.oval(8 + (i % 5) * 7, i < 5 ? 9 : 18, 2, 2, ['#e8b23c', '#d97a6a', '#f7f7f0', '#7fae5c'][i % 4]);
  p.rect(19, 1, 3, 26, '#a8322b');
  p.rect(1, 13, 40, 2, '#a8322b');
}

function noodles(p: Pix): void {
  for (const [x, y] of [[1, 1], [14, 1], [1, 14], [14, 14]] as const) {
    p.box(x, y, 13, 13, '#f0c02e', '#ffe27a', '#b3861a');
    p.rect(x + 2, y + 3, 9, 4, '#c43c33');
    p.rect(x + 3, y + 9, 7, 1, '#8a5f1a');
  }
}

function umbrella(p: Pix): void {
  for (let i = 0; i < 50; i++) p.rect(4 + i, 7 - Math.min(5, i / 8), 1, Math.min(5, i / 8) * 2 + 1, i % 9 < 1 ? '#17181c' : '#33363f');
  p.rect(5, 6, 46, 1, '#6a6f7c');
  p.rect(1, 7, 4, 1, '#aeb6ba');
  p.box(53, 5, 12, 5, '#8a5f45', '#b98a68', '#55372a');
  p.rect(63, 5, 3, 7, '#8a5f45');
}

function sparklers(p: Pix): void {
  p.box(1, 3, 32, 9, '#6a3a8a', '#9a6ab8', '#42225a');
  for (let i = 0; i < 6; i++) p.dot(5 + i * 5, 5 + (i * 3) % 5, '#f0c04a');
  for (const y of [4, 7, 10]) {
    p.rect(33, y, 8, 1, '#aeb6ba');
    p.rect(30, y, 4, 1, '#5d5046');
  }
}

function book(p: Pix): void {
  p.box(1, 1, 12, 26, '#2f7f8a', '#5fb0ba', '#1a4c54');
  p.rect(1, 1, 2, 26, '#1a4c54');
  p.rect(5, 5, 6, 5, '#f0c04a');
  p.oval(8, 17, 2, 2, '#f7f1de');
  p.rect(12, 2, 1, 24, '#f1ead6');
}

const drawn = (w: number, h: number, draw: Draw): Sprite => ({ w: w * CELL, h: h * CELL, outline: true, draw });

/** Everything on the floor of his room, by its id in packing.ts, as it stands. */
export const thingSprites: Record<string, Sprite> = {
  shirts: drawn(3, 2, shirts), jeans: drawn(3, 2, jeans), jacket: drawn(3, 3, jacket), shoes: drawn(2, 2, shoes), wash: drawn(2, 1, wash),
  papers: drawn(2, 1, papers), bank: drawn(1, 2, bank), camera: drawn(2, 2, camera), pickle: drawn(2, 2, pickle), cooker: drawn(4, 3, cooker), bat: drawn(7, 1, bat),
  sweets: drawn(3, 2, sweets), noodles: drawn(2, 2, noodles), umbrella: drawn(5, 1, umbrella), sparklers: drawn(3, 1, sparklers), book: drawn(1, 2, book),
};

// --- And what comes out of his pockets ---

export const pocketSprites: Record<string, Sprite> = {
  belt: { w: 34, h: 16, outline: true, draw: p => {
    for (let r = 0; r < 3; r++) p.oval(15, 8, 13 - r * 4, 6 - r * 2, r % 2 ? '#8a6040' : '#4a2f22');
    p.box(26, 5, 7, 7, '#d8a23c', '#f7dc8a', '#8a6420');
  } },
  phone: { w: 14, h: 24, outline: true, draw: p => {
    p.box(1, 1, 12, 22, '#23262e', '#5b616b', '#121418');
    p.rect(2, 3, 10, 16, '#7fc0d0');
    p.rect(4, 6, 6, 2, '#f7f1de');
  } },
  coins: { w: 24, h: 16, outline: true, draw: p => {
    for (const [x, y, c] of [[6, 9, '#d8a23c'], [13, 6, '#c3cad0'], [17, 10, '#d8a23c'], [11, 11, '#c3cad0']] as const) {
      p.oval(x, y, 4, 3, c);
      p.oval(x, y, 2, 1, dark(c));
    }
  } },
  keys: { w: 26, h: 20, outline: true, draw: p => {
    p.oval(7, 7, 5, 5, '#c3cad0');
    p.clear(5, 5, 5, 5);
    for (const [x, y] of [[11, 8], [8, 13]] as const) {
      p.rect(x, y, 13, 3, '#d8a23c');
      p.rect(x + 9, y + 3, 2, 2, '#d8a23c');
    }
  } },
  watch: { w: 12, h: 30, outline: true, draw: p => {
    p.rect(3, 1, 6, 28, '#6b4632');
    p.oval(6, 14, 5, 5, '#d8a23c');
    p.oval(6, 14, 3, 3, '#f7f1de');
    p.rect(6, 12, 1, 3, INK);
  } },
  bottle: { w: 14, h: 32, outline: true, draw: p => {
    p.rect(4, 1, 6, 4, '#3f7fb0');
    p.box(2, 6, 10, 25, '#bfe3ee', '#f3fbff', '#7fb0c4');
    p.rect(2, 14, 10, 7, '#3f7fb0');
  } },
};
