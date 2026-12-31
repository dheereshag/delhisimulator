import { chance } from '../gali/masonry.ts';
import { finial, INK, label, type Piece, type PieceSet } from '../landmarks/kit.ts';
import { trees } from '../landmarks/trees.ts';
import type { Pix } from '../pix.ts';
import { bin, metroStair, oldLamp, parkBench, pushCart, cardRack } from './furniture.ts';
import { fade, lawn, slabs, STAGE, tinyFolk, treeLine, type Backdrop, type Job, type Standing } from './kit.ts';

const GRASS = ['#6f9a4e', '#97bd62', '#4c7440'] as const;
const WOODS = ['#5b8350', '#89ab64', '#3f6246'] as const;
const STONE = { base: '#d3b186', light: '#efd6ac', dark: '#a3835f', deep: '#7a5f48' } as const;

/** Where the arch stands on the slow layer. */
export const ARCH = { x: 400, base: 150, w: 112, h: 128 } as const;

// --- Far away ---

/** The president's house at the other end of the road, two kilometres off and still in charge. */
const palace: Job = ({ day: p, lit }) => {
  const [x, base] = [664, 141];
  p.box(x - 74, base - 9, 148, 12, '#c4a58c', '#dcc3aa', '#9a7f6c');
  for (let i = 0; i < 146; i += 5) p.rect(x - 72 + i, base - 6, 2, 8, '#a68b76');
  p.rect(x - 20, base - 17, 40, 8, '#cdb098');
  p.rect(x - 11, base - 24, 22, 7, '#b99a82');
  p.oval(x, base - 25, 11, 9, '#a88f86');
  p.oval(x - 3, base - 28, 5, 4, '#c9b4a6');
  finial(p, x, base - 33, '#e0ccae', '#a68b76');
  for (let i = 0; i < 146; i += 10) lit.rect(x - 71 + i, base - 5, 2, 5, '#ffcf7a', 0.7);
  lit.oval(x, base - 25, 10, 8, '#ff9a4a', 0.3);
};

const woods: Job = ({ day: p }) => {
  p.rect(0, 138, STAGE.w, 38, GRASS[1]);
  treeLine(p, 0, 146, STAGE.w, 26, ['#7f9c74', '#a4b886', '#66846a'], 11);
  p.rect(290, 142, 220, 6, '#b9a48c');
  treeLine(p, 0, 150, 300, 40, WOODS, 5);
  treeLine(p, 505, 150, 120, 34, WOODS, 9);
  treeLine(p, 700, 150, 340, 42, WOODS, 7);
  fade(p, 0, 100, STAGE.w, 50, '#f0dcc0', 0, 0.22);
};

/** Forty-two metres of stone, and thirteen thousand names too small to read from here. */
const theArch: Job = ({ day: p, lit }) => {
  const { x, base, w, h } = ARCH;
  const [left, top] = [x - w / 2, base - h];
  for (let i = 0; i < 6; i++) p.box(left - 6 - i * 2, base - 6 + i, w + 12 + i * 4, 2, i % 2 ? STONE.dark : STONE.base, STONE.light, STONE.deep);
  p.rect(left, top + 18, w, h - 23, STONE.base);
  p.rect(left, top + 18, 5, h - 23, STONE.light);
  p.rect(left + w - 9, top + 18, 9, h - 23, STONE.dark);
  p.box(left - 5, top + 34, w + 10, 5, STONE.base, STONE.light, STONE.deep);
  p.box(left - 3, top + 14, w + 6, 5, STONE.base, STONE.light, STONE.deep);
  p.box(left + 8, top + 6, w - 16, 9, STONE.base, STONE.light, STONE.dark);
  p.box(left + 26, top, w - 52, 7, STONE.base, STONE.light, STONE.dark);
  p.text(x - 9, top + 25, 'INDIA', STONE.deep);
  opening(p, x, base - 5, 42, 82);
  for (const side of [-1, 1]) {
    p.box(x + side * 38 - 7, top + 46, 14, 14, STONE.dark, STONE.deep, STONE.light);
    p.oval(x + side * 38, top + 53, 4, 4, STONE.base);
    for (let y = 64; y < 112; y += 3) for (let i = 0; i < 5; i++) if (chance(i, y, side) > 0.2) p.rect(x + side * 38 - 7 + i * 3, top + y, 2, 1, STONE.dark, 0.6);
  }
  floodlight(lit, x, base, w, h);
};

function opening(p: Pix, x: number, base: number, w: number, h: number): void {
  const r = w / 2;
  const half = (j: number): number => j < r ? Math.round(Math.sqrt(r * r - (r - j) ** 2)) : r;
  for (let j = 0; j < h; j++) p.rect(x - half(j) - 3, base - h + j - (j < r ? 2 : 0), half(j) * 2 + 6, 1, STONE.light);
  for (let j = 0; j < h; j++) {
    p.rect(x - half(j), base - h + j, half(j) * 2, 1, '#8f735a');
    p.clear(x - half(j) + 7, base - h + j + 4, Math.max(0, half(j) * 2 - 11), 1);
  }
  p.rect(x - 13, base - 9, 26, 9, '#ad8f6e');
  p.box(x - 6, base - 16, 12, 9, '#26242a', '#4b4750', '#121014');
  p.oval(x, base - 18, 2, 2, '#ff9a2a');
  p.dot(x, base - 20, '#ffe27a');
}

function floodlight(lit: Pix, x: number, base: number, w: number, h: number): void {
  const [left, top] = [x - w / 2, base - h];
  for (let j = 14; j < h - 4; j++) {
    const glow = 0.22 + 0.5 * (j / h) ** 1.4;
    const inside = j > h - 87 ? (j - (h - 87) < 21 ? Math.sqrt(441 - (21 - (j - h + 87)) ** 2) : 21) : 0;
    lit.rect(left, top + j, Math.round(w / 2 - inside), 1, '#ffb45a', glow);
    lit.rect(Math.round(x + inside), top + j, Math.round(w / 2 - inside), 1, '#ffb45a', glow * 0.8);
  }
  lit.oval(x, base - 23, 5, 5, '#ff9a2a', 0.35);
  lit.oval(x, base - 23, 2, 3, '#fff0b0');
}

// --- The lawns ---

/** The long water, between the grass and the red path. */
const CANAL = [150, 170, 760, 26] as const;

const grass: Job = ({ day: p }) => {
  lawn(p, 0, 148, STAGE.w, 54, GRASS, 2);
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(chance(i, 4) * 1000) + 10;
    if (chance(i, 5) > 0.45) p.rect(x, 157 + Math.floor(chance(i, 6) * 8), 13, 5, ['#c8493c', '#3f7d96', '#e8c86a', '#7a4a78'][i % 4]);
  }
  tinyFolk(p, 120, 164, 800, 46, 3, 10);
};

const canal: Job = ({ day: p, lit }) => {
  const [x, y, w, h] = CANAL;
  p.box(x - 5, y - 4, w + 10, 5, '#d8b89a', '#f4dcc0', '#8f6f5a');
  p.rect(x - 5, y, 5, h + 5, '#c0987c');
  p.rect(x + w, y, 5, h + 5, '#a57f66');
  p.clear(x, y + 1, w, h);
  p.rect(x, y + 1, w, h, '#4f8790', 0.62);
  p.rect(x, y + 1, w, 3, INK, 0.3);
  p.box(x - 5, y + h, w + 10, 6, '#d8b89a', '#f4dcc0', '#8f6f5a');
  for (let i = 0; i < w; i += 76) p.box(x + i - 4, y + h - 5, 9, 11, '#c9a386', '#f4dcc0', '#8f6f5a');
  for (let i = 20; i < w; i += 58) fade(lit, x + i, y + 4, 3, h - 6, '#ffcf7a', 0.5, 0.05);
};

const path: Job = ({ day: p, lit }) => {
  slabs(p, 0, 202, STAGE.w, 66, ['#b86f55', '#d49072', '#8a4c3b'], [26, 11], 3);
  p.box(0, 202, STAGE.w, 3, '#dcc4a8', '#f4e2c8', '#8f6f5a');
  p.box(0, 266, STAGE.w, 4, '#dcc4a8', '#f4e2c8', '#8f6f5a');
  lawn(p, 0, 270, STAGE.w, 30, GRASS, 8);
  slabs(p, 6, 152, 92, 52, ['#c9b59c', '#e6d6bc', '#937f6c'], [18, 10], 5);
  for (let i = 0; i < 70; i++) p.rect(Math.floor(chance(i, 1) * STAGE.w), 206 + Math.floor(chance(i, 2) * 60), 2, 1, ['#5b8350', '#e8c86a', '#efe3c4'][i % 3], 0.8);
  for (const x of [130, 330, 530, 730, 930]) {
    lit.oval(x, 218, 44, 11, '#ffcf7a', 0.13);
    lit.oval(x, 218, 24, 6, '#ffe0a0', 0.15);
  }
};

// --- What stands about ---

const ice = pushCart({
  color: '#e84a7a', sign: 'ICE CREAM', ink: '#c2266a', umbrella: ['#f4f0e4', '#5fb8d8'],
  load: (p) => {
    p.box(6, 28, 36, 8, '#d9e6ea', '#ffffff', '#8fa5ad');
    for (const [x, c] of [[10, '#e84a7a'], [17, '#f1dcc0'], [31, '#8fd08a'], [37, '#e8812f']] as const) {
      p.rect(x, 26, 3, 4, '#d8a860');
      p.oval(x + 1, 24, 2, 2, c);
    }
  },
});

const corn = pushCart({
  color: '#3f8f5a', sign: 'HOT CORN', ink: '#7a4a1f', umbrella: ['#e8c04a', '#3f8f5a'],
  load: (p) => {
    p.box(8, 31, 32, 5, '#3a3335', '#6d6560', '#171315');
    for (let i = 0; i < 5; i++) {
      p.rect(11 + i * 6, 27, 3, 6, i % 2 ? '#e8b83a' : '#f4d060');
      p.rect(11 + i * 6, 32, 3, 3, '#6fa04e');
    }
    for (const x of [14, 24, 34]) p.dot(x, 34, '#ff7a2a');
  },
});

/** A cloth on the ground, and on it everything that glows, whistles or breaks by Tuesday. */
const toys: Piece = {
  w: 50, h: 22, outline: true, shade: 0, lamps: [{ x: 0, y: -10, scale: 0.45, tint: 0x9fd0ff }],
  draw: (p) => {
    p.rect(2, 6, 46, 15, '#2f3f6a');
    p.rect(2, 6, 46, 1, '#6d86c0');
    for (let i = 0; i < 15; i++) {
      const [x, y] = [5 + (i % 5) * 9, 9 + Math.floor(i / 5) * 4];
      p.rect(x, y, 5, 2, ['#e84a7a', '#f0c04a', '#5fd0c0', '#f4f0e4', '#e8812f'][(i * 3) % 5]);
      p.dot(x + 2, y - 1, '#9fe0ff');
    }
    p.box(18, 0, 14, 6, '#e8b04a', '#fff0c8', '#8a5a2f');
  },
  lit: (p) => { for (let i = 0; i < 15; i++) p.oval(7 + (i % 5) * 9, 9 + Math.floor(i / 5) * 4, 1, 1, ['#7fe0ff', '#ff8ad0', '#a0ffb0'][i % 3]); },
};

const studio: Piece = {
  w: 34, h: 42, outline: true, shade: 26, solid: [[-12, -5, 24, 5]],
  draw: (p) => {
    p.box(3, 3, 28, 26, '#fbf4e0', '#ffffff', '#b9a888');
    label(p, 17, 6, 'YOU AND', '#8e1f3a');
    label(p, 17, 12, 'THE ARCH', '#8e1f3a');
    p.box(12, 18, 10, 9, '#8fc0e0', '#cfe6f4', '#4f7f9a');
    p.rect(14, 21, 6, 6, '#d3b186');
    p.rect(16, 23, 2, 4, '#8fc0e0');
    p.rect(7, 29, 2, 12, '#8d6244');
    p.rect(25, 29, 2, 12, '#8d6244');
  },
};

const chain: Piece = {
  w: 74, h: 16, outline: true, solid: [[-36, -4, 72, 4]], shade: 0,
  draw: (p) => {
    for (const x of [2, 35, 68]) {
      p.box(x, 4, 4, 11, '#c9a386', '#f4dcc0', '#8f6f5a');
      p.oval(x + 1, 3, 2, 2, '#e6c8a8');
    }
    for (const x of [6, 39]) for (let i = 0; i <= 28; i++) p.dot(x + i, 6 + Math.sin(i / 28 * Math.PI) * 5, i % 2 ? '#5b5f64' : '#8f959a');
  },
};

/** A swan that seats two and pedals like a filing cabinet. */
export const paddleBoat: Piece = {
  w: 40, h: 26, outline: true, shade: 0,
  draw: (p) => {
    p.oval(18, 19, 16, 5, '#e8e6dc');
    p.oval(16, 17, 13, 3, '#ffffff');
    p.rect(8, 9, 19, 7, '#5f8fae');
    p.rect(8, 6, 21, 3, '#c8343f');
    p.rect(8, 6, 21, 1, '#f08a86');
    p.rect(9, 9, 1, 8, '#e8e6dc');
    p.rect(27, 9, 1, 8, '#e8e6dc');
    for (const [x, c] of [[13, '#d8a13f'], [20, '#e07a9a']] as const) {
      p.rect(x, 10, 4, 4, '#a87048');
      p.rect(x, 9, 4, 2, '#211b1a');
      p.rect(x - 1, 14, 6, 3, c);
    }
    for (let i = 0; i < 10; i++) p.rect(32 + Math.round(Math.sin(i / 3) * 2), 7 + i, 3, 1, '#ffffff');
    p.rect(32, 4, 5, 4, '#ffffff');
    p.rect(37, 5, 3, 2, '#e8812f');
    p.dot(34, 5, INK);
  },
};

const pieces: PieceSet = {
  rack: cardRack,
  neem: trees.neem, jamun: trees.peepal, amaltas: trees.amaltas, gulmohar: trees.gulmohar,
  metro: metroStair('INDIA GATE'), lamp: oldLamp, bench: parkBench, bin, ice, corn, toys, studio, chain, boat: paddleBoat,
};

const standing: readonly Standing[] = [
  { piece: 'rack', x: 166, y: 218 },
  { piece: 'metro', x: 52, y: 176 }, { piece: 'jamun', x: 118, y: 168 }, { piece: 'neem', x: 936, y: 172 }, { piece: 'amaltas', x: 1004, y: 166 },
  { piece: 'chain', x: 968, y: 190 }, { piece: 'studio', x: 398, y: 218 }, { piece: 'ice', x: 214, y: 222 }, { piece: 'corn', x: 660, y: 222 },
  { piece: 'bench', x: 290, y: 216 }, { piece: 'bench', x: 582, y: 216 }, { piece: 'bench', x: 980, y: 216 }, { piece: 'bin', x: 322, y: 216 },
  ...[130, 330, 530, 730, 930].map((x): Standing => ({ piece: 'lamp', x, y: 212 })),
  { piece: 'toys', x: 800, y: 240 }, { piece: 'gulmohar', x: 24, y: 290 }, { piece: 'neem', x: 470, y: 298 }, { piece: 'jamun', x: 880, y: 298 },
];

export const indiaGate: Backdrop = { far: [palace, woods, theArch], near: [grass, canal, path], pieces, standing, water: { axis: 159, top: CANAL[1] + 1 } };
