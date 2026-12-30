import { cot } from '../country/cottages.ts';
import { board, INK, label, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';

const WOOD = ['#c99a6b', '#e8c08a', '#8a5c34'] as const;
const PAPER = ['#fbf5e6', '#ffffff', '#cbbf9f'] as const;
const STEEL = ['#aeb9c0', '#eef4f6', '#6d7880'] as const;
const RED = ['#c8342c', '#f0786a', '#8a1f1b'] as const;

/** One plastic chair lying in the stack of the others. */
function layer(p: Pix, y: number, blue: boolean): void {
  const [base, light, dark] = blue ? ['#2f6fb0', '#7fb0e0', '#1f4a7a'] : RED;
  p.rect(3, y, 12, 2, base);
  p.rect(3, y, 12, 1, light);
  p.rect(12, y - 6, 3, 7, base);
  p.rect(14, y - 6, 1, 7, dark);
}

const lines = (p: Pix, x: number, y: number, w: number, rows: number, color = '#8d94a4'): void => {
  for (let i = 0; i < rows; i++) p.rect(x, y + i * 2, w - i % 3 * 2, 1, color);
};

/** Things that one person can carry, or thinks that he can. */
export const carried: PieceSet = {
  /** Frame n holds n + 1 of them. */
  stack: {
    w: 20, h: 40, frames: 6, outline: true,
    draw: (p, frame) => {
      for (const x of [4, 13]) p.rect(x, 33, 1, 6, frame % 2 ? '#1f4a7a' : '#8a1f1b');
      for (let i = 0; i <= frame; i++) layer(p, 32 - i * 4, i % 2 === 1);
    },
  },
  fridge: {
    w: 18, h: 30, outline: true,
    draw: p => {
      p.box(1, 1, 16, 28, '#dfe9ec', '#ffffff', '#8ea0a8');
      p.rect(14, 2, 3, 26, '#b6c6cc');
      p.rect(1, 10, 16, 1, '#8ea0a8');
      p.rect(3, 4, 1, 4, '#6d7880');
      p.rect(3, 13, 1, 7, '#6d7880');
      p.rect(8, 14, 5, 3, '#e8a13f');
    },
  },
  /** Full, and then with fewer and fewer sweets. */
  tray: {
    w: 24, h: 12, frames: 7, outline: true,
    draw: (p, frame) => {
      p.box(1, 7, 22, 3, ...STEEL);
      p.rect(3, 10, 18, 1, '#6d7880');
      const sweets = [[4, 5], [9, 5], [14, 5], [18, 5], [7, 2], [12, 2], [16, 2]];
      for (const [x, y] of sweets.slice(0, 7 - frame)) { p.rect(x, y, 3, 3, '#e8a13f'); p.dot(x, y, '#ffe0a0'); }
    },
  },
  trunk: {
    w: 26, h: 17, outline: true,
    draw: p => {
      p.box(1, 3, 24, 13, '#4a7a6a', '#8fc0a8', '#2c4a40');
      p.rect(1, 8, 24, 1, '#2c4a40');
      for (const x of [5, 19]) p.rect(x, 3, 2, 13, '#c8b070');
      p.rect(11, 7, 4, 4, '#e8c860');
      p.rect(10, 1, 6, 2, '#8a5c34');
      label(p, 13, 12, 'AM', '#dfe9d0');
    },
  },
  /** Shut, and open with everybody's presents in it. */
  bag: {
    w: 34, h: 24, frames: 2, outline: true,
    draw: (p, frame) => {
      p.box(2, 11, 30, 12, '#8a3a5a', '#c8708a', '#5a2238');
      p.rect(15, 11, 4, 12, '#5a2238');
      if (!frame) return p.box(2, 5, 30, 7, '#8a3a5a', '#c8708a', '#5a2238');
      p.box(3, 1, 28, 6, '#a85070', '#d88aa0', '#6a2a44');
      for (const [x, color] of [[4, '#e8a13f'], [9, '#7fb84a'], [14, '#fbf5e6'], [20, '#5aa0c8'], [26, '#e8482f']] as const) p.rect(x, 8, 5, 4, color);
    },
  },
  sealed: { w: 13, h: 11, outline: true, draw: p => { p.box(1, 2, 11, 8, '#b08a5a', '#d8b888', '#7a5a34'); p.rect(6, 2, 1, 8, '#e8e2d0'); p.rect(1, 5, 11, 1, '#e8e2d0'); p.rect(8, 7, 3, 2, '#c8342c'); } },
  ladder: { w: 13, h: 44, outline: true, draw: p => { for (const x of [2, 9]) p.box(x, 1, 2, 42, ...WOOD); for (let y = 5; y < 41; y += 6) p.rect(4, y, 5, 2, y === 17 ? '#efe0c0' : WOOD[1]); } },
  /** What is kept for him in the village, once it is a place that keeps things for him. */
  cot: { w: 26, h: 16, outline: true, draw: p => cot(p, 0, 0) },
  sack: { w: 18, h: 18, outline: true, draw: p => { p.box(2, 4, 14, 13, '#d9c496', '#f4e8c8', '#a08a5e'); p.rect(5, 1, 8, 4, '#cbb083'); p.rect(5, 4, 8, 1, '#8d6244'); for (const [x, y] of [[4, 0], [8, 0], [11, 1]]) p.oval(x, y + 1, 1, 1, '#f4f7f0'); p.rect(12, 6, 3, 10, '#b59f70'); } },
  samosa: { w: 11, h: 9, outline: true, draw: p => { p.rect(1, 7, 9, 1, '#eef4f6'); for (let i = 0; i < 5; i++) p.rect(5 - i, 2 + i, 1 + i * 2, 1, i ? '#d08a3a' : '#f0c078'); p.rect(4, 4, 1, 2, '#f0c078'); } },
  parcel: { w: 12, h: 10, outline: true, draw: p => { p.box(1, 1, 10, 8, '#e8f0f0', '#ffffff', '#a8b8b8'); p.rect(5, 2, 2, 6, '#c8342c'); p.rect(3, 4, 6, 2, '#c8342c'); } },
  /** Wide enough for one, or for two who do not mind. */
  brolly: {
    w: 34, h: 30, outline: true,
    draw: p => {
      for (let y = 0; y < 11; y++) {
        const half = Math.round(Math.sqrt(1 - ((11 - y) / 12) ** 2) * 16);
        p.rect(17 - half, 1 + y, half * 2, 1, '#2f7f8c');
        p.rect(18 - half, 1 + y, Math.round(half * 0.7), 1, '#6fc0c8');
      }
      for (const x of [1, 8, 15, 22, 28]) p.rect(x, 12, 5, 1, '#2f7f8c');
      p.line(17, 1, 11, 12, '#1f5a64');
      p.line(17, 1, 23, 12, '#1f5a64');
      p.rect(17, 12, 1, 16, '#6b4a34');
      p.rect(15, 27, 3, 1, '#6b4a34');
    },
  },
  megaphone: { w: 14, h: 11, outline: true, draw: p => { p.box(1, 4, 5, 4, ...RED); for (let i = 0; i < 6; i++) p.rect(6 + i, 4 - Math.floor(i / 2), 1, 4 + Math.floor(i / 2) * 2, '#efe9d8'); p.rect(12, 1, 1, 9, '#b9ae94'); p.rect(3, 8, 2, 2, INK); } },
  brick: { w: 22, h: 12, outline: true, draw: p => { p.box(1, 1, 20, 10, '#e8b83a', '#ffe08a', '#a87a1c'); p.oval(10, 6, 4, 3, '#a87a1c'); p.oval(10, 6, 2, 2, '#30303a'); p.rect(2, 9, 18, 1, '#30303a'); } },
};

/** What is left behind, for whoever walks past later. */
export const keepsakes: PieceSet = {
  stool: { w: 26, h: 18, outline: true, draw: p => { p.box(4, 7, 18, 4, '#d2602a', '#f0a070', '#8a3a18'); for (const x of [5, 19]) p.rect(x, 11, 2, 6, '#8a3a18'); board(p, 5, 1, 17, 7, '#fbf5e6', 'YOU', '#8a3a18'); } },
  frame: { w: 17, h: 20, outline: true, draw: p => { p.box(1, 1, 15, 18, '#a8843f', '#e8c870', '#6a5020'); p.rect(3, 3, 11, 14, PAPER[0]); label(p, 9, 4, '11', '#8a3540'); lines(p, 4, 11, 9, 3); } },
  mirror: { w: 18, h: 46, outline: true, draw: p => { p.box(8, 14, 2, 31, ...STEEL); p.oval(9, 8, 7, 7, '#e8782a'); p.oval(9, 8, 5, 5, '#a8c8d4'); p.oval(7, 6, 2, 1, '#f4fbff'); p.rect(5, 10, 8, 1, '#6d8a94'); } },
  plant: { w: 16, h: 20, outline: true, draw: p => { p.box(4, 12, 8, 7, '#c8683c', '#f0a070', '#8a4020'); for (const [x, y] of [[7, 3], [3, 6], [11, 5], [5, 9], [10, 9]]) p.oval(x, y, 2, 2, '#4f8a4a'); p.dot(6, 2, '#a8d880'); p.rect(5, 14, 6, 3, PAPER[0]); } },
  notice: { w: 26, h: 26, outline: true, draw: p => { p.rect(12, 17, 2, 8, WOOD[2]); p.box(1, 1, 24, 17, ...WOOD); p.rect(3, 3, 20, 13, PAPER[0]); label(p, 13, 4, 'CLASS', '#34507a'); for (let i = 0; i < 6; i++) p.rect(4 + i * 3, 10, 2, 2, ['#a87048', '#643d29', '#c28a60'][i % 3]); p.rect(19, 13, 2, 2, '#a87048'); p.rect(19, 12, 2, 1, INK); } },
  slab: { w: 58, h: 26, draw: p => { p.rect(0, 0, 58, 26, '#c4beb4'); for (let x = 0; x < 58; x += 14) p.rect(x, 0, 1, 26, '#a29a8e'); p.rect(0, 12, 58, 1, '#a29a8e'); p.specks(0, 0, 58, 26, ['#d8d2c8', '#aaa297'], 90, 4); } },
  lights: { w: 120, h: 34, draw: p => { for (let i = 0; i < 120; i++) p.dot(i, 4 + 88 * (i / 119) * (1 - i / 119), '#2a2326'); for (let i = 0; i < 15; i++) { const t = (i + 0.5) / 15; p.rect(Math.round(t * 119), Math.round(5 + 88 * t * (1 - t)), 2, 3, ['#ffce5a', '#ff7a4a', '#7fe6c8'][i % 3]); } }, lit: p => { for (let i = 0; i < 15; i++) { const t = (i + 0.5) / 15; const [x, y] = [Math.round(t * 119), Math.round(6 + 88 * t * (1 - t))]; p.oval(x, y, 3, 3, ['#ffce5a', '#ff7a4a', '#7fe6c8'][i % 3], 0.35); p.rect(x, y - 1, 2, 3, '#fff8d8'); } } },
  honest: { w: 54, h: 38, outline: true, draw: p => { for (const x of [8, 44]) p.box(x, 22, 2, 15, ...WOOD); board(p, 1, 1, 52, 12, '#6a3f8a', 'DREAM FLAT', '#ffe9a0'); board(p, 1, 13, 52, 10, '#fbf5e6', 'DAMP WALL', '#8a3540'); } },
  lamp: { w: 26, h: 66, outline: true, draw: p => { p.box(4, 8, 3, 57, '#5a5f66', '#8d959c', '#33363f'); p.rect(6, 7, 13, 2, '#5a5f66'); p.box(15, 9, 8, 4, '#33363f', '#6d747b', '#1d1719'); p.rect(16, 13, 6, 2, '#ffe9b0'); p.box(1, 38, 9, 12, '#6f8a78', '#a8c0ac', '#46584c'); }, lit: p => { p.oval(19, 14, 5, 3, '#ffe9a0', 0.4); p.rect(16, 13, 6, 2, '#fffbe0'); } },
  cards: { w: 30, h: 34, outline: true, draw: p => { p.box(14, 22, 2, 11, ...WOOD); p.box(1, 1, 28, 22, '#b08a5a', '#d8b888', '#7a5a34'); for (let i = 0; i < 6; i++) { p.rect(3 + i % 3 * 9, 4 + Math.floor(i / 3) * 9, 7, 6, i === 4 ? '#ffe08a' : PAPER[0]); p.dot(6 + i % 3 * 9, 3 + Math.floor(i / 3) * 9, '#c8342c'); } } },
  postcard: { w: 15, h: 11, outline: true, draw: p => { p.box(1, 1, 13, 9, '#cfe4f0', '#ffffff', '#7fa0b4'); p.line(2, 8, 6, 3, '#ffffff'); p.line(6, 3, 12, 8, '#ffffff'); p.dot(10, 3, '#f0c04a'); } },
  hook: { w: 16, h: 28, outline: true, draw: p => { p.rect(5, 1, 6, 2, '#6d7880'); p.rect(8, 3, 1, 4, '#6b4a34'); for (let i = 0; i < 14; i++) p.rect(6 + (i > 10 ? 1 : 0), 7 + i, i > 10 ? 3 : 5, 1, i % 4 ? '#2f7f8c' : '#6fc0c8'); p.rect(8, 21, 1, 4, '#6b4a34'); } },
  drawing: { w: 24, h: 21, outline: true, draw: p => { p.box(1, 1, 22, 19, ...PAPER); p.rect(5, 5, 12, 10, '#e8a87a'); p.rect(8, 7, 5, 4, '#7fc0e0'); p.rect(6, 12, 10, 1, '#8a3540'); for (let x = 6; x < 16; x += 2) p.rect(x, 12, 1, 3, '#8a3540'); p.rect(18, 3, 3, 3, '#f0c04a'); p.rect(10, 9, 2, 3, '#a87048'); p.line(3, 16, 20, 16, '#5a9a4a'); } },
  /** Under planks, and open again. */
  well: {
    w: 44, h: 40, frames: 2, outline: true,
    draw: (p, frame) => {
      p.oval(22, 30, 19, 7, '#8a7a68');
      if (!frame) { for (let i = 0; i < 6; i++) p.rect(6 + i * 5, 25 + i % 2, 5, 9, i % 2 ? '#8a6a44' : '#a0784f'); p.specks(4, 24, 34, 12, ['#7fa04a', '#5f8038'], 40, 3); return; }
      p.oval(22, 28, 18, 6, '#b8a890');
      p.oval(22, 28, 14, 4, '#26323a');
      p.rect(14, 30, 12, 1, '#5a8a9a');
      for (const x of [6, 36]) p.box(x, 6, 2, 23, ...WOOD);
      p.box(4, 4, 36, 3, ...WOOD);
      p.rect(22, 7, 1, 15, '#e0cfa0');
      p.box(19, 20, 7, 6, ...STEEL);
    },
  },
  bench: { w: 58, h: 30, outline: true, draw: p => { p.box(3, 14, 52, 5, '#f07c1e', '#ffb06a', '#a8500c'); for (const x of [6, 49]) p.box(x, 19, 3, 10, '#5a5f66', '#8d959c', '#33363f'); board(p, 11, 1, 36, 12, '#33405f', '10 MORE', '#ffce5a'); } },
  register: { w: 24, h: 24, outline: true, draw: p => { p.box(2, 13, 20, 10, ...WOOD); p.box(1, 3, 22, 11, '#7a2f3a', '#a85060', '#4a1a22'); p.rect(2, 4, 10, 9, PAPER[0]); p.rect(12, 4, 10, 9, PAPER[1]); lines(p, 3, 5, 8, 4); lines(p, 13, 5, 8, 2); p.rect(13, 10, 8, 1, '#d2352a'); } },
  plate: { w: 32, h: 13, outline: true, draw: p => { p.box(1, 1, 30, 11, '#d8a83a', '#fff0a8', '#8a6414'); label(p, 16, 4, 'SUSHMA', '#5a3a0a'); } },
};
