import { bare, damp, INK, plastered, type Wash } from '../gali/masonry.ts';
import { door, PAINTS, shineAt, window, type Sheets } from '../gali/openings.ts';
import { awning, finial, label, leaves, pointedArch, title, type Piece, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { fuelStack, lamplit } from './cottages.ts';

const LIME: Wash = { base: '#dcd3bd', light: '#f4eedb', dark: '#a99f88' };
const YELLOW: Wash = { base: '#dcb45a', light: '#f4d68a', dark: '#a37f34' };
const PINK: Wash = { base: '#d8a08c', light: '#f0c4b0', dark: '#a06a58' };

function flatRoof(p: Pix, x: number, y: number, w: number, deep: number, wash: Wash): void {
  p.rect(x, y, w, deep, '#c4b28f');
  p.specks(x, y, w, deep, ['#b09d78', '#d8c8a4'], Math.round(w * deep / 9), x + w, 0.6);
  p.rect(x, y, w, 2, wash.dark);
  p.rect(x, y + deep, w, 6, wash.base);
  p.rect(x, y + deep, w, 1, wash.light);
  p.rect(x, y + deep + 5, w, 1, wash.dark);
}

function front(p: Pix, x: number, y: number, w: number, h: number, wash: Wash, seed: number): void {
  plastered(p, x, y, w, h, wash, seed);
  p.rect(x, y, w, 4, INK, 0.2);
  p.rect(x + w - 3, y, 3, h, INK, 0.14);
  damp(p, x, y + h, w, 6, seed);
}

function plate(p: Pix, cx: number, y: number, text: string, color: string, ink = '#ffffff'): void {
  const w = text.length * 4 + 7;
  p.rect(cx - w / 2 - 1, y - 1, w + 2, 11, INK);
  p.rect(cx - w / 2, y, w, 9, color);
  p.rect(cx - w / 2, y, w, 1, '#ffffff', 0.35);
  label(p, cx, y + 2, text, ink);
}

// --- Offices ---

/** Open Monday to Friday, in principle. The coat is always in. */
const accountant = lamplit(86, 84, s => {
  const { day: p } = s;
  flatRoof(p, 1, 2, 84, 20, YELLOW);
  front(p, 1, 28, 84, 55, YELLOW, 5);
  plate(p, 43, 31, 'LAND RECORDS', '#2f5a8a');
  door(s, 26, 83, PAINTS.green, true);
  // A chair with a coat on it, which has been running the office since Monday
  p.box(50, 50, 26, 20, '#3a2a24', '#6b5a4a', INK);
  shineAt(s, 51, 51, 24, 18, '#ffcb72');
  p.rect(57, 56, 2, 14, '#8d6244');
  p.rect(66, 56, 2, 14, '#8d6244');
  p.rect(55, 54, 15, 12, '#6d6a4a');
  p.rect(55, 54, 15, 1, '#a09c70');
  p.rect(62, 55, 1, 11, '#4a4832');
  p.rect(48, 70, 30, 2, '#a89e90');
  bare(p, 76, 76, 6, 4, YELLOW, 4);
}, { outline: true, shade: 84, solid: [[-42, -16, 84, 14]] });

/** The village council: two rooms, one flag, and the only printer that works. */
const council = lamplit(94, 92, s => {
  const { day: p } = s;
  flatRoof(p, 1, 10, 92, 20, PINK);
  front(p, 1, 36, 92, 55, PINK, 11);
  p.rect(6, 0, 1, 30, '#c4ccd2');
  for (const [i, color] of ['#e8862a', '#f4f7f0', '#3f8a4a'].entries()) p.rect(7, 1 + i * 3, 15, 3, color);
  p.dot(14, 5, '#2f4a8a');
  plate(p, 47, 39, 'VILLAGE COUNCIL', '#8a3a4a');
  door(s, 47, 91, PAINTS.wood, true);
  window(s, 10, 58, 17, 13, PINK, 22);
  window(s, 68, 58, 17, 13, PINK, 25);
}, { outline: true, shade: 92, solid: [[-46, -16, 92, 14]] });

const SUMS = [['2', '7', '9'], ['A', 'B', 'C']] as const;

const school = lamplit(172, 88, s => {
  const { day: p } = s;
  flatRoof(p, 1, 2, 170, 18, YELLOW);
  front(p, 1, 26, 170, 61, YELLOW, 31);
  p.rect(1, 70, 170, 17, '#8a4a34');
  p.rect(1, 69, 170, 1, '#f4eedb');
  title(p, 86, 29, 'YELLOWFIELD SCHOOL', '#5f2f22', '#f4d68a');
  for (const x of [18, 126]) {
    p.box(x, 44, 30, 20, '#2f4f42', '#6b8a7a', '#1f352c');
    shineAt(s, x, 44, 30, 20, '#ffe0a0');
    for (const [i, row] of SUMS.entries()) for (const [j, sign] of row.entries()) p.text(x + 5 + j * 8, 47 + i * 8, sign, '#e8f0e0');
  }
  for (const x of [64, 86, 108]) door(s, x, 87, PAINTS.blue, x === 86, 16, 30);
  for (const x of [58, 78, 100, 116]) p.box(x - 1, 40, 3, 47, '#f4eedb', '#ffffff', '#a99f88');
}, { outline: true, shade: 170, solid: [[-85, -16, 170, 14]] });

// --- Shops ---

const grocery = lamplit(76, 78, s => {
  const { day: p } = s;
  flatRoof(p, 1, 2, 74, 16, LIME);
  front(p, 1, 24, 74, 53, LIME, 8);
  p.rect(6, 42, 52, 26, '#3a2a24');
  shineAt(s, 6, 42, 52, 26, '#ffd98a');
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) p.box(8 + i * 5.5, 44 + row * 8, 4, 6, ['#c43c33', '#e8a13f', '#3f8f7a', '#2f6fb0', '#e8e2d0'][(i * 3 + row) % 5], '#ffffff', INK);
  for (const [i, color] of ['#e8608a', '#f0c04a', '#6fc0c8', '#c43c33'].entries()) p.rect(10 + i * 12, 40, 3, 9, color);
  p.box(4, 66, 56, 10, '#a87a4a', '#d9ae78', '#6b4a2c');
  awning(p, 2, 33, 62, 9, '#2f7a5a', '#f1ecdc');
  plate(p, 33, 25, 'LALIT STORES', '#c43c33');
  p.box(64, 60, 9, 8, '#c43c33', '#f0786a', '#7d1f1a');
  p.rect(66, 68, 5, 8, '#8d959c');
}, { outline: true, shade: 74, solid: [[-37, -16, 74, 14]] });

/** Two countries can be called from the stool on the left. The other is for thinking. */
const tower: Piece = {
  w: 40, h: 128, outline: false, shade: 20, solid: [[-9, -5, 18, 5]],
  draw: p => {
    p.line(20, 4, 9, 127, '#d8dde0');
    p.line(20, 4, 31, 127, '#8d959c');
    for (let y = 14, half = 1; y < 122; y += 9, half += 0.86) {
      p.line(20 - half, y, 20 + half + 1, y + 9, y % 2 ? '#c43c33' : '#aeb6bc');
      p.line(20 + half, y, 20 - half - 1, y + 9, y % 2 ? '#e8604a' : '#c4ccd2');
    }
    for (const [x, y] of [[8, 12], [27, 12], [8, 26], [27, 26]]) p.box(x, y, 5, 13, '#eef2f2', '#ffffff', '#9aa2a8');
    p.oval(15, 46, 4, 4, '#dfe6ea');
    p.rect(20, 0, 1, 5, '#c43c33');
  },
  lit: p => { p.oval(20, 1, 2, 2, '#ff4a3a', 0.8); },
};

const dairy = lamplit(132, 88, s => {
  const { day: p } = s;
  flatRoof(p, 1, 2, 130, 18, LIME);
  front(p, 1, 26, 130, 61, LIME, 14);
  p.rect(1, 66, 130, 21, '#5f93b8');
  p.rect(1, 65, 130, 1, '#f4f7f8');
  title(p, 66, 29, 'SWEETWELL MILK', '#2f5a8a', '#f4f7f8');
  p.rect(12, 44, 40, 26, '#33404a');
  shineAt(s, 12, 44, 40, 26, '#e8f4ff');
  for (const x of [16, 28, 40]) can(p, x, 54);
  p.box(8, 70, 48, 5, '#c4ccd2', '#ffffff', '#8d959c');
  door(s, 74, 87, PAINTS.blue, true);
  p.box(94, 46, 30, 41, '#e8eef0', '#ffffff', '#9aa8b0');
  p.rect(96, 52, 26, 2, '#aeb9c1');
  p.rect(103, 58, 12, 8, '#33404a');
  p.text(104, 60, '4', '#7fe08d');
  p.text(109, 60, 'C', '#7fe08d');
  s.lit.rect(103, 58, 12, 8, '#7fe08d', 0.6);
}, { outline: true, shade: 130, solid: [[-65, -16, 130, 14]] });

function can(p: Pix, x: number, y: number): void {
  p.rect(x, y + 4, 9, 11, '#b9c2c8');
  p.rect(x, y + 4, 2, 11, '#eef2f4');
  p.rect(x + 7, y + 4, 2, 11, '#7d878e');
  p.rect(x + 2, y + 1, 5, 3, '#9aa4ab');
  p.rect(x + 1, y, 7, 1, '#dfe6ea');
}
const milkCan: Piece = { w: 13, h: 18, outline: true, shade: 12, draw: p => can(p, 2, 2) };

// --- One wall, two doors, one ladder ---

function temple(s: Sheets, x: number, base: number): void {
  const { day: p } = s;
  for (let y = 0; y < 46; y++) {
    const half = Math.round(4 + Math.sin((y / 46) * Math.PI / 2) * 19);
    p.rect(x + 33 - half, base - 88 + y, half * 2, 1, y % 9 === 8 ? '#c4602a' : '#e8904a');
    p.rect(x + 33 - half, base - 88 + y, Math.max(2, half / 2), 1, '#ffb878', 0.55);
    p.rect(x + 33 + half - 3, base - 88 + y, 3, 1, '#b5552a');
  }
  for (const dx of [-10, 0, 10]) p.rect(x + 33 + dx, base - 74 + Math.abs(dx), 1, 30 - Math.abs(dx), '#c4602a');
  finial(p, x + 33, base - 88, '#ffe08a', '#c88f1f');
  p.rect(x + 34, base - 112, 1, 17, '#8d6244');
  p.rect(x + 35, base - 112, 13, 7, '#f0862a');
  p.box(x, base - 42, 66, 42, '#f0b078', '#ffd4a8', '#b5703f');
  pointedArch(p, x + 33, base - 34, 26, 33, '#c4602a', '#4a2a20', 3);
  shineAt(s, x + 24, base - 24, 18, 22, '#ffc06a');
  p.oval(x + 33, base - 12, 4, 5, '#e8a13f');
  p.rect(x + 30, base - 30, 6, 5, '#d8a530');
  p.rect(x + 32, base - 33, 2, 3, '#8d6244');
  for (const dx of [6, 52]) p.box(x + dx, base - 42, 7, 42, '#ffd4a8', '#fff0dc', '#c98a58');
}

function mosque(s: Sheets, x: number, base: number): void {
  const { day: p } = s;
  for (let y = 0; y < 24; y++) {
    const half = Math.round(Math.sin(Math.min(1, (y + 3) / 20) * Math.PI / 2) * 17);
    p.rect(x + 36 - half, base - 66 + y, half * 2, 1, '#4f9a7c');
    p.rect(x + 36 - half + 2, base - 66 + y, Math.max(1, half / 2), 1, '#a8dcc0', 0.6);
    p.rect(x + 36 + half - 4, base - 66 + y, 4, 1, '#2f6a52');
  }
  finial(p, x + 36, base - 66, '#ffe08a', '#c88f1f');
  p.box(x, base - 42, 72, 42, '#eef0e4', '#ffffff', '#a8ac98');
  p.rect(x, base - 40, 72, 2, '#4f9a7c');
  pointedArch(p, x + 36, base - 35, 24, 34, '#4f9a7c', '#24382f', 3);
  shineAt(s, x + 28, base - 24, 16, 22, '#ffe0a0');
  for (const dx of [12, 60]) pointedArch(p, x + dx, base - 30, 14, 22, '#a8ac98', '#3a5a4c', 2);
  p.box(x + 64, base - 98, 10, 98, '#eef0e4', '#ffffff', '#a8ac98');
  for (const y of [76, 44]) p.box(x + 62, base - y, 14, 4, '#4f9a7c', '#a8dcc0', '#2f6a52');
  for (let y = 0; y < 9; y++) p.rect(x + 69 - Math.round(y / 2), base - 107 + y, Math.round(y / 2) * 2 + 1, 1, '#4f9a7c');
  s.lit.rect(x + 66, base - 92, 6, 8, '#c8ffe0', 0.8);
}

const shrines = lamplit(156, 122, s => {
  temple(s, 2, 121);
  mosque(s, 78, 121);
  const { day: p } = s;
  // The wall they share, and the ladder
  p.box(68, 77, 10, 44, '#cdb89a', '#efe0c4', '#94805f');
  for (const x of [70, 75]) p.rect(x, 60, 1, 61, '#8d6244');
  for (let y = 64; y < 120; y += 7) p.rect(70, y, 6, 1, '#a87a4a');
}, {
  outline: true, shade: 150, solid: [[-77, -16, 154, 14]],
  lamps: [{ x: -42, y: -20, scale: 0.8, tint: 0xffc070 }, { x: 38, y: -20, scale: 0.8, tint: 0xd8ffe8 }],
});

// --- In the open ---

const well: Piece = {
  w: 48, h: 52, outline: true, shade: 44, solid: [[-20, -20, 40, 18]],
  draw: p => {
    p.oval(24, 37, 21, 12, '#8f8474');
    p.oval(24, 35, 20, 11, '#b9ae95');
    p.oval(24, 35, 15, 8, '#4a4238');
    p.oval(24, 37, 13, 5, '#1f2a30');
    p.rect(17, 38, 8, 1, '#5f8a94');
    for (const x of [6, 39]) p.box(x, 4, 3, 32, '#8d6244', '#c79a6c', '#5f3f2a');
    p.rect(4, 4, 40, 3, '#a87a4a');
    p.oval(24, 10, 4, 4, '#6b4a34');
    p.oval(24, 10, 2, 2, '#a87a4a');
    p.rect(24, 13, 1, 19, '#e4d4a8');
    p.box(21, 30, 7, 6, '#7a8a92', '#c4ccd2', '#4a555c');
  },
};

/** Frames: handle up, handle down with water. */
const handPump: Piece = {
  w: 34, h: 36, frames: 2, outline: true, shade: 26, solid: [[-8, -8, 14, 6]],
  draw: (p, frame) => {
    p.oval(16, 32, 14, 3, '#a89e90');
    p.oval(16, 31, 13, 2, '#8f8778');
    p.box(14, 12, 6, 20, '#3f7a5a', '#8ac0a0', '#274a3b');
    p.rect(12, 9, 10, 4, '#4f8f6c');
    p.rect(8, 16, 7, 3, '#3f7a5a');
    p.rect(7, 17, 3, 5, '#2f5f48');
    p.line(20, 10, 31, frame ? 19 : 3, '#8d959c');
    p.line(20, 11, 31, frame ? 20 : 4, '#5e666d');
    if (frame) p.rect(8, 22, 2, 9, '#bfe6f0');
  },
};

/** Frames: the wheel in four positions. */
const press: Piece = {
  w: 74, h: 58, frames: 4, outline: true, shade: 60, solid: [[-20, -14, 34, 12]],
  draw: (p, frame) => {
    p.box(8, 36, 40, 18, '#3f7a9a', '#8ab8d0', '#27506a');
    p.rect(12, 40, 32, 3, '#f0c04a');
    for (const [x, tone] of [[18, '#c4ccd2'], [28, '#aeb6bc'], [38, '#c4ccd2']] as const) p.oval(x, 32, 5, 5, tone);
    for (let i = 0; i < 7; i++) p.line(2, 22 + i, 30, 30 + i / 2, i % 2 ? '#8fae4a' : '#b9c96a');
    for (let i = 0; i < 120; i++) for (const far of [13, 14, 15]) p.dot(56 + Math.cos(i * Math.PI / 60) * far, 28 + Math.sin(i * Math.PI / 60) * far, far === 13 ? '#a87a4a' : '#6b4a34');
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + frame * Math.PI / 12;
      p.line(56, 28, 56 + Math.cos(angle) * 14, 28 + Math.sin(angle) * 14, '#a87a4a');
    }
    p.oval(56, 28, 3, 3, '#c43c33');
    p.rect(40, 48, 5, 7, '#dff0c0');
  },
};

const haystack: Piece = {
  w: 46, h: 40, outline: true, shade: 44, solid: [[-19, -12, 38, 11]],
  draw: p => {
    for (let y = 0; y < 38; y++) {
      const half = Math.round(4 + Math.sqrt(y / 38) * 18);
      p.rect(23 - half, 1 + y, half * 2, 1, '#c9a04a');
      p.rect(23 - half, 1 + y, Math.round(half * 0.9), 1, '#e2bf68');
    }
    for (let i = 0; i < 150; i++) {
      const y = (i * 23) % 37;
      const half = 3 + Math.sqrt(y / 38) * 17;
      p.rect(23 - half + (i * 37) % (half * 2), 1 + y, 1, 3, ['#f4dc92', '#a8803a', '#b98f42'][i % 3]);
    }
    p.rect(22, 0, 2, 4, '#8d6244');
  },
};

const fuel: Piece = { w: 44, h: 34, outline: true, shade: 40, solid: [[-20, -12, 40, 11]], draw: p => { p.rect(6, 12, 32, 20, '#5b452b'); fuelStack(p, 2, 2, 40, 31); } };

/** What the road cost, for anybody who can find it. */
const projectBoard: Piece = {
  w: 62, h: 50, outline: true, solid: [[-24, -4, 48, 4]],
  draw: p => {
    for (const x of [8, 51]) p.rect(x, 30, 3, 20, '#8d6244');
    p.rect(0, 0, 62, 36, INK);
    p.rect(1, 1, 60, 34, '#f4f1e2');
    p.rect(1, 1, 60, 9, '#2f5a8a');
    p.text(9, 3, 'GOOD ROADS', '#ffffff');
    p.text(5, 13, 'WIDTH    4 M', INK);
    p.text(5, 20, 'COST 1840000', INK);
    p.text(5, 27, 'DONE     YES', '#a5281f');
  },
};

const lampPost: Piece = {
  w: 22, h: 70, outline: true, shade: 12, solid: [[-2, -4, 4, 4]], lamps: [{ x: 7, y: -58, scale: 1.1, tint: 0xfff0c8 }],
  draw: p => {
    p.rect(9, 6, 3, 64, '#8d959c');
    p.rect(9, 6, 1, 64, '#c4ccd2');
    p.line(11, 7, 18, 9, '#8d959c');
    p.box(15, 9, 6, 3, '#e8eef0', '#ffffff', '#6d757c');
    p.box(2, 0, 16, 5, '#26406f', '#8fb0d8', '#16264a');
  },
  lit: p => p.rect(15, 11, 6, 2, '#fff6d0'),
};

const trough: Piece = {
  w: 46, h: 18, outline: true, shade: 42, solid: [[-21, -10, 42, 9]],
  draw: p => {
    p.box(1, 4, 44, 13, '#a89e90', '#d4c9b6', '#6d665c');
    p.rect(4, 6, 38, 5, '#7d6240');
    p.specks(4, 5, 38, 6, ['#8fae4a', '#b9c96a', '#c9a04a'], 90, 3);
  },
};

const SHIRTS = '#dfe6ea';
const scarecrow: Piece = {
  w: 30, h: 38, outline: true, shade: 14,
  draw: p => {
    p.rect(14, 12, 2, 26, '#8d6244');
    p.rect(2, 16, 26, 2, '#8d6244');
    p.rect(8, 14, 14, 14, SHIRTS);
    p.rect(2, 15, 6, 6, SHIRTS);
    p.rect(22, 15, 6, 6, SHIRTS);
    p.rect(14, 15, 2, 10, '#a5382f');
    p.box(18, 17, 4, 5, '#ffffff', '#ffffff', '#8d959c');
    p.oval(15, 8, 5, 5, '#c9824a');
    p.rect(12, 7, 2, 2, INK);
    p.rect(17, 7, 2, 2, INK);
    p.rect(12, 11, 7, 1, INK);
    p.rect(9, 3, 12, 2, '#3a4a5a');
    p.rect(11, 0, 8, 4, '#3a4a5a');
  },
};

/** The corner of plot 214/2, or two metres from it. */
const stone: Piece = {
  w: 16, h: 18, outline: true, shade: 14,
  draw: p => {
    p.rect(3, 4, 10, 13, '#b9ae95');
    p.oval(8, 4, 5, 3, '#d8ceb4');
    p.rect(11, 5, 2, 12, '#8f8474');
    p.text(4, 9, '14', '#a5281f');
  },
};
const peg: Piece = { w: 7, h: 16, outline: true, draw: p => { p.rect(3, 2, 2, 14, '#a87a4a'); p.rect(2, 1, 4, 4, '#e8482f'); } };
const sapling: Piece = {
  w: 22, h: 30, outline: true, shade: 14,
  draw: p => { p.rect(10, 14, 2, 16, '#7d5a3f'); leaves(p, 11, 10, 8, 7, ['#35663e', '#4f8245', '#6da552', '#9cc866'], 3); },
};
const chalkRing: Piece = {
  w: 60, h: 28,
  draw: p => { for (let i = 0; i < 260; i++) { const a = i * Math.PI / 130; if (i % 9 < 7) p.dot(30 + Math.cos(a) * 28, 14 + Math.sin(a) * 12, '#ffffff', 0.9); } },
};

export const village: PieceSet = {
  accountant, council, school, grocery, tower, dairy, 'milk-can': milkCan, shrines, well, 'hand-pump': handPump, press, haystack, fuel,
  'project-board': projectBoard, 'lamp-post': lampPost, trough, scarecrow, stone, peg, sapling, 'chalk-ring': chalkRing,
};
