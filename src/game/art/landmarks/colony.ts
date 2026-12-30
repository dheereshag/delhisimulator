import type { Pix } from '../pix.ts';
import { board, INK, label, pot, title, type Piece, type PieceSet } from './kit.ts';

const PAINT = { base: '#e9dcc3', light: '#fbf3df', shade: '#c9b999', dark: '#94866c' };
const FLOOR = 33;
const TOP = 16;

/** Three floors of flats over a stilt car park. Aman walks past it slowly. */
const flats: Piece = {
  w: 196, h: 132, solid: [[-98, -26, 196, 26]], shade: 192,
  lamps: [{ x: 0, y: -16, scale: 0.75, tint: 0xffe0a0 }, { x: -60, y: -12, scale: 0.5, tint: 0xd8f0ff }, { x: 60, y: -12, scale: 0.5, tint: 0xd8f0ff }],
  draw: (p) => {
    rooftop(p);
    for (const x of [0, 114]) block(p, x, x ? '#3f8f8a' : '#d9713f');
    core(p);
    stilts(p);
  },
  lit: (p) => {
    for (const { x, y, seed } of BALCONIES) if (seed % 4) p.rect(x + 22, y + 5, 12, 17, seed % 3 ? '#ffd98a' : '#bfe4ff', 0.55);
    for (let f = 0; f < 3; f++) p.rect(90, TOP + 7 + f * FLOOR, 16, 18, '#fff0bd', 0.4);
    p.rect(84, 110, 28, 18, '#ffe7a8', 0.4);
  },
};

const BALCONIES = [0, 1, 2].flatMap(floor => [2, 42, 116, 156].map((x, i) => ({ x, y: TOP + 3 + floor * FLOOR, seed: floor * 4 + i * 5 + 1 })));

function rooftop(p: Pix): void {
  for (const x of [12, 30, 140, 158]) {
    p.rect(x, 3, 13, 12, '#25282d');
    p.rect(x + 2, 1, 9, 2, '#3b4047');
    p.rect(x + 2, 4, 1, 10, '#565d66');
    for (const y of [6, 10]) p.rect(x, y, 13, 1, '#363b42');
  }
  for (const x of [56, 178]) {
    p.box(x, 5, 14, 7, '#2f4a7a', '#8fb8dc', '#1f3355');
    for (let i = 3; i < 13; i += 4) p.rect(x + i, 5, 1, 7, '#8fb8dc');
    p.line(x + 3, 12, x + 1, 15, '#53595c');
  }
}

function block(p: Pix, x: number, accent: string): void {
  p.rect(x, TOP, 82, 132 - TOP, PAINT.base);
  p.rect(x, TOP, 82, 3, PAINT.light);
  p.rect(x + 78, TOP, 4, 132 - TOP, PAINT.shade);
  p.rect(x + 39, TOP, 3, FLOOR * 3 + 2, accent);
  p.rect(x + 41, TOP, 1, FLOOR * 3 + 2, INK, 0.25);
  for (const balcony of BALCONIES) if (balcony.x >= x && balcony.x < x + 82) flat(p, balcony.x, balcony.y, balcony.seed, accent);
}

/** A sliding door, a glass rail and the evidence of a life. */
function flat(p: Pix, x: number, y: number, seed: number, accent: string): void {
  p.rect(x + 1, y + 2, 35, 22, PAINT.dark);
  p.rect(x + 1, y + 2, 35, 3, INK, 0.35);
  p.box(x + 4, y + 7, 11, 9, '#4b6674', '#f3ead2', '#8f8374');
  p.rect(x + 5, y + 8, 3, 7, ['#c0564a', '#e0b13a', '#6fa58a'][seed % 3]);
  p.rect(x + 21, y + 5, 14, 19, '#f3ead2');
  p.rect(x + 22, y + 6, 6, 18, '#43606e');
  p.rect(x + 28, y + 6, 6, 18, '#56798a');
  p.line(x + 23, y + 17, x + 26, y + 8, '#9fc4cc');
  if (seed % 3 === 0) p.box(x + 4, y + 17, 12, 7, '#d5d7d2', '#f4f5f2', '#8a908e');
  if (seed % 3 === 1) pot(p, x + 5, y + 14, '#4f8245', '#f06a8a');
  if (seed % 3 === 2) for (const [i, cloth] of ['#4a7ba8', '#efe6cf', '#c0564a'].entries()) p.rect(x + 3 + i * 6, y + 12, 5, 8, cloth);
  p.rect(x, y + 17, 37, 9, '#a9d3d6', 0.42);
  p.rect(x, y + 16, 37, 1, '#f4f8f8');
  for (const dx of [0, 12, 24, 36]) p.rect(x + dx, y + 16, 1, 10, '#8d9a9f');
  p.box(x - 1, y + 26, 39, 4, PAINT.light, '#ffffff', accent);
}

function core(p: Pix): void {
  p.rect(82, 8, 32, 124, '#d5c4a4');
  p.rect(82, 8, 32, 3, PAINT.light);
  p.rect(82, 8, 2, 124, PAINT.shade);
  p.rect(111, 8, 3, 124, PAINT.dark);
  for (let f = 0; f < 3; f++) {
    p.box(89, TOP + 6 + f * FLOOR, 18, 20, '#5f8796', '#f3ead2', '#8f8374');
    p.line(91, TOP + 24 + f * FLOOR, 104, TOP + 8 + f * FLOOR, '#b8dbe0');
    p.rect(97, TOP + 6 + f * FLOOR, 1, 20, '#f3ead2');
  }
  p.rect(82, 106, 32, 26, '#5a4638');
  p.box(86, 109, 24, 22, '#8fb8c0', '#e8f4f4', '#54707a');
  p.rect(97, 109, 2, 22, '#e8f4f4');
  p.line(89, 128, 95, 112, '#d5ecee');
  p.box(74, 101, 48, 7, '#2f4a42', '#8fc0ac', '#1f332d');
}

function stilts(p: Pix): void {
  const y = TOP + FLOOR * 3;
  for (const x of [0, 114]) {
    p.rect(x + 2, y, 76, 17, '#3a3538');
    p.rect(x + 2, y, 76, 3, INK, 0.5);
    for (const dx of [0, 25, 50, 76]) p.rect(x + dx, y, 5, 17, PAINT.shade);
    p.rect(x + 8, y + 6, 16, 9, x ? '#6195aa' : '#c44d44');
    p.rect(x + 10, y + 3, 11, 4, '#26303a');
    p.rect(x + 8, y + 11, 2, 2, '#f3dd9a');
    p.rect(x + 22, y + 11, 2, 2, '#f3dd9a');
    p.rect(x + 34, y + 8, 10, 6, '#139a99');
    p.oval(x + 34, y + 14, 2, 2, '#17191d');
    p.oval(x + 43, y + 14, 2, 2, '#17191d');
  }
  p.rect(0, 131, 196, 1, INK, 0.6);
}

/** His name is not on it. Yet. */
const saleBoard: Piece = {
  w: 88, h: 58, outline: true, solid: [[-36, -5, 72, 5]], shade: 78, lamps: [{ x: 0, y: -34, scale: 0.6, tint: 0xfff0c8 }],
  draw: (p) => {
    for (const x of [12, 71]) p.rect(x, 42, 5, 15, '#7c5236');
    p.box(1, 1, 86, 43, '#f7f1de', '#ffffff', '#b8a98a');
    p.rect(1, 1, 86, 17, '#c8342c');
    title(p, 45, 5, 'FLATS', '#ffffff', '#7a1f1b');
    label(p, 44, 21, 'FOR SALE', '#c8342c');
    label(p, 44, 29, '2 BED RS 300 000', '#2d3a4a');
    label(p, 44, 36, 'PAY 150 000 FIRST', '#1f7a5a');
    p.rect(66, 21, 16, 5, '#f0c04a');
    p.text(67, 21, 'NEW', '#7a1f1b');
  },
};

const nameArch: Piece = {
  w: 112, h: 46, solid: [[-56, -6, 9, 6], [47, -6, 9, 6]], outline: true,
  draw: (p) => {
    for (const x of [1, 102]) {
      p.box(x, 13, 9, 32, '#d5c4a4', '#fbf3df', '#94866c');
      p.rect(x + 2, 22, 5, 9, '#d9713f');
    }
    p.box(1, 2, 110, 13, '#2f4a42', '#8fc0ac', '#8fc0ac');
    label(p, 56, 6, 'YAMUNA APARTMENTS', '#ffe9b8');
    for (const x of [12, 99]) {
      p.oval(x, 8, 3, 3, '#ffe9b8');
      p.rect(x - 1, 7, 3, 3, '#d9713f');
    }
  },
  lit: (p) => p.rect(3, 4, 106, 9, '#ffe9b8', 0.25),
};

/** Register, torch, transistor, and a chair older than the building. */
const cabin: Piece = {
  w: 28, h: 40, outline: true, solid: [[-12, -10, 24, 10]], shade: 26, lamps: [{ x: 0, y: -20, scale: 0.35, tint: 0xffe0a0 }],
  draw: (p) => {
    p.box(1, 1, 26, 5, '#3f8f8a', '#8fd0c8', '#27605d');
    p.rect(3, 6, 22, 33, '#e9dcc3');
    p.rect(22, 6, 3, 33, '#c9b999');
    p.box(6, 10, 15, 12, '#43606e', '#ffffff', '#8f8374');
    p.rect(11, 14, 6, 5, '#a87048');
    p.rect(11, 12, 6, 2, '#2c3a66');
    p.rect(9, 19, 10, 3, '#5d6f9a');
    board(p, 5, 25, 17, 9, '#c8342c', 'STOP', '#ffffff');
    p.rect(3, 36, 22, 3, '#94866c');
  },
};

const scaffold: Piece = {
  w: 92, h: 104, solid: [[-46, -20, 92, 20]], shade: 88,
  draw: (p) => {
    p.rect(6, 22, 80, 82, '#a59c8f');
    p.specks(6, 22, 80, 82, ['#bdb4a6', '#857d72'], 380, 12, 0.6);
    for (let f = 0; f < 3; f++) {
      p.rect(4, 22 + f * 27, 84, 5, '#c9c0b0');
      p.rect(4, 26 + f * 27, 84, 1, '#6f675d');
      for (const x of [12, 38, 64]) p.rect(x, 31 + f * 27, 16, 16, '#3a3538');
      if (f === 2) for (let y = 76; y < 97; y += 4) p.rect(12, y, 16, 3, '#a7533c');
    }
    for (let x = 10; x < 86; x += 9) p.rect(x, 8 + x % 5, 1, 15, '#7d4529');
    for (const x of [1, 24, 46, 68, 89]) {
      p.rect(x, 10, 2, 93, '#c9a26a');
      p.rect(x + 1, 10, 1, 93, '#8f6f40');
    }
    for (const y of [32, 59, 86]) p.rect(0, y, 92, 2, '#c9a26a');
    p.line(3, 86, 25, 59, '#8f6f40');
    p.line(47, 59, 69, 32, '#8f6f40');
    p.rect(25, 34, 43, 24, '#3f8f6a', 0.55);
    p.box(8, 88, 76, 14, '#f0b92e', '#ffe27a', '#a5812f');
    label(p, 46, 92, 'PHASE 2 COMING SOON', '#4a2a1a');
  },
};

const rubble: Piece = {
  w: 60, h: 24, outline: true, solid: [[-26, -8, 52, 8]], shade: 54,
  draw: (p) => {
    for (let y = 0; y < 16; y++) p.rect(30 - Math.round(y * 0.9) + 14, 6 + y, Math.round(y * 1.8), 1, y < 4 ? '#ead3a0' : '#d9bb80');
    p.specks(34, 12, 22, 10, ['#c4a468', '#f3e2b8'], 60, 3);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) p.box(1 + i * 7, 19 - r * 4, 7, 4, r % 2 ? '#a7533c' : '#b5624a', '#d08a6c', '#74352a');
    p.line(50, 16, 56, 2, '#8d6244');
    p.rect(54, 1, 4, 3, '#8d959c');
  },
};

export const colony: PieceSet = { flats, 'sale-board': saleBoard, 'name-arch': nameArch, cabin, scaffold, rubble };
