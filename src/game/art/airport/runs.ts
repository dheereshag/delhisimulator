import { INK, label, leaves } from '../landmarks/kit.ts';
import type { Pix, Sprite } from '../pix.ts';
import { chance } from '../gali/masonry.ts';

/** One stretch that follows itself. It is wider than most windows, and x of the course is x of the picture. */
export const STRETCH = { w: 640, h: 256, left: 110 } as const;
export const COURSE = { w: 420, from: 118, to: 302 } as const;

const at = (x: number): number => x + STRETCH.left;

function lampPost(p: Pix, x: number, y: number, way: 1 | -1): void {
  p.rect(x, y - 30, 2, 32, '#4a5054');
  p.rect(way > 0 ? x : x - 12, y - 30, 14, 2, '#6f787d');
  p.rect(x + way * 11, y - 29, 4, 2, '#ffe9a8');
}

/** The airport road at four in the morning. */
const road: Sprite = {
  w: STRETCH.w, h: STRETCH.h,
  draw: p => {
    p.rect(0, 0, STRETCH.w, STRETCH.h, '#6f7f56');
    p.specks(0, 0, STRETCH.w, STRETCH.h, ['#7f8f60', '#5f6f4a', '#8c8a62'], 1500, 12);
    const [from, to] = [at(COURSE.from), at(COURSE.to)];
    p.rect(from - 24, 0, to - from + 48, 256, '#a39c8c');
    for (let y = 0; y < 256; y += 16) for (const x of [from - 24, to + 8]) p.rect(x, y, 16, 1, '#8d8678');
    p.rect(from - 8, 0, to - from + 16, 256, '#53555e');
    p.specks(from - 6, 0, to - from + 12, 256, ['#5d5f68', '#494b53'], 900, 3);
    for (const x of [from - 8, to + 5]) for (let y = 0; y < 256; y += 16) p.rect(x, y, 3, 8, y % 32 ? '#e9e4d2' : '#23262e');
    for (let i = 1; i < 4; i++) for (let y = 4; y < 256; y += 32) p.rect(from + i * (to - from) / 4 - 1, y, 2, 16, '#e8e4d2');
    for (const [x, y, seed] of [[26, 40, 3], [66, 150, 5], [150, 96, 7], [120, 218, 9], [500, 60, 4], [560, 170, 8], [474, 204, 6], [604, 100, 2]] as const) {
      p.rect(x - 2, y, 5, 16, '#4a3a2c');
      leaves(p, x, y - 6, 24, 18, ['#2f4a2c', '#40603a', '#547a48', '#6a9056'], seed);
    }
    lampPost(p, from - 16, 120, 1);
    lampPost(p, to + 14, 246, -1);
  },
};

const SHOPS = ['PERFUME', 'WATCHES', 'BOOKS', 'SWEETS'] as const;

function shopfront(p: Pix, x: number, y: number, w: number, name: string, color: string): void {
  p.rect(x, y, w, 58, INK);
  p.rect(x + 1, y + 1, w - 2, 56, '#e9e2d0');
  p.rect(x + 1, y + 1, w - 2, 11, color);
  label(p, x + w / 2, y + 4, name, '#f7f1de');
  p.rect(x + 4, y + 16, w - 8, 36, '#8fb8bc');
  p.rect(x + 4, y + 16, w - 8, 2, '#c6e0e0');
  for (let i = 0; i < 7; i++) p.rect(x + 9 + i * 11, y + 38 - chance(i, x) * 10, 6, 12, ['#c9772a', '#a8322b', '#5f9bb0', '#d8a23c'][i % 4]);
}

/** The glass between two shops, with somebody else's plane behind it. */
function lookout(p: Pix, x: number, y: number): void {
  p.rect(x, y, 94, 58, INK);
  p.rect(x + 1, y + 1, 92, 56, '#9fc4d0');
  p.rect(x + 1, y + 36, 92, 21, '#7d8588');
  p.rect(x + 20, y + 24, 66, 9, '#f4f1ea');
  p.rect(x + 12, y + 26, 8, 6, '#f4f1ea');
  p.rect(x + 78, y + 10, 9, 15, '#1f6b57');
  for (let i = 0; i < 12; i++) p.rect(x + 26 + i * 4, y + 26, 2, 2, '#39485a');
  p.rect(x + 40, y + 31, 24, 4, '#c3cad0');
  p.rect(x + 34, y + 34, 2, 5, '#4a5054');
  p.rect(x + 66, y + 34, 2, 5, '#4a5054');
  for (const dx of [31, 62]) p.rect(x + dx, y, 2, 58, '#5d6569');
}

/** Two armchairs and something green that has given up on daylight. */
function corner(p: Pix, x: number, y: number): void {
  for (const dx of [6, 60]) {
    p.box(x + dx, y + 8, 26, 20, '#8a3a5a', '#b55f80', '#5a2038');
    p.rect(x + dx + 4, y + 14, 18, 10, '#a34f70');
  }
  p.rect(x + 42, y + 22, 9, 8, '#a5633d');
  leaves(p, x + 46, y + 14, 9, 10, ['#2f5a3c', '#40704a', '#54875a', '#77a56c'], 3);
}

function carpet(p: Pix, from: number, w: number): void {
  p.rect(from, 0, w, 256, '#4f6f78');
  for (let y = 0; y < 256; y += 32) for (let i = 0; i < w / 2; i++) {
    const down = Math.floor(i / 5);
    for (const x of [from + i, from + w - 1 - i]) p.rect(x, y + down, 1, 9, '#58808a');
  }
  p.specks(from, 0, w, 256, ['#5f8690', '#456269'], 700, 8);
  for (const x of [from, from + w - 3]) p.rect(x, 0, 3, 256, '#d8a23c');
}

/** A hall that was built by somebody who never had to change the gate. */
const hall: Sprite = {
  w: STRETCH.w, h: STRETCH.h,
  draw: p => {
    const [from, to] = [at(COURSE.from), at(COURSE.to)];
    for (let y = 0; y < 256; y += 32) for (let x = 0; x < STRETCH.w; x += 32) {
      p.rect(x, y, 32, 32, '#bcb8aa');
      p.rect(x, y, 31, 31, (x / 32 + y / 32) % 2 ? '#d6d3c7' : '#dedbd0');
      p.rect(x + 4, y + 3, 14, 1, '#efece2');
    }
    carpet(p, from, to - from);
    lookout(p, to + 18, 8);
    lookout(p, from - 112, 136);
    corner(p, from - 112, 78);
    corner(p, to + 18, 206);
    for (let i = 0; i < 4; i += 3) {
      shopfront(p, i % 2 ? to + 18 : from - 112, i ? 130 : 4, 94, SHOPS[i], ['#8a3a5a', '#24386a', '#1f6b57', '#b5572f'][i]);
    }
    for (const x of [from - 14, to + 10]) {
      p.rect(x, 0, 4, 256, '#8d979b');
      p.rect(x, 0, 1, 256, '#d7dde0');
    }
  },
};

export const stretches = { road, hall } as const;

// --- What is in the way ---

export const runSprites: Record<string, Sprite> = {
  hole: { w: 26, h: 14, draw: p => {
    p.oval(13, 7, 12, 6, '#3a3c44');
    p.oval(13, 8, 9, 4, '#23242a');
    p.rect(7, 9, 8, 1, '#5f7f96');
  } },
  barrier: { w: 44, h: 22, outline: true, draw: p => {
    p.rect(4, 6, 2, 15, '#8d979b');
    p.rect(38, 6, 2, 15, '#8d979b');
    for (let i = 0; i < 42; i++) p.rect(1 + i, 3, 1, 8, (i + 3) % 12 < 6 ? '#e6c02e' : '#23262e');
    p.rect(1, 15, 42, 3, '#e6c02e');
  } },
  cow: { w: 40, h: 28, outline: true, draw: p => {
    p.oval(18, 12, 14, 8, '#e9e2d2');
    p.oval(12, 9, 5, 4, '#a5835f');
    p.oval(24, 14, 4, 3, '#a5835f');
    p.oval(34, 8, 4, 5, '#e9e2d2');
    p.rect(30, 2, 2, 3, '#8d8678');
    p.rect(37, 2, 2, 3, '#8d8678');
    p.rect(33, 11, 5, 3, '#d9a48f');
    for (const x of [8, 13, 23, 28]) p.rect(x, 18, 3, 9, '#cfc6b2');
    p.rect(3, 8, 2, 11, '#cfc6b2');
  } },
  wet: { w: 18, h: 22, outline: true, draw: p => {
    for (let i = 0; i < 18; i++) p.rect(8 - i * 0.36, 2 + i, 2 + i * 0.72, 1, '#f0c02e');
    p.rect(7, 10, 4, 1, INK);
    p.rect(8, 7, 2, 6, INK);
  } },
  puddle: { w: 40, h: 16, draw: p => {
    p.oval(20, 8, 18, 6, '#9fc4cc', 0.7);
    p.oval(15, 6, 7, 2, '#e8f6f8', 0.8);
  } },
  carts: { w: 26, h: 60, outline: true, draw: p => {
    for (let i = 0; i < 5; i++) {
      p.rect(3, 4 + i * 11, 20, 3, '#aeb6ba');
      p.rect(3, 4 + i * 11, 2, 11, '#8d979b');
      p.rect(21, 4 + i * 11, 2, 11, '#8d979b');
      p.rect(6, 9 + i * 11, 14, 3, '#5d6569');
    }
    p.rect(2, 1, 22, 3, '#c43c33');
  } },
};
