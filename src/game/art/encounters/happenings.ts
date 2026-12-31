import { awning, board, bulbs, INK, label, shine, wire, type PieceSet } from '../landmarks/kit.ts';
import type { Pix, Sprite } from '../pix.ts';

const COAT = ['#efe6da', '#ffffff', '#c4b6a4'] as const;

/** Frames: step, step, standing, bowing his head. A wedding horse, dressed better than the guests. */
const horse: Sprite = {
  w: 50, h: 42, frames: 4, outline: true,
  draw: (p, frame) => {
    const [base, light, dark] = COAT;
    const step = frame < 2 ? (frame ? 2 : -2) : 0;
    for (const [x, sway, tone] of [[11, step, dark], [15, -step, base], [30, -step, dark], [34, step, base]] as const) {
      p.rect(x - 1, 23, 4, 7, tone);
      for (const dx of [0, 1]) p.line(x + dx, 29, x + dx + sway, 38, tone);
      p.rect(x + sway, 38, 3, 2, '#5a4a40');
    }
    p.oval(23, 19, 14, 7, base);
    p.oval(21, 17, 11, 3, light);
    p.line(8, 17, 4 - step / 2, 30, '#d9c8b0');
    p.line(9, 17, 5 - step / 2, 31, '#a8967f');
    horseHead(p, frame === 3 ? 9 : 0, base, light, dark);
    p.rect(14, 13, 15, 12, '#c43c4a');
    p.rect(14, 13, 15, 1, '#ff8a7a');
    for (let x = 14; x < 29; x += 3) p.rect(x, 25, 2, 2, '#f0c04a');
    p.box(17, 10, 9, 4, '#e8a13f', '#ffd98a', '#a8641f');
  },
};

function horseHead(p: Pix, drop: number, base: string, light: string, dark: string): void {
  for (let i = 0; i < 9; i++) p.rect(31 + Math.floor(i / 2), 17 - i + Math.floor(drop * i / 8), 9 - Math.floor(i / 4), 4, base);
  p.rect(37, 6 + drop, 7, 6, base);
  p.rect(42, 8 + drop, 6, 5, light);
  p.rect(46, 11 + drop, 2, 1, dark);
  p.dot(42, 8 + drop, INK);
  p.rect(37, 3 + drop, 1, 3, base);
  p.rect(40, 3 + drop, 1, 3, base);
  p.rect(38, 5 + drop, 1, 2, '#c43c4a');
  p.rect(38, 1 + drop, 2, 4, '#f0c04a');
  p.rect(41, 7 + drop, 1, 5, '#c43c4a');
  for (let i = 0; i < 6; i++) p.rect(32 + Math.floor(i / 2), 14 - i + Math.floor(drop * i / 8), 2, 3, '#d9c8b0');
}

const film: PieceSet = {
  'film-camera': {
    w: 26, h: 36, outline: true,
    draw: (p) => {
      for (const [a, b] of [[12, 3], [13, 13], [14, 23]]) p.line(a, 18, b, 35, '#6d747b');
      p.box(6, 8, 14, 9, '#33363f', '#5a606c', '#1f2128');
      p.oval(9, 5, 3, 3, '#4a4e58');
      p.oval(16, 5, 3, 3, '#4a4e58');
      p.box(1, 10, 5, 5, '#26242a', '#6d747b', '#151318');
      p.dot(17, 11, '#e8322c');
    },
  },
  'film-light': {
    w: 22, h: 44, outline: true,
    draw: (p) => { p.rect(10, 14, 2, 22, '#6d747b'); for (const x of [3, 18]) p.line(11, 34, x, 43, '#6d747b'); p.box(3, 2, 16, 12, '#33363f', '#5a606c', '#1f2128'); p.rect(5, 4, 12, 8, '#fff3b0'); },
    lit: (p) => { p.rect(5, 4, 12, 8, '#fffbe0'); },
  },
  'film-poster': {
    w: 40, h: 54, outline: true,
    draw: (p) => {
      for (const x of [6, 32]) p.rect(x, 42, 2, 12, '#6b4a34');
      p.box(1, 1, 38, 43, '#7a2f5a', '#b0608a', '#4a1a38');
      p.oval(15, 17, 8, 9, '#f0903a');
      for (const [x, hair, shirt] of [[10, '#2a2220', '#e8e2d0'], [20, '#211b1a', '#3fa8a0']] as const) { p.rect(x, 12, 6, 7, '#a87048'); p.rect(x, 10, 6, 3, hair); p.rect(x - 1, 19, 8, 9, shirt); }
      p.rect(33, 20, 5, 3, '#b07a52');
      p.rect(36, 16, 2, 5, '#4a7ba8');
      label(p, 20, 31, 'LOVE AT', '#ffe9a8');
      label(p, 20, 37, 'STOP 9', '#ffe9a8');
    },
  },
};

const wedding: PieceSet = {
  // A lamp the size of a hat stand, for walking beside a procession.
  'lamp-pole': {
    w: 20, h: 36, outline: true,
    draw: (p) => { p.rect(9, 12, 2, 22, '#c9a227'); for (const [x, y] of [[4, 6], [10, 3], [15, 6], [7, 9], [12, 9]]) p.oval(x, y, 2, 2, '#fff3b0'); p.rect(4, 11, 12, 1, '#c9a227'); },
    lit: (p) => { for (const [x, y] of [[4, 6], [10, 3], [15, 6], [7, 9], [12, 9]]) p.oval(x, y, 2, 2, '#fff8d8'); },
  },
  drum: {
    w: 16, h: 11, outline: true,
    draw: (p) => { p.box(2, 2, 12, 7, '#c43c33', '#ff8a6a', '#7a1f1b'); p.rect(2, 2, 2, 7, '#f3e3bd'); p.rect(12, 2, 2, 7, '#d9c496'); for (let x = 4; x < 12; x += 2) p.line(x, 2, x + 1, 8, '#f0c04a'); },
  },
  'wedding-gate': {
    w: 112, h: 74, outline: true,
    draw: (p) => {
      for (const x of [2, 100]) { p.box(x, 10, 10, 63, '#c43c4a', '#ff8a8a', '#7a1f2a'); for (let y = 14; y < 72; y += 8) p.rect(x + 1, y, 8, 3, '#f0c04a'); }
      p.box(1, 4, 110, 18, '#e8a13f', '#ffd98a', '#a8641f');
      p.box(22, 6, 68, 13, '#7a1f2a', '#c43c4a', '#4a1018');
      label(p, 56, 10, 'MEERA WEDS KUNAL', '#ffe9a8');
      for (let x = 14; x < 100; x += 6) p.oval(x, 25 + (x % 12 ? 2 : 0), 2, 3, x % 12 ? '#f0903a' : '#f7d23e');
      wire(p, 12, 30, 100, 30, 6);
    },
    lit: (p) => shine(p, bulbs(12, 30, 100, 30, 6)),
  },
  buffet: {
    w: 76, h: 32, outline: true,
    draw: (p) => {
      p.box(1, 12, 74, 19, '#f7ecd0', '#ffffff', '#c9b99a');
      for (let x = 5; x < 72; x += 8) p.oval(x, 17, 3, 2, '#c43c4a');
      for (const [i, food] of ['#c8562a', '#e8c04a', '#7fb84a', '#fff6e2', '#a8562a'].entries()) { p.box(4 + i * 14, 5, 12, 7, '#c9ced0', '#ffffff', '#8d959c'); p.rect(5 + i * 14, 6, 10, 3, food); }
    },
  },
  glasses: { w: 22, h: 10, outline: true, draw: (p) => { p.box(1, 7, 20, 2, '#c9ced0', '#ffffff', '#8d959c'); for (let i = 0; i < 4; i++) p.box(3 + i * 4, 2, 3, 5, '#f7a83a', '#ffe0a0', '#c8762a'); } },
};

const water: PieceSet = {
  flood: {
    w: 150, h: 40,
    draw: (p) => {
      p.oval(74, 20, 72, 18, '#4a5a5e', 0.9);
      p.oval(74, 20, 69, 16, '#5f7478');
      for (const [x, y, w] of [[24, 12, 18], [62, 9, 26], [104, 15, 20], [40, 26, 22], [84, 28, 30]]) p.rect(x, y, w, 1, '#a8c0c4', 0.8);
      for (let i = 0; i < 9; i++) p.oval(12 + i * 15, 21 + i % 2, 5, 2, '#b5673f');
      for (let i = 0; i < 9; i++) p.rect(8 + i * 15, 19 + i % 2, 7, 1, '#e09a6a');
    },
  },
  volcano: {
    w: 20, h: 18, outline: true,
    draw: (p) => { for (let i = 0; i < 11; i++) p.rect(9 - Math.floor(i * 0.7), 4 + i, 3 + Math.floor(i * 0.7) * 2, 1, i % 4 === 2 ? '#8a5c34' : '#a8703f'); p.rect(8, 3, 5, 2, '#e8322c'); p.line(11, 5, 13, 11, '#f0903a'); p.rect(1, 15, 18, 2, '#e8e2d0'); },
  },
  bucket: {
    w: 13, h: 14, frames: 2, outline: true,
    draw: (p, frame) => { p.line(2, 5, 6, 1, '#8d959c'); p.line(10, 5, 6, 1, '#8d959c'); for (let i = 0; i < 8; i++) p.rect(2 + Math.floor(i / 4), 5 + i, 9 - Math.floor(i / 4) * 2, 1, '#2f6fb0'); p.rect(3, 5, 1, 7, '#8fc0f0'); if (frame) p.rect(2, 4, 9, 2, '#a8e0f4'); },
  },
  leak: {
    w: 14, h: 16, frames: 3,
    draw: (p, frame) => { for (let i = 0; i < 12; i++) p.rect(2 + Math.round((i * i) / 18), 1 + i, 2, 1, (i + frame) % 3 ? '#8fd0e6' : '#ffffff'); p.oval(9, 14, 3 + frame % 2, 1, '#c8ecf6', 0.8); },
  },
  'water-stall': {
    w: 66, h: 52, outline: true,
    draw: (p) => {
      for (const x of [4, 60]) p.box(x, 8, 2, 43, '#a0784f', '#c99a6b', '#6b4a34');
      awning(p, 1, 1, 64, 8, '#2f8fc0', '#e8f4f8');
      board(p, 12, 13, 42, 10, '#f4f7f8', 'FREE WATER', '#2f5a9a');
      p.box(6, 38, 54, 13, '#a0784f', '#c99a6b', '#6b4a34');
      for (const x of [13, 27, 41]) { p.oval(x, 33, 6, 5, '#b5673f'); p.oval(x - 2, 31, 2, 2, '#e09a6a'); p.rect(x - 3, 26, 6, 2, '#d08255'); }
      for (let i = 0; i < 3; i++) p.rect(50 + i * 3, 34, 2, 4, '#dfe6ea');
    },
  },
};

const creatures: PieceSet = {
  horse,
  // Frames: tongue in, tongue out.
  snake: {
    w: 26, h: 12, frames: 2, outline: true,
    draw: (p, frame) => { for (let x = 0; x < 19; x++) { const y = 7 + Math.round(Math.sin(x / 2.6) * 2.4); p.rect(2 + x, y, 1, 2, x % 4 === 1 ? '#c9a85a' : '#7a6a3a'); } p.rect(20, 4, 4, 3, '#7a6a3a'); p.dot(22, 5, INK); if (frame) p.rect(24, 6, 2, 1, '#e8322c'); },
  },
  // Somebody else’s, and at the moment nobody’s.
  'old-scooter': {
    w: 36, h: 26, outline: true,
    draw: (p) => {
      for (const x of [8, 28]) { p.oval(x, 20, 4, 4, '#26242a'); p.oval(x, 20, 1, 1, '#c9ced0'); }
      p.box(3, 11, 15, 7, '#e8a13f', '#ffd98a', '#a8641f');
      p.box(5, 8, 13, 3, '#33363f', '#5a606c', '#1f2128');
      p.rect(17, 16, 9, 3, '#a8641f');
      p.box(24, 7, 5, 11, '#e8a13f', '#ffd98a', '#a8641f');
      p.line(25, 7, 23, 2, '#8d959c');
      p.rect(21, 2, 5, 2, '#33363f');
      p.rect(28, 8, 3, 3, '#fff3b0');
    },
  },
  sack: { w: 16, h: 17, outline: true, draw: (p) => { p.oval(8, 10, 6, 5, '#cbb083'); p.rect(6, 2, 5, 4, '#cbb083'); p.rect(5, 5, 7, 1, '#7a4a2a'); p.oval(6, 9, 2, 2, '#e8d8a8'); } },
  loft: {
    w: 42, h: 58, outline: true,
    draw: (p) => {
      for (const x of [7, 32]) p.box(x, 34, 3, 23, '#a0784f', '#c99a6b', '#6b4a34');
      p.box(3, 8, 36, 28, '#3f8fa0', '#8fd0dc', '#28606e');
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { p.rect(6 + c * 11, 12 + r * 11, 8, 8, '#26323a'); p.rect(6 + c * 11, 19 + r * 11, 8, 1, '#e8d8a8'); }
      for (const [x, y] of [[8, 15], [30, 26]]) { p.oval(x + 1, y + 1, 2, 2, '#b9c0cc'); p.dot(x + 2, y - 1, '#8d94a4'); }
      p.box(1, 3, 40, 6, '#c8563a', '#f08a6a', '#8a3420');
    },
  },
  flag: { w: 24, h: 34, frames: 2, outline: true, draw: (p, frame) => { p.line(3, 33, 9, 2, '#c99a6b'); for (let i = 0; i < 12; i++) p.rect(10 + i, 3 + Math.round(Math.sin(i / 2.5 + frame * 2)), 1, 7, i % 4 ? '#e8322c' : '#ff8a6a'); } },
};

/** ₹90 down to ₹20 in fives: the clock of the whole business. */
export const PRICES = Array.from({ length: 15 }, (_, i) => 90 - i * 5);

const market: PieceSet = {
  'price-board': { w: 34, h: 30, frames: PRICES.length, outline: true, draw: (p, frame) => { p.rect(16, 18, 2, 12, '#6b4a34'); p.box(1, 1, 32, 18, '#26323a', '#5a6a74', '#151d22'); label(p, 17, 3, 'PRICE', '#a8c0c4'); big(p, 10, 8, String(PRICES[frame])); } },
  crates: {
    w: 62, h: 30, outline: true,
    draw: (p) => {
      for (const [x, y, food, light] of [[1, 15, '#d2352a', '#ff7a6a'], [21, 15, '#4f8a3a', '#8fc060'], [41, 15, '#b0607a', '#e0a0b0'], [11, 3, '#e8a13f', '#ffd98a'], [31, 3, '#e8e2d0', '#ffffff']] as const) {
        for (let i = 0; i < 5; i++) { p.oval(x + 3 + i * 3, y + 3, 2, 2, food); p.dot(x + 2 + i * 3, y + 2, light); }
        p.box(x, y + 5, 20, 8, '#c99a6b', '#e8c08a', '#8a5c34');
        p.rect(x + 1, y + 8, 18, 1, '#8a5c34');
      }
    },
  },
};

function big(p: Pix, x: number, y: number, digits: string): void {
  for (const [dx, ink] of [[1, '#6a4a10'], [0, '#ffce5a']] as const) p.text(x + dx + 3, y + 2 + dx, digits, ink);
  p.rect(x - 4, y + 4, 4, 1, '#ffce5a');
  p.rect(x + 14, y + 4, 4, 1, '#ffce5a');
}

const play: PieceSet = {
  goal: {
    w: 92, h: 42, outline: true,
    draw: (p) => {
      for (let x = 6; x < 87; x += 5) p.line(x, 6, x, 32, '#dfe6ea', 0.7);
      for (let y = 8; y < 33; y += 5) p.rect(5, y, 82, 1, '#dfe6ea', 0.7);
      for (const x of [2, 87]) p.box(x, 3, 3, 38, '#c99a6b', '#f0c890', '#8a5c34');
      p.box(2, 2, 88, 3, '#c99a6b', '#f0c890', '#8a5c34');
    },
  },
  ball: { w: 9, h: 9, frames: 2, outline: true, draw: (p, frame) => { p.oval(4, 4, 3, 3, '#f4f7f8'); for (const [x, y] of frame ? [[3, 2], [5, 5]] : [[5, 3], [2, 5]]) p.rect(x, y, 2, 1, '#33363f'); } },
  speaker: { w: 17, h: 23, outline: true, draw: (p) => { p.box(1, 1, 15, 21, '#33363f', '#6d747b', '#1a1c22'); p.oval(8, 7, 3, 3, '#8d959c'); p.oval(8, 15, 5, 5, '#5a606c'); p.oval(8, 15, 2, 2, '#26242a'); } },
  candle: { w: 9, h: 13, frames: 2, outline: true, draw: (p, frame) => { p.rect(3, 6, 3, 6, '#fff6e2'); p.rect(3 + frame % 2, 2, 2, 4, '#f0903a'); p.dot(4, 3, '#fff3b0'); }, lit: (p) => { p.rect(3, 2, 2, 4, '#ffe9a0'); } },
  crater: {
    w: 52, h: 20, frames: 2,
    draw: (p, frame) => {
      p.oval(25, 10, 23, 8, '#4a4650');
      if (frame) { p.oval(25, 10, 21, 7, '#5f5a66'); p.specks(8, 5, 34, 11, ['#7a7480', '#4a4650'], 60, 3); p.oval(37, 6, 1, 1, '#f0903a'); return; }
      p.oval(25, 10, 21, 7, '#2a2630');
      p.oval(27, 12, 16, 5, '#5f7478');
      p.rect(18, 10, 14, 1, '#a8c0c4');
      p.specks(4, 3, 42, 14, ['#7a7480', '#8a8490'], 26, 5);
    },
  },
  gravel: { w: 34, h: 18, outline: true, draw: (p) => { p.oval(17, 11, 15, 5, '#a89a84'); p.oval(16, 8, 10, 5, '#c4b69c'); p.specks(5, 4, 24, 11, ['#8a7d68', '#dccfb4'], 50, 4); p.line(24, 10, 31, 1, '#c99a6b'); p.rect(21, 9, 5, 4, '#8d959c'); } },
};

export const happenings: PieceSet = {
  ...film, ...wedding, ...water, ...creatures, ...market, ...play,
  microphone: { w: 7, h: 11, outline: true, draw: (p) => { p.oval(3, 3, 2, 2, '#e8322c'); p.rect(3, 5, 1, 5, '#33363f'); } },
  'shoulder-camera': { w: 18, h: 11, outline: true, draw: (p) => { p.box(1, 3, 12, 7, '#33363f', '#6d747b', '#1a1c22'); p.rect(13, 5, 4, 4, '#5a606c'); p.rect(4, 1, 6, 2, '#33363f'); p.dot(3, 5, '#e8322c'); } },
  sheet: { w: 10, h: 9, frames: 3, outline: true, draw: (p, frame) => { if (frame === 1) p.rect(1, 3, 8, 3, '#fbf5e6'); else { p.rect(2, 1, 6, 7, '#fbf5e6'); for (const y of [2, 4, 6]) p.rect(3, y, 4 - frame / 2, 1, '#8d94a4'); } } },
  tarpaulin: {
    w: 104, h: 62, outline: true,
    draw: (p) => { for (const x of [3, 99]) p.box(x, 10, 2, 51, '#a0784f', '#c99a6b', '#6b4a34'); for (let i = 0; i < 14; i++) p.rect(1 + Math.floor(i / 4), 2 + i, 102 - Math.floor(i / 4) * 2, 1, i < 2 ? '#7fb8e8' : i > 11 ? '#1f4a7a' : '#2f6fb0'); for (let x = 14; x < 100; x += 18) p.line(x, 3, x + 4, 15, '#1f4a7a'); },
  },
};
