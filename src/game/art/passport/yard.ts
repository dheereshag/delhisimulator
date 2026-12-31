import { ring } from '../../district.ts';
import type { Rect } from '../../map.ts';
import { awning, board, INK, label, leaves, pot, tin, title, wire, type Piece, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { PLOT, YARD } from './plan.ts';

const WALL = { base: '#d8c9a4', light: '#ebdfc0', dark: '#b5a37e', stain: '#a08f6c' } as const;
const GREEN = { base: '#5f8f78', light: '#7fae95', dark: '#3f6a58' } as const;
const GLASS = ['#7d98a0', '#5c7680', '#a7bfc4'] as const;

/** Paving with a yellow line that everybody stands beside. */
export const ground: Piece = {
  w: PLOT[2], h: PLOT[3],
  draw: p => {
    const [, , w, h] = PLOT;
    p.rect(0, 0, w, h, '#bcae93');
    for (let y = 0, row = 0; y < h; y += 11, row++) for (let x = -(row % 2) * 9; x < w; x += 18) {
      if ((x * 3 + row * 7) % 5 === 0) p.rect(x + 1, y + 1, 16, 9, (row + x) % 2 ? '#c8bba1' : '#b0a185');
      p.rect(x, y, 1, 11, '#a39478');
      p.rect(x, y, 18, 1, '#a39478');
    }
    p.specks(0, 150, w, h - 150, ['#97886c', '#cfc3aa', '#8a9a5a'], 110, 5, 0.8);
    p.rect(0, 0, w, 6, '#a87a60');
    p.rect(0, 0, 5, h, '#a87a60');
    p.rect(0, 0, w, 1, '#ecd3b4');
    p.rect(0, 0, 1, h, '#ecd3b4');
    p.rect(0, h - 5, w, 5, '#a87a60');
    p.rect(0, h - 5, w, 1, '#ecd3b4');
    lane(p);
    road(p);
  },
};

/** The far kerb of the ring road’s footpath takes a bite out of it. */
const KERB = 797;
function road(p: Pix): void {
  const [x, y, w, h] = PLOT;
  for (let j = 0; j < h; j++) {
    const edge = Math.round(ring.x - Math.sqrt(KERB ** 2 - (y + j - ring.y) ** 2) - x);
    p.clear(edge, j, Math.max(0, w - edge), 1);
  }
}

function lane(p: Pix): void {
  const [x, y] = [YARD.house.x - PLOT[0] - 13, YARD.house.y - PLOT[1] + 6];
  for (const dx of [0, 26]) for (let j = 0; j < 46; j++) if (j % 13 < 10) p.rect(x + dx, y + j, 2, 1, '#e8c24a', 0.85);
  p.text(x + 5, y + 36, 'LINE', '#e8c24a');
  p.oval(x + 90, y + 58, 14, 5, '#8f8068', 0.5);
}

function floorOfWindows(p: Pix, y: number, seed: number): void {
  for (let i = 0; i < 5; i++) {
    const x = 9 + i * 29;
    if (i === 2) continue;
    p.rect(x, y, 19, 16, WALL.dark);
    p.rect(x + 1, y + 1, 17, 14, GLASS[(i + seed) % 2]);
    p.rect(x + 2, y + 2, 6, 5, GLASS[2]);
    p.rect(x + 9, y + 1, 1, 14, '#6b5f49');
    p.rect(x - 1, y + 16, 21, 2, WALL.light);
    if ((i + seed) % 3 === 0) cooler(p, x + 3, y + 6);
    if ((i + seed) % 3 === 1) for (let j = 0; j < 3; j++) p.rect(x + 2, y + 13 - j * 2, 15 - j * 3, 2, ['#c9a76a', '#b58f52', '#d8bd88'][j]);
    p.rect(x + 4 + seed, y + 18, 2, 9 + (i * 5) % 7, WALL.stain, 0.5);
  }
}

function cooler(p: Pix, x: number, y: number): void {
  p.rect(x, y, 13, 10, '#8a949a');
  p.rect(x, y, 13, 1, '#c1cacf');
  for (let i = 0; i < 4; i++) p.rect(x + 1, y + 2 + i * 2, 11, 1, '#5a646a');
}

/** How much light a window with somebody in it may give, so that he can still be seen. */
const GLOW = 0.45;
const DOOR: Rect = [62, 91, 26, 33];

/** Four storeys, of which two work. */
const house: Piece = {
  w: 150, h: 134, shade: 150,
  solid: [[-74, -42, 148, 42]],
  lamps: [{ x: 0, y: -26, scale: 1.1, tint: 0x6f8262 }],
  draw: p => {
    p.rect(1, 8, 148, 126, INK);
    p.rect(2, 9, 146, 124, WALL.base);
    p.rect(2, 9, 146, 3, WALL.light);
    p.rect(140, 12, 8, 121, WALL.dark);
    for (let x = 2; x < 146; x += 9) p.rect(x, 4, 6, 6, WALL.light);
    p.rect(2, 7, 146, 2, WALL.dark);
    for (const [i, y] of [16, 42, 66].entries()) floorOfWindows(p, y, i);
    p.specks(2, 12, 138, 78, [WALL.stain, WALL.light], 120, 9, 0.45);
    p.rect(60, 12, 30, 72, GREEN.base);
    p.rect(60, 12, 1, 72, GREEN.light);
    p.rect(88, 12, 2, 72, GREEN.dark);
    for (let y = 16; y < 80; y += 8) for (let x = 64; x < 86; x += 6) p.rect(x, y, 4, 5, GREEN.dark);
    p.rect(2, 88, 146, 45, GREEN.base);
    p.rect(2, 88, 146, 1, GREEN.light);
    sign(p);
    entrance(p, false);
    records(p, false);
    noticeboard(p);
    flag(p);
  },
  lit: p => {
    entrance(p, true);
    records(p, true);
    for (const [x, y] of [[9, 42], [125, 16]]) {
      p.rect(x + 1, y + 1, 17, 14, '#e8efb8');
      p.rect(x + 9, y + 1, 1, 14, '#6b5f49');
    }
    // One tube light, and everybody who loves it.
    p.rect(66, 91, 18, 2, '#ffffff');
    p.rect(60, 93, 30, 8, '#d8f2c8', 0.25);
    for (const [x, y] of [[55, 94], [70, 96], [57, 99], [78, 95], [93, 93], [95, 98]]) p.rect(x, y, 2, 1, '#fffbe0');
  },
};

function sign(p: Pix): void {
  p.rect(25, 76, 100, 14, INK);
  p.rect(26, 77, 98, 12, '#23477a');
  p.rect(26, 77, 98, 1, '#5b83ba');
  label(p, 75, 80, 'THE PERMIT HOUSE', '#f7f0d8');
  p.rect(36, 86, 78, 1, '#c9a24a');
}

function entrance(p: Pix, lit: boolean): void {
  const [x, y, w, h] = DOOR;
  if (!lit) {
    p.rect(x - 4, y, w + 8, h + 9, WALL.light);
    p.rect(x - 4, y + h + 5, w + 8, 4, WALL.dark);
  }
  p.rect(x, y, w, h + 6, lit ? '#e4edb0' : '#39433c');
  p.rect(x + 3, y + 8, 8, h - 4, lit ? '#b8c78a' : '#2a332e');
  p.rect(x + 15, y + 12, 8, h - 8, lit ? '#a5b87c' : '#2a332e');
  for (let i = 0; i < 4; i++) p.rect(x + i * 2, y + 2, 1, h + 4, lit ? '#6c7a50' : '#8d9a90');
  p.rect(x, y, w, 2, lit ? '#f4ffe8' : '#59655c');
}

function records(p: Pix, lit: boolean): void {
  if (!lit) board(p, 8, 91, 32, 9, '#f0e4c0', 'RECORDS', '#7a2f2a');
  if (!lit) p.rect(11, 101, 26, 16, INK);
  p.rect(12, 102, 24, 14, lit ? '#e9e0a8' : '#4a4436', lit ? GLOW : 1);
  grille(p, 14, 102, lit ? '#8a7f56' : '#8d9a90');
  p.rect(9, 117, 30, 3, lit ? '#c9b98a' : WALL.light);
}

const grille = (p: Pix, x: number, y: number, color: string): void => { for (let i = 0; i < 6; i++) p.rect(x + i * 4, y, 1, 14, color); };
/** The same bars once more, in front of whoever sits there. */
export const bars: Piece = { w: 24, h: 14, draw: p => grille(p, 2, 0, '#8d9a90') };

function noticeboard(p: Pix): void {
  p.rect(106, 96, 32, 24, '#6a4a34');
  p.rect(107, 97, 30, 22, '#3f5f4a');
  for (const [x, y, w, h, color] of [[109, 99, 8, 9, '#f4efe0'], [118, 98, 7, 6, '#f0c8c0'], [126, 100, 9, 11, '#f4efe0'], [110, 110, 10, 7, '#e8dfae'], [120, 106, 5, 10, '#f4efe0'], [127, 113, 8, 5, '#c9dcec']] as const) {
    p.rect(x, y, w, h, color);
    for (let j = 2; j < h - 1; j += 2) p.rect(x + 1, y + j, w - 3, 1, '#7a7468', 0.7);
    p.dot(x + (w >> 1), y, '#d2453a');
  }
}

function flag(p: Pix): void {
  p.rect(74, 0, 1, 12, '#8d8a80');
  p.rect(75, 0, 11, 2, '#e8873a');
  p.rect(75, 2, 11, 2, '#f7f4ea');
  p.rect(75, 4, 11, 2, '#4a8f4e');
}

/** Two machines, one cousin, and a sign that has never been wrong. */
const kiosk: Piece = {
  w: 46, h: 54, shade: 44, solid: [[-22, -14, 44, 14]],
  lamps: [{ x: 0, y: -16, scale: 0.9, tint: 0x8a6f48 }],
  draw: p => {
    p.rect(1, 16, 44, 37, INK);
    p.rect(2, 17, 42, 35, '#c8743a');
    stall(p, false);
    p.rect(2, 42, 42, 10, '#e0a05a');
    p.rect(2, 42, 42, 1, '#ffd090');
    p.text(7, 45, 'COPIES 3', '#6a2f1a');
    awning(p, 0, 17, 46, 6, '#f0c04a', '#d2453a');
    p.rect(1, 0, 44, 17, INK);
    p.rect(2, 1, 42, 15, '#fff1cf');
    label(p, 23, 2, 'ALWAYS', '#c43c33');
    p.rect(2, 8, 42, 8, '#c43c33');
    label(p, 23, 9, 'RIGHT', '#fff1cf');
  },
  lit: p => {
    stall(p, true);
    p.rect(2, 1, 42, 7, '#fff8e0', 0.8);
    label(p, 23, 2, 'ALWAYS', '#d2453a');
    label(p, 23, 9, 'RIGHT', '#fff8e0');
  },
};

function stall(p: Pix, lit: boolean): void {
  p.rect(4, 23, 38, 19, lit ? '#ffe0a0' : '#5a3a2c', lit ? GLOW : 1);
  p.rect(6, 32, 15, 10, lit ? '#f4f0e4' : '#d8d6cc');
  p.rect(6, 32, 15, 2, lit ? '#ffffff' : '#f0eee4');
  p.rect(8, 35, 11, 1, '#5fe0a0');
  p.rect(5, 29, 17, 3, '#8d9aa0');
  p.rect(33, 33, 7, 9, '#f4efe0');
  for (let y = 34; y < 42; y += 2) p.rect(33, y, 7, 1, '#c9c2ae');
}

/** The glass front of somebody who asks for nothing and prints the price. */
const worldwide: Piece = {
  w: 62, h: 74, shade: 60, solid: [[-31, -24, 62, 24]],
  lamps: [{ x: 0, y: -10, scale: 1.1, tint: 0x6a7280 }],
  draw: p => {
    p.rect(0, 0, 62, 74, INK);
    p.rect(1, 1, 60, 72, '#e9e6de');
    p.rect(1, 1, 60, 2, '#ffffff');
    p.rect(55, 3, 6, 70, '#c9c5ba');
    for (const y of [7, 24]) for (const x of [6, 24, 42]) {
      p.rect(x, y, 14, 12, '#8fb0c0');
      p.rect(x, y, 14, 1, '#c8e0ea');
      p.line(x + 2, y + 9, x + 9, y + 2, '#c8e0ea');
    }
    p.rect(1, 39, 60, 9, '#1f3d4a');
    label(p, 31, 41, 'WORLDWIDE', '#ffffff');
    front(p, false);
  },
  lit: p => {
    p.rect(1, 39, 60, 9, '#2f6278', 0.8);
    label(p, 31, 41, 'WORLDWIDE', '#ffffff');
    front(p, true);
  },
};

function front(p: Pix, lit: boolean): void {
  p.rect(4, 50, 54, 23, lit ? '#fbf4dc' : '#6f8d98');
  p.rect(22, 50, 18, 23, lit ? '#fffdf0' : '#88a7b2');
  for (const x of [22, 30, 39]) p.rect(x, 50, 1, 23, '#2c3a40');
  p.rect(6, 57, 10, 16, lit ? '#6a9a6a' : '#4c7058');
  p.oval(11, 57, 5, 5, lit ? '#7fb06a' : '#557a5c');
  p.rect(44, 64, 12, 9, lit ? '#a5566a' : '#7a4c5c');
  if (!lit) for (const x of [7, 25, 45]) p.line(x, 68, x + 9, 52, '#c8e0ea', 0.6);
}

/** Blue and white, one window, four thousand files. */
const cell: Piece = {
  w: 54, h: 52, shade: 52, solid: [[-26, -16, 52, 16]],
  lamps: [{ x: 0, y: -16, scale: 0.9, tint: 0x8a6f48 }],
  draw: p => {
    p.rect(1, 8, 52, 44, INK);
    p.rect(2, 9, 50, 42, '#eceade');
    p.rect(2, 34, 50, 17, '#2f5a94');
    p.rect(2, 34, 50, 1, '#6f9ad0');
    p.rect(46, 9, 6, 25, '#cfccbd');
    tin(p, 0, 5, 54, 6, '#9aa5aa', '#c8d0d4', '#6f7a80');
    p.rect(3, 11, 48, 8, '#a8322b');
    label(p, 27, 13, 'POLICE FILES', '#fff6e2');
    heap(p, false);
    p.rect(39, 24, 9, 27, '#24466f');
    p.rect(40, 25, 7, 25, '#3a659c');
    p.rect(45, 38, 1, 2, '#f0c04a');
  },
  lit: p => {
    heap(p, true);
    p.rect(1, 0, 6, 4, '#ff6a5a');
    p.rect(7, 0, 6, 4, '#7ab8ff');
  },
};

function heap(p: Pix, lit: boolean): void {
  if (!lit) p.rect(6, 21, 28, 14, INK);
  p.rect(7, 22, 26, 12, lit ? '#ffe6a8' : '#4a4038', lit ? GLOW : 1);
  for (let i = 0; i < 9; i++) p.rect(8 + (i * 5) % 7, 32 - (i % 5) * 2, 9, 2, ['#c9a76a', '#d8bd88', '#b58f52', '#cf8f7a'][i % 4]);
  p.rect(5, 34, 30, 2, '#cfccbd');
}

/** Older than the building, and more useful. */
const tree: Piece = {
  w: 76, h: 84, shade: 40, solid: [[-6, -5, 12, 6]],
  draw: p => {
    p.rect(34, 44, 9, 39, '#6e4f38');
    p.rect(34, 44, 2, 39, '#94704e');
    p.rect(41, 48, 2, 35, '#503726');
    p.line(38, 54, 22, 40, '#6e4f38');
    p.line(39, 54, 56, 38, '#6e4f38');
    p.rect(26, 78, 25, 5, '#b9ab90');
    p.rect(26, 78, 25, 1, '#ddd1b8');
    leaves(p, 38, 27, 36, 25, ['#3a5a38', '#537a48', '#74994f', '#9cbb62'], 3);
    p.rect(31, 58, 15, 11, '#fff6e2');
    p.rect(31, 58, 15, 1, '#ffffff');
    p.text(33, 59, 'ALL', '#c43c33');
    p.rect(33, 65, 11, 1, '#8a8272');
    p.rect(33, 67, 8, 1, '#8a8272');
    wire(p, 40, 40, 74, 34, 6);
    pot(p, 18, 74);
  },
};

const bench: Piece = {
  w: 34, h: 13, shade: 32, solid: [[-16, -4, 32, 4]],
  draw: p => {
    p.rect(1, 3, 32, 4, '#9aa38f');
    p.rect(1, 3, 32, 1, '#c2c9b8');
    for (const x of [4, 27]) p.rect(x, 7, 4, 6, '#6f776a');
  },
};

export const yard = { house, kiosk, worldwide, cell, tree, bench } satisfies PieceSet;
export const reformedSign: Piece = {
  w: 66, h: 20,
  draw: p => {
    p.rect(0, 0, 66, 20, INK);
    p.rect(1, 1, 64, 18, '#f7f0d8');
    title(p, 33, 2, 'ASK FOR', '#a8322b');
    label(p, 33, 13, 'YOUR RECEIPT', '#2b2b38');
  },
};

/** Forbidden, and warm. */
export const heater: Piece = {
  w: 13, h: 14,
  draw: p => {
    p.rect(1, 0, 11, 12, INK);
    p.rect(2, 1, 9, 10, '#b9b2a4');
    for (let y = 3; y < 10; y += 2) p.rect(3, y, 7, 1, '#ff7a3a');
    p.rect(2, 12, 2, 2, INK);
    p.rect(9, 12, 2, 2, INK);
  },
};
