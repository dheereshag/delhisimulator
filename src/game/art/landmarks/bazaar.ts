import type { Pix } from '../pix.ts';
import { bulbs, INK, label, shine, type Piece, type PieceSet } from './kit.ts';

/** Six days a week it is only the idea of a market. */
const frame: Piece = {
  w: 46, h: 46, solid: [[-22, -5, 4, 5], [18, -5, 4, 5]],
  draw: (p) => {
    for (const x of [2, 41]) {
      p.rect(x, 6, 2, 39, '#c9a26a');
      p.rect(x + 1, 6, 1, 39, '#8f6f40');
    }
    for (const [x, y] of [[7, 1], [37, 1]]) p.rect(x, y, 1, 24, '#8f6f40');
    p.rect(1, 7, 44, 2, '#c9a26a');
    p.rect(6, 1, 33, 1, '#8f6f40');
    p.line(2, 7, 7, 1, '#8f6f40');
    p.line(42, 7, 38, 1, '#8f6f40');
    p.rect(2, 26, 42, 1, '#8f6f40');
    for (const x of [3, 42]) p.rect(x - 1, 7, 3, 2, '#5b4736');
    p.rect(14, 38, 17, 7, '#2f6fa8');
    p.rect(14, 38, 17, 1, '#8fc0e6');
    p.rect(20, 38, 1, 7, '#e8d9a8');
  },
};

function sundayStall(cloth: readonly [string, string], goods: (p: Pix) => void): Piece {
  return {
    w: 50, h: 54, outline: true, shade: 46, solid: [[-22, -14, 44, 14]], lamps: [{ x: 0, y: -28, scale: 0.42 }],
    draw: (p) => {
      p.rect(3, 10, 44, 28, '#4a3530');
      for (const x of [2, 46]) p.rect(x, 8, 2, 45, '#c9a26a');
      for (let i = 0; i < 48; i += 8) p.rect(1 + i, 1, 8, 9, (i / 8) % 2 ? cloth[1] : cloth[0]);
      p.rect(1, 1, 48, 1, '#ffffff', 0.4);
      p.rect(1, 9, 48, 1, INK, 0.35);
      p.box(3, 37, 44, 15, '#a87048', '#d9a874', '#5d3d28');
      goods(p);
    },
    lit: (p) => shine(p, bulbs(4, 11, 46, 11, 0)),
  };
}

const COTTON = ['#e84a7a', '#f0c04a', '#3fa8a0', '#8a5ac0', '#e8722e', '#efe6cf', '#4a7bd8', '#7fb84a'];

const clothes = sundayStall(['#d2453a', '#f0c04a'], (p) => {
  for (let i = 0; i < 7; i++) {
    const x = 5 + i * 6;
    p.rect(x, 12, 5, 12, COTTON[i]);
    p.rect(x + 2, 11, 1, 1, '#c9ced0');
    p.rect(x, 21, 5, 1, COTTON[(i + 3) % 8]);
    p.rect(x + 4, 13, 1, 11, INK, 0.2);
  }
  for (let i = 0; i < 6; i++) for (let r = 0; r < 4; r++) p.box(4 + i * 7, 34 - r * 3 + (i % 2), 7, 3, COTTON[(i * 3 + r) % 8], '#ffffff', INK);
  p.rect(6, 42, 38, 8, '#fff1cf');
  label(p, 25, 44, 'ALL 200', '#c8342c');
});

const toys = sundayStall(['#3fa8c8', '#fff0c8'], (p) => {
  for (const [i, x] of [7, 15, 22, 31, 40].entries()) {
    p.rect(x, 18, 1, 12, '#c9ced0');
    p.oval(x, 15 + i % 2 * 2, 4, 4, COTTON[(i * 2) % 8]);
    p.dot(x - 2, 13 + i % 2 * 2, '#ffffff');
  }
  p.rect(5, 31, 9, 6, '#e8722e');
  p.oval(7, 36, 1, 1, INK);
  p.oval(12, 36, 1, 1, INK);
  p.oval(21, 33, 4, 4, '#8d5a34');
  p.oval(18, 29, 1, 1, '#8d5a34');
  p.oval(24, 29, 1, 1, '#8d5a34');
  p.dot(20, 32, INK);
  p.dot(23, 32, INK);
  for (let i = 0; i < 4; i++) p.line(35, 32, 35 + [5, 0, -5, 0][i], 32 + [0, 5, 0, -5][i], COTTON[i]);
  p.rect(34, 32, 1, 6, '#8d6244');
  p.rect(6, 42, 38, 8, '#ffe27a');
  label(p, 25, 44, 'TOYS', '#2f5a9a');
});

const bangles = sundayStall(['#e84a7a', '#ffd6e4'], (p) => {
  for (let r = 0; r < 3; r++) {
    p.rect(5, 14 + r * 7, 40, 2, '#c9a26a');
    for (let x = 6; x < 44; x += 2) p.rect(x, 12 + r * 7, 1, 6, COTTON[((x >> 2) + r * 2) % 8]);
  }
  for (let i = 0; i < 7; i++) {
    p.oval(8 + i * 6, 40, 2, 2, COTTON[i]);
    p.rect(7 + i * 6, 39, 3, 3, '#5d3d28');
  }
  p.rect(6, 44, 38, 7, '#fff1cf');
  label(p, 25, 45, 'BANGLES', '#c2266a');
});

const brass = sundayStall(['#e08a2a', '#7a2f22'], (p) => {
  for (const [x, y, r] of [[10, 33, 5], [22, 32, 6], [35, 33, 5]] as const) {
    p.oval(x, y, r, r - 1, '#d9a02c');
    p.oval(x - 1, y - 1, r - 2, r - 3, '#f3cc4e');
    p.dot(x - 2, y - 2, '#fff6cf');
    p.rect(x - 3, y - r - 1, 7, 2, '#a8741c');
  }
  for (const x of [9, 20, 31, 41]) {
    p.rect(x, 11, 1, 5, '#8d959c');
    p.oval(x, 18, 3, 2, '#e8b93a');
    p.dot(x - 1, 17, '#fff6cf');
  }
  p.rect(6, 42, 38, 8, '#4a1c15');
  label(p, 25, 44, 'BRASS', '#ffd06a');
});

/** Bedsheets on the ground, books on the bedsheets, bargains on nobody's terms but his. */
const books: Piece = {
  w: 48, h: 22,
  draw: (p) => {
    p.rect(1, 3, 46, 18, '#7a3550');
    p.rect(2, 4, 44, 16, '#a04a6a');
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
      p.rect(4 + i * 7, 5 + r * 5, 6, 4, COTTON[(i * 5 + r * 3) % 8]);
      p.rect(4 + i * 7, 5 + r * 5, 1, 4, INK, 0.35);
      p.rect(6 + i * 7, 6 + r * 5, 3, 1, '#ffffff', 0.7);
    }
  },
};

const footwear: Piece = {
  w: 48, h: 22,
  draw: (p) => {
    p.rect(1, 3, 46, 18, '#255f6a');
    p.rect(2, 4, 44, 16, '#3a8590');
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
      const [x, y, color] = [5 + i * 9, 6 + r * 5, ['#e0452f', '#1f2328', '#d9a02c', '#f1efe8', '#e84a7a'][(i + r * 2) % 5]];
      p.rect(x, y, 2, 4, color);
      p.rect(x + 3, y, 2, 4, color);
      p.dot(x, y + 1, '#ffffff', 0.5);
    }
  },
};

const board: Piece = {
  w: 74, h: 32, outline: true, solid: [[-34, -4, 6, 4], [28, -4, 6, 4]], shade: 0,
  draw: (p) => {
    for (const x of [4, 67]) p.rect(x, 12, 3, 19, '#c9a26a');
    p.box(1, 1, 72, 17, '#f0c04a', '#fff0b0', '#a5812f');
    label(p, 37, 4, 'SUNDAY BAZAAR', '#7a1f1b');
    label(p, 37, 11, 'FIXED PRICE ISH', '#2f5a9a');
  },
};

export const bazaar: PieceSet = { frame, clothes, toys, bangles, brass, books, footwear, 'bazaar-board': board };
