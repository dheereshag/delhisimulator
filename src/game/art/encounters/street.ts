import { awning, board, INK, label, title, type PieceSet } from '../landmarks/kit.ts';
import type { Pix, Sprite } from '../pix.ts';

const WOOD = ['#a0784f', '#c99a6b', '#6b4a34'] as const;
const PAPER = '#fbf5e6';

/** A trestle table with a cloth down to the ground. */
function table(p: Pix, x: number, y: number, w: number, h: number, cloth: string, light: string, dark: string): void {
  p.box(x, y, w, h, cloth, light, dark);
  p.rect(x, y + 4, w, 1, dark, 0.6);
  for (let i = 5; i < w - 2; i += 7) p.rect(x + i, y + 6, 1, h - 7, dark, 0.45);
}

/** Two bamboo poles and a cloth banner between them. */
function banner(p: Pix, x: number, y: number, w: number, foot: number, cloth: string, ink: string, lines: readonly string[]): void {
  for (const pole of [x, x + w - 2]) p.box(pole, y, 2, foot - y, WOOD[0], WOOD[1], WOOD[2]);
  const h = lines.length * 7 + 5;
  p.box(x + 1, y + 2, w - 2, h, cloth, '#ffffff', INK);
  for (const [i, line] of lines.entries()) label(p, x + w / 2, y + 5 + i * 7, line, ink);
}

const parcel = (p: Pix, x: number, y: number, w: number, h: number): void => {
  p.box(x, y, w, h, '#c08a54', '#e0b27a', '#8a5c34');
  p.rect(x + Math.floor(w / 2) - 1, y, 3, h, '#e8d8a8');
  p.rect(x + 2, y + h - 5, 4, 3, PAPER);
};

/** What the magician's three cups look like, one at a time. */
const cup: Sprite = {
  w: 11, h: 11, outline: true,
  draw: (p) => {
    for (let i = 0; i < 9; i++) p.rect(3 - Math.floor(i / 3), 1 + i, 5 + Math.floor(i / 3) * 2, 1, i === 1 ? '#f0c04a' : '#c8342c');
    p.rect(3, 2, 1, 7, '#ff8a6a');
  },
};

const SIGNS = ['SLOW DOWN', 'BUMP NOW', 'OUR LANE', '20 KMH'];

/** Frames: the four things they agreed on. */
const placard: Sprite = {
  w: 42, h: 27, frames: SIGNS.length, outline: true,
  draw: (p, frame) => {
    p.rect(20, 11, 2, 16, WOOD[1]);
    p.box(1, 1, 40, 11, frame % 2 ? '#f0c04a' : PAPER, '#ffffff', '#8f8374');
    label(p, 21, 4, SIGNS[frame], '#b5312a');
  },
};

const NOTICES: ReadonlyArray<readonly string[]> = [['NOTICE', 'NO SITTING', 'NO STANDING', 'NO LAUGHING', 'AFTER 9 PM'], ['NOTICE', 'SIT', 'STAND', 'LAUGH', 'SIGNED ALL']];

/** Frames: as the association left it, and as everybody else did. */
const notice: Sprite = {
  w: 58, h: 56, frames: 2, outline: true,
  draw: (p, frame) => {
    for (const x of [7, 48]) p.box(x, 42, 3, 14, WOOD[0], WOOD[1], WOOD[2]);
    p.box(1, 1, 56, 44, WOOD[0], WOOD[1], WOOD[2]);
    p.rect(4, 4, 50, 38, frame ? '#2f6a4f' : '#3a5a4a');
    p.box(6, 5, 46, 36, frame ? '#fff3c8' : PAPER, '#ffffff', '#c9bfa8');
    for (const [i, line] of NOTICES[frame].entries()) label(p, 29, 6 + i * 6, line, i ? '#3a3038' : '#b5312a');
    if (frame) for (const [i, ink] of ['#2f5ab0', '#b0409a', '#3f8f5a', '#c8342c'].entries()) p.line(8 + i * 11, 38, 14 + i * 11, 37 - i % 2, ink);
  },
};

/** The jobs desk: folding table, banner, and a cardboard aeroplane. */
const airportDesk: Sprite = {
  w: 88, h: 56, outline: true,
  draw: (p) => {
    banner(p, 1, 1, 86, 54, '#2f6fb0', '#ffffff', ['AIRPORT JOBS TODAY', 'UNIFORM FEE ONLY']);
    table(p, 18, 36, 52, 19, '#e8e2d0', '#ffffff', '#b8ad94');
    p.rect(24, 33, 12, 3, PAPER);
    p.rect(25, 32, 12, 2, '#ffffff');
    p.rect(50, 30, 14, 3, '#dfe6ea');
    p.line(54, 30, 50, 25, '#dfe6ea');
    p.line(58, 31, 53, 35, '#9fb0ba');
    p.rect(63, 28, 2, 3, '#c43c33');
  },
};

const lifeAdvice: Sprite = {
  w: 72, h: 54, outline: true,
  draw: (p) => {
    banner(p, 1, 1, 70, 52, '#f0c04a', '#7a2f3a', ['LIFE ADVICE', 'FREE AND WORTH IT']);
    table(p, 12, 36, 46, 17, '#a83a3a', '#d9685c', '#6d2424');
    p.box(18, 31, 7, 5, '#3f7a8a', '#8fc8d6', '#28525e');
    p.rect(34, 33, 14, 3, PAPER);
    p.line(46, 35, 50, 30, '#2f5ab0');
  },
};

const PIECES: Record<string, readonly string[]> = {
  k: ['00100', '01110', '00100', '01110', '11111'], q: ['10101', '10101', '01110', '01110', '11111'], r: ['10101', '11111', '01110', '01110', '11111'],
  b: ['00100', '01110', '01110', '00100', '11111'], n: ['01100', '11110', '01110', '00110', '11111'], p: ['00000', '00100', '01110', '00100', '01110'],
};

/** Three positions with a mate in one in each. Capitals are white. */
export const POSITIONS: ReadonlyArray<Readonly<Record<string, string>>> = [
  { g8: 'k', f7: 'p', g7: 'p', h7: 'p', a1: 'R', g1: 'K', f2: 'P', g2: 'P', c6: 'p', b7: 'p' },
  { h8: 'k', g6: 'K', f1: 'Q', c4: 'r', a7: 'p' },
  { g8: 'k', f8: 'r', f7: 'p', g6: 'p', h7: 'p', f6: 'B', h6: 'Q', g1: 'K', h2: 'P', b7: 'b' },
];
const CELL = 9;

/** Frames: the three positions, large enough to think about. */
const chessView: Sprite = {
  w: CELL * 8 + 14, h: CELL * 8 + 14, frames: POSITIONS.length, outline: true,
  draw: (p, frame) => {
    p.box(1, 1, CELL * 8 + 12, CELL * 8 + 12, '#6b4a34', '#a0784f', '#3f2a1c');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) p.rect(9 + x * CELL, 3 + y * CELL, CELL, CELL, (x + y) % 2 ? '#7f9a6a' : '#efe6cf');
    for (let i = 0; i < 8; i++) {
      p.text(4, 5 + i * CELL, String(8 - i), '#efe6cf');
      p.text(12 + i * CELL, 7 + CELL * 8, 'ABCDEFGH'[i], '#efe6cf');
    }
    for (const [square, piece] of Object.entries(POSITIONS[frame])) chessPiece(p, 11 + (square.charCodeAt(0) - 97) * CELL, 5 + (8 - Number(square[1])) * CELL, piece);
  },
};

function chessPiece(p: Pix, x: number, y: number, piece: string): void {
  const white = piece !== piece.toLowerCase();
  const rows = PIECES[piece.toLowerCase()];
  if (white) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) paint(p, rows, x + dx, y + dy, '#2a2024');
  paint(p, rows, x, y, white ? '#ffffff' : '#2a2024');
}

const paint = (p: Pix, rows: readonly string[], x: number, y: number, color: string): void =>
  rows.forEach((row, j) => [...row].forEach((bit, i) => { if (bit === '1') p.dot(x + i, y + j, color); }));

const chessTable: Sprite = {
  w: 30, h: 22, outline: true,
  draw: (p) => {
    for (const x of [5, 23]) p.rect(x, 9, 2, 12, WOOD[2]);
    p.box(2, 4, 26, 7, WOOD[0], WOOD[1], WOOD[2]);
    for (let x = 0; x < 8; x++) for (let y = 0; y < 3; y++) p.rect(7 + x * 2, 5 + y, 2, 1, (x + y) % 2 ? '#7f9a6a' : '#efe6cf');
    for (const [x, ink] of [[8, '#ffffff'], [12, '#2a2024'], [17, '#ffffff'], [20, '#2a2024']] as const) p.rect(x, 3, 1, 3, ink);
  },
};

/** The box camera and its black cloth. He lives under the cloth. */
const boxCamera: Sprite = {
  w: 24, h: 33, outline: true,
  draw: (p) => {
    for (const [x1, x2] of [[11, 3], [12, 12], [13, 21]]) p.line(x1, 16, x2, 32, WOOD[1]);
    p.box(5, 5, 14, 12, WOOD[0], WOOD[1], WOOD[2]);
    p.oval(12, 11, 3, 3, '#26242a');
    p.dot(11, 10, '#8fd0e6');
    p.rect(3, 2, 18, 4, '#26242a');
    p.rect(17, 5, 5, 9, '#1a181d');
    p.rect(4, 2, 12, 1, '#4a4650');
  },
};

const TILES = ['#a87048', '#8f5b38', '#c28a60', '#7d4e33', '#b67d54', '#96623e'];

/** Frames: strangers looking serious, and the same with one more. */
const portraits: Sprite = {
  w: 38, h: 46, frames: 2, outline: true,
  draw: (p, frame) => {
    for (const x of [6, 29]) p.rect(x, 32, 2, 13, WOOD[2]);
    p.box(1, 1, 36, 33, '#26242a', '#4a4650', '#151318');
    label(p, 19, 3, 'PHOTO 30', '#f0c04a');
    for (const [i, skin] of TILES.entries()) {
      const [x, y] = [4 + (i % 3) * 11, 10 + Math.floor(i / 3) * 12];
      const his = frame === 1 && i === 4;
      p.rect(x, y, 9, 10, his ? '#ffe9a8' : '#d9d4c6');
      p.rect(x + 3, y + 2, 3, 4, skin);
      p.rect(x + 3, y + 1, 3, 1, '#2a2220');
      p.rect(x + 2, y + 6, 5, 4, his ? '#4a7ba8' : '#6d6a62');
    }
  },
};

/** Drawn on the pavement by somebody small: him, arms up, and a balloon. */
const chalk: Sprite = {
  w: 44, h: 22,
  draw: (p) => {
    const [white, pink, blue] = ['#fff6e2', '#ff9ab8', '#a8dcf0'];
    p.oval(17, 5, 3, 2, white);
    p.dot(16, 5, '#6d6a62');
    p.dot(18, 5, '#6d6a62');
    p.line(17, 8, 17, 14, blue);
    p.line(17, 10, 9, 6, blue);
    p.line(17, 10, 25, 6, blue);
    p.line(17, 14, 13, 19, white);
    p.line(17, 14, 21, 19, white);
    p.oval(33, 5, 4, 4, pink, 0.85);
    p.line(25, 6, 32, 9, white);
    p.text(2, 15, 'HERO', pink);
    for (const [x, y] of [[4, 4], [40, 14], [30, 17]]) p.oval(x, y, 1, 1, white, 0.7);
  },
};

const helpline: Sprite = {
  w: 36, h: 44, outline: true,
  draw: (p) => {
    for (const x of [6, 28]) p.rect(x, 30, 2, 14, WOOD[2]);
    p.box(1, 1, 34, 32, PAPER, '#ffffff', '#c9bfa8');
    p.rect(2, 2, 32, 8, '#b5312a');
    label(p, 18, 3, 'HANG UP', '#ffffff');
    label(p, 18, 12, 'THEN', '#3a3038');
    label(p, 18, 18, 'DIAL', '#3a3038');
    label(p, 18, 24, '1930', '#2f5ab0');
  },
};

const wallet: Sprite = {
  w: 11, h: 9, outline: true,
  draw: (p) => {
    p.box(1, 2, 9, 6, '#7a4a2a', '#a8703f', '#4f2e18');
    p.rect(3, 1, 6, 2, '#8fc060');
    p.rect(7, 4, 2, 2, '#f0c04a');
  },
};

export const streetProps = {
  wallet, cup, placard, notice, 'airport-desk': airportDesk, advice: lifeAdvice, 'chess-view': chessView, 'chess-table': chessTable,
  'box-camera': boxCamera, portraits, chalk, helpline,
  parcel: { w: 16, h: 14, outline: true, draw: (p) => parcel(p, 1, 1, 14, 12) },
  'thank-you': {
    w: 24, h: 18, outline: true,
    draw: (p) => {
      p.box(3, 6, 18, 11, '#e8608a', '#ffb0c8', '#a83a5e');
      p.rect(11, 6, 3, 11, '#f0c04a');
      p.oval(9, 4, 3, 2, '#f0c04a');
      p.oval(15, 4, 3, 2, '#f0c04a');
      p.box(2, 11, 10, 5, PAPER, '#ffffff', '#c9bfa8');
      p.rect(4, 13, 6, 1, '#b5312a');
    },
  },
  balloon: {
    w: 17, h: 34, outline: true,
    draw: (p) => {
      for (let y = 17; y < 33; y++) p.dot(8 + Math.round(Math.sin(y / 3)), y, '#d9d4c6');
      p.oval(8, 8, 6, 7, '#e8322c');
      p.oval(6, 5, 2, 2, '#ff8a7a');
      p.dot(5, 4, '#ffffff');
      p.rect(7, 16, 3, 1, '#a81f1f');
    },
  },
  sunglasses: { w: 13, h: 7, outline: true, draw: (p) => { p.rect(1, 1, 11, 1, '#33363f'); for (const x of [1, 7]) { p.rect(x, 2, 5, 3, '#26242a'); p.dot(x + 1, 2, '#8fd0e6'); } } },
  snackCart: {
    w: 48, h: 46, outline: true,
    draw: (p) => {
      for (const x of [4, 42]) p.rect(x, 8, 2, 26, WOOD[2]);
      awning(p, 1, 1, 46, 8, '#2f8f7a', '#fff1cf');
      p.box(3, 26, 42, 11, '#e08a2a', '#ffc46a', '#9a5214');
      label(p, 24, 29, 'PEANUTS', '#5a2a10');
      for (let i = 0; i < 5; i++) p.box(5 + i * 8, 19, 6, 7, '#cfe3e6', '#ffffff', '#8fa8ae');
      for (let i = 0; i < 5; i++) p.rect(6 + i * 8, 21, 4, 4, ['#d9a05a', '#c8342c', '#e8d8a8', '#7fb84a', '#f0c04a'][i]);
      for (const x of [11, 36]) { p.oval(x, 40, 4, 4, '#2a2428'); p.oval(x, 40, 1, 1, '#c9ced0'); }
    },
  },
  suitcase: {
    w: 15, h: 18, outline: true,
    draw: (p) => { p.rect(6, 1, 4, 5, '#8d959c'); p.clear(7, 2, 2, 3); p.box(2, 5, 11, 11, '#3f7a8a', '#7fc0ce', '#28525e'); p.rect(5, 6, 1, 9, '#28525e'); p.rect(9, 6, 1, 9, '#28525e'); for (const x of [3, 10]) p.rect(x, 16, 2, 1, INK); },
  },
  'plastic-chair': {
    w: 14, h: 19, frames: 2, outline: true,
    draw: (p, frame) => {
      const [base, dark] = frame ? ['#2f6fb0', '#1f4a7a'] : ['#c8342c', '#8a1f1b'];
      p.rect(3, 1, 8, 9, base);
      for (const x of [5, 8]) p.rect(x, 3, 1, 5, dark);
      p.rect(2, 10, 10, 3, base);
      p.rect(2, 12, 10, 1, dark);
      for (const x of [2, 11]) p.rect(x, 13, 1, 5, dark);
    },
  },
  'cup-table': {
    w: 58, h: 24, outline: true,
    draw: (p) => { table(p, 2, 4, 54, 19, '#5a3a8a', '#8d6ac0', '#3a2460'); for (let i = 0; i < 6; i++) p.dot(8 + i * 8, 14 + i % 2 * 3, '#f0c04a'); },
  },
  egg: { w: 8, h: 8, outline: true, draw: (p) => { p.oval(4, 4, 2, 2, '#fff6e2'); p.dot(3, 3, '#ffffff'); p.dot(5, 6, '#d9c8a8'); } },
  'hole-sign': { w: 40, h: 26, outline: true, draw: (p) => { p.rect(19, 13, 2, 12, WOOD[2]); board(p, 1, 1, 38, 13, '#f0c04a', 'MENDED', '#5a2a10'); p.rect(4, 11, 32, 1, '#3f8f5a'); } },
  'free-camp': {
    w: 96, h: 62, outline: true,
    draw: (p) => {
      for (const x of [4, 90]) p.box(x, 12, 2, 49, '#c9ced0', '#ffffff', '#8d959c');
      awning(p, 1, 1, 94, 11, '#f4f7f8', '#e06a6a');
      p.box(18, 15, 60, 14, '#b5312a', '#e06a55', '#7a1f1b');
      title(p, 48, 17, 'BLOOD', '#ffffff', '#7a1f1b');
      p.box(12, 44, 40, 5, '#8fb8c8', '#cfe8f0', '#5a8a9a');
      p.rect(12, 41, 9, 4, '#ffffff');
      for (const x of [14, 48]) p.rect(x, 49, 2, 11, '#8d959c');
      p.box(64, 42, 22, 18, '#f4f7f8', '#ffffff', '#b8c4ca');
      p.rect(68, 38, 5, 4, '#f0c04a');
      p.rect(76, 37, 4, 5, '#e08a2a');
    },
  },
} satisfies PieceSet;
