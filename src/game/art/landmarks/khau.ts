import type { Pix } from '../pix.ts';
import { awning, board, bulbs, INK, label, shine, title, wire, type Piece, type PieceSet } from './kit.ts';

/** Someone behind a counter. */
function cook(p: Pix, x: number, y: number, shirt: string, cap?: string, skin = '#a87048'): void {
  p.rect(x + 1, y + 1, 6, 6, skin);
  p.rect(x + 1, y, 6, 2, '#211b1a');
  if (cap) p.rect(x, y - 1, 8, 2, cap);
  p.dot(x + 2, y + 3, INK);
  p.dot(x + 5, y + 3, INK);
  p.rect(x + 3, y + 5, 2, 1, '#6d3f28');
  p.rect(x - 1, y + 7, 10, 9, shirt);
  p.rect(x + 2, y + 7, 4, 9, '#f1efe8');
}

/** Blue plastic over everything, tied down by someone who does not trust the lane. */
function tarpaulin(p: Pix, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, '#2f6fa8');
  for (let i = 0; i < w; i += 7) p.line(x + i, y, x + i + 3, y + h - 1, i % 2 ? '#23557f' : '#5b97c8');
  p.rect(x, y, w, 1, '#8fc0e6');
  p.line(x, y + 4, x + w - 1, y + h - 4, '#e8d9a8');
  p.rect(x, y + h - 2, w, 2, '#1d4566');
}

interface Stall { w: number; name: string; colors: readonly [string, string]; sign: string; ink: string; counter: string; food: (p: Pix) => void }

/** A cart with a painted board, an awning on poles and a counter. Frame 1 is packed up for the night. */
function stall({ w, name, colors, sign, ink, counter, food }: Stall): Piece {
  const h = 64;
  return {
    w, h, frames: 2, outline: true, shade: w - 4, solid: [[-w / 2 + 2, -18, w - 4, 18]],
    lamps: [{ x: 0, y: -28, scale: 0.55, tint: 0xffd9a0 }],
    draw: (p, frame) => {
      for (const x of [2, w - 5]) p.rect(x, 14, 3, 48, '#8d6244');
      p.rect(5, 24, w - 10, 24, '#3a2a26');
      p.box(3, 44, w - 6, 16, counter, '#ffffff', INK);
      p.rect(3, 45, w - 6, 2, '#fff1cf', 0.5);
      p.rect(4, 60, w - 8, 2, '#5b3a28');
      if (frame === 0) food(p);
      else tarpaulin(p, 4, 32, w - 8, 27);
      awning(p, 1, 13, w - 2, 9, ...colors);
      board(p, 2, 1, w - 4, 12, sign, name, ink);
    },
    lit: (p) => {
      p.rect(6, 23, w - 12, 20, '#ffe2a0', 0.3);
      shine(p, bulbs(3, 21, w - 3, 21, 0));
    },
  };
}

const chole = stall({
  w: 68, name: 'CHICKPEA CURRY', colors: ['#c8342c', '#fff0c8'], sign: '#8e1f1b', ink: '#ffe27a', counter: '#b0653f',
  food: (p) => {
    cook(p, 13, 29, '#d8a13f', '#f1efe8');
    // A bhatura the size of a helmet, and the pot that never empties
    p.oval(35, 42, 11, 3, '#17191d');
    p.oval(35, 41, 9, 2, '#7a4a1c');
    p.oval(34, 37, 6, 4, '#e9b04e');
    p.oval(33, 36, 4, 2, '#ffd98a');
    p.box(48, 34, 14, 10, '#b9bfc6', '#f0f4f5', '#737b82');
    p.oval(55, 34, 6, 2, '#5a2d18');
    p.dot(53, 33, '#c98d4a');
    p.dot(57, 34, '#c98d4a');
    for (const x of [6, 18]) {
      p.oval(x + 4, 49, 5, 2, '#d5dadb');
      p.oval(x + 3, 48, 3, 1, '#e9b04e');
      p.rect(x + 6, 48, 2, 1, '#7a3a1c');
    }
    p.text(34, 50, 'FULL 90', '#fff1cf');
  },
});

const momo = stall({
  w: 56, name: 'MOMO KING', colors: ['#2f7a6a', '#e9f0dc'], sign: '#f0c04a', ink: '#7a1f1b', counter: '#3f6b7c',
  food: (p) => {
    cook(p, 7, 29, '#6a5aa8', undefined, '#c28a60');
    for (const [x, layers] of [[20, 3], [34, 4]] as const) {
      for (let i = 0; i < layers; i++) p.box(x, 40 - i * 5, 13, 5, '#c9ced0', '#f7fafa', '#7d868c');
      p.oval(x + 6, 40 - layers * 5 + 4, 6, 1, '#e4e9ea');
      p.rect(x + 5, 42 - layers * 5, 3, 1, '#7d868c');
    }
    p.rect(49, 38, 4, 6, '#c8342c');
    p.rect(50, 36, 2, 2, '#8e1f1b');
    for (let i = 0; i < 6; i++) p.oval(8 + i * 4, 49, 1, 1, i % 2 ? '#f7efdc' : '#e6d8b8');
    p.text(33, 50, 'HOT', '#e9f0dc');
  },
});

const jalebi = stall({
  w: 58, name: 'HOT SWEETS', colors: ['#e58c2f', '#fff0c8'], sign: '#c2266a', ink: '#fff3b0', counter: '#a85a3e',
  food: (p) => {
    cook(p, 8, 29, '#f1efe8', '#e8e2d0', '#96623e');
    p.oval(31, 42, 11, 3, '#17191d');
    p.oval(31, 41, 9, 2, '#b8741f');
    for (const x of [26, 31, 36]) {
      p.oval(x, 41, 2, 1, '#ff9a2a');
      p.dot(x, 41, '#a84a12');
    }
    // Yesterday's mathematics, stacked
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) p.oval(43 + i * 3 + r, 42 - r * 3, 1, 1, r % 2 ? '#ffb84a' : '#f08a1f');
    p.box(6, 49, 20, 9, '#7a2f22', '#c97a58', '#4a1c15');
    p.rect(9, 52, 14, 4, '#ff8a2a');
    p.rect(12, 53, 8, 2, '#ffe27a');
    p.text(30, 50, 'FRESH', '#ffe2a0');
  },
});

/** A pushcart: no shop, no rent, a queue of eleven. */
function cart(w: number, h: number, body: string, draw: (p: Pix) => void, lamp = 0xffe0a8): Piece {
  return {
    w, h, frames: 2, outline: true, shade: w - 6, solid: [[-w / 2 + 3, -13, w - 6, 13]],
    lamps: [{ x: 0, y: -24, scale: 0.42, tint: lamp }],
    draw: (p, frame) => {
      for (const x of [9, w - 10]) {
        p.oval(x, h - 6, 4, 4, '#231f20');
        p.oval(x, h - 6, 2, 2, '#a0714f');
      }
      p.box(2, h - 20, w - 4, 12, body, '#ffffff', INK);
      if (frame === 0) draw(p);
      else tarpaulin(p, 3, h - 32, w - 6, 20);
    },
  };
}

/** Its name is on a board on top, because the front is always behind a queue. */
const golgappa = cart(48, 62, '#c8342c', (p) => {
  for (const x of [4, 42]) p.rect(x, 12, 2, 32, '#a0784f');
  awning(p, 1, 13, 46, 6, '#3f8f5a', '#ffe27a');
  board(p, 2, 1, 44, 12, '#c8342c', 'PUFF CART', '#ffe27a');
  p.box(5, 29, 22, 14, '#dfeef0', '#ffffff', '#8fa5a3');
  for (let row = 0; row < 4; row++) {
    for (let x = 7 + row * 2; x < 26 - row * 2; x += 3) {
      p.oval(x, 40 - row * 3, 1, 1, '#d9963f');
      p.dot(x - 1, 39 - row * 3, '#ffdf9a');
    }
  }
  p.oval(35, 38, 6, 5, '#a8482e');
  p.rect(30, 33, 11, 3, '#c43c33');
  p.oval(35, 33, 4, 1, '#3f5a2f');
  label(p, 24, 46, 'ONE MORE', '#ffe27a');
});

const kulfi = cart(44, 58, '#7a4a8a', (p) => {
  p.rect(21, 12, 2, 26, '#8d6244');
  for (let y = 0; y < 9; y++) {
    const half = 2 + y * 2;
    for (let x = -half; x <= half; x++) p.dot(22 + x, 3 + y, Math.floor((x / half + 1) * 2.49) % 2 ? '#fff0c8' : '#e84a7a');
  }
  p.rect(3, 12, 38, 1, '#a82a55');
  p.oval(12, 33, 7, 5, '#b5673f');
  p.rect(6, 27, 13, 3, '#d2453a');
  for (let i = 0; i < 3; i++) {
    p.rect(26 + i * 5, 30, 3, 6, ['#f3e2b8', '#d9b76a', '#cfe0a8'][i]);
    p.rect(27 + i * 5, 36, 1, 2, '#a0784f');
  }
  label(p, 22, 42, 'ICE CREAM', '#ffe27a');
}, 0xffc8dc);

/** Two square metres of mirror, betel leaf and political analysis. */
const paan: Piece = {
  w: 40, h: 58, frames: 2, outline: true, shade: 36, solid: [[-18, -16, 36, 16]],
  lamps: [{ x: 0, y: -26, scale: 0.45, tint: 0xc8ffd8 }],
  draw: (p, frame) => {
    p.rect(2, 12, 36, 44, '#2f5a3f');
    p.box(1, 38, 38, 16, '#3f7a4a', '#8fc08a', '#1f3f2a');
    p.rect(4, 54, 32, 3, '#6b4a34');
    if (frame === 0) {
      p.rect(4, 15, 32, 23, '#fff3cf');
      p.box(5, 16, 13, 11, '#9fd0d8', '#ffffff', '#5b8791');
      cook(p, 21, 21, '#c0564a', undefined, '#96623e');
      for (let i = 0; i < 5; i++) p.oval(7 + i * 3, 36 - i % 2, 2, 1, i % 2 ? '#4f8f3a' : '#2f6b2c');
      for (let i = 0; i < 5; i++) p.rect(6 + i * 2, 29, 1, 5, ['#d2453a', '#f0c04a', '#e8e2d0', '#3f8f5a', '#8a5ac0'][i]);
    } else for (let y = 15; y < 38; y++) p.rect(4, y, 32, 1, y % 3 ? '#7d8a84' : '#56625c');
    board(p, 1, 1, 38, 12, '#1f4f2f', 'BETEL', '#ffe27a');
    label(p, 20, 43, 'SWEET', '#fff1cf');
  },
};

const table: Piece = {
  w: 26, h: 18, outline: true, solid: [[-9, -7, 18, 7]], shade: 24,
  draw: (p) => {
    p.rect(12, 8, 2, 9, '#7d868c');
    p.rect(8, 16, 10, 1, '#5d666c');
    p.oval(13, 5, 11, 4, '#8d959c');
    p.oval(13, 4, 11, 4, '#d5dadb');
    p.oval(12, 3, 7, 2, '#eef2f2');
    p.oval(9, 4, 3, 1, '#c8342c');
    p.rect(16, 1, 3, 4, '#c98d4a');
  },
};

const stool = (color: string, light: string): Piece => ({
  w: 11, h: 11, outline: true, shade: 10,
  draw: (p) => {
    p.rect(1, 1, 9, 3, color);
    p.rect(1, 1, 9, 1, light);
    p.rect(1, 4, 2, 6, color);
    p.rect(8, 4, 2, 6, color);
    p.rect(3, 6, 5, 1, color);
  },
});

/** The way in from the avenue. The bulbs work in rotation. */
const arch: Piece = {
  w: 100, h: 60, solid: [[-50, -7, 8, 7], [42, -7, 8, 7]], shade: 0, outline: true,
  draw: (p) => {
    for (const x of [2, 92]) {
      p.box(x, 20, 6, 39, '#a0452f', '#d9764f', '#6b2a1d');
      for (let y = 26; y < 56; y += 9) p.rect(x, y, 6, 2, '#f0c04a');
    }
    p.box(1, 3, 98, 20, '#7a1f3a', '#f3d47a', '#f3d47a');
    p.rect(1, 3, 2, 20, '#f3d47a');
    p.rect(97, 3, 2, 20, '#f3d47a');
    title(p, 50, 8, 'FOOD STREET', '#ffe27a', '#3a0f1c');
    wire(p, 8, 24, 92, 24, 6);
  },
  lit: (p) => {
    p.rect(3, 5, 94, 16, '#ffcf6a', 0.16);
    shine(p, bulbs(8, 24, 92, 24, 6, 6));
    shine(p, bulbs(2, 1, 98, 1, 0, 6));
  },
};

/** Strings of bulbs over the lane, and the wires that hold them by day. */
const garland: Piece = {
  w: 190, h: 22,
  draw: (p) => {
    for (const [a, b] of GARLAND) {
      wire(p, a, 2, b, 2, 12);
      for (const [x, y] of bulbs(a, 2, b, 2, 12)) p.rect(x, y, 1, 2, '#e8d9a8');
    }
  },
  lit: (p) => { for (const [a, b] of GARLAND) shine(p, bulbs(a, 2, b, 2, 12)); },
};
const GARLAND = [[2, 62], [62, 126], [126, 187]] as const;

const pole: Piece = {
  w: 7, h: 58, outline: true, solid: [[-2, -3, 4, 3]],
  draw: (p) => {
    p.rect(2, 1, 2, 54, '#8d6244');
    p.rect(2, 1, 1, 54, '#c99a6b');
    p.rect(1, 53, 5, 4, '#5b5458');
  },
};

export const khau: PieceSet = {
  chole, momo, jalebi, golgappa, kulfi, paan, table, arch, garland, pole,
  'stool-red': stool('#c8342c', '#f0786a'), 'stool-blue': stool('#2f6fa8', '#7fb0d8'), 'stool-green': stool('#3f8f5a', '#8fd0a0'),
};
