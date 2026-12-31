import type { Pix } from '../pix.ts';
import { board, bricks, INK, label, leaves, pot, tin, title, type Piece, type PieceSet } from './kit.ts';

/** Clay pots of cold water under a tin sheet, filled each morning by nobody in particular. */
const matkas: Piece = {
  w: 36, h: 32, outline: true, solid: [[-16, -7, 32, 7]], shade: 32,
  draw: (p) => {
    for (const x of [2, 32]) p.rect(x, 5, 2, 25, '#8d6244');
    tin(p, 1, 1, 34, 6, '#8fa0a4', '#b9c7c9', '#66767b');
    p.box(3, 21, 30, 8, '#a87048', '#d9a874', '#5d3d28');
    for (const x of [9, 18, 27]) {
      p.oval(x, 18, 4, 4, '#b5673f');
      p.oval(x - 1, 17, 2, 2, '#d08255');
      p.rect(x - 2, 12, 5, 2, '#8e4a2c');
      p.rect(x - 3, 11, 7, 1, '#e8e2d0');
    }
    p.rect(21, 19, 1, 3, '#c9ced0');
    label(p, 18, 23, 'WATER', '#fff1cf');
  },
};

const handpump: Piece = {
  w: 26, h: 28, outline: true, solid: [[-8, -6, 16, 6]], shade: 22,
  draw: (p) => {
    p.oval(12, 24, 11, 3, '#a9a295');
    p.oval(12, 24, 8, 2, '#6f8f98');
    p.rect(9, 8, 5, 16, '#3f7a5a');
    p.rect(9, 8, 1, 16, '#7fbf98');
    p.rect(8, 6, 7, 3, '#2c5a42');
    p.rect(3, 12, 6, 2, '#3f7a5a');
    p.rect(3, 13, 2, 3, '#2c5a42');
    p.dot(3, 18, '#cfeef4');
    p.dot(4, 21, '#cfeef4');
    p.line(12, 6, 23, 12, '#8d959c');
    p.rect(22, 11, 3, 2, '#c43c33');
  },
};

const milestone: Piece = {
  w: 14, h: 17, outline: true, solid: [[-5, -4, 10, 4]], shade: 12,
  draw: (p) => {
    p.rect(2, 4, 10, 12, '#f1ecdc');
    p.oval(7, 4, 4, 3, '#e8b92e');
    p.rect(2, 4, 10, 2, '#e8b92e');
    p.text(2, 8, 'DEL', '#2a2326');
    p.rect(2, 14, 10, 1, '#bdb6a2');
    p.text(5, 1, '0', '#2a2326');
  },
};

/** Four thousand volts and eleven tuition notices. */
const junctionBox: Piece = {
  w: 26, h: 30, outline: true, solid: [[-11, -6, 22, 6]], shade: 24,
  draw: (p) => {
    p.box(1, 2, 24, 23, '#7d8488', '#a8afb2', '#53595c');
    p.rect(12, 4, 1, 19, '#53595c');
    for (const y of [5, 7, 9]) p.rect(15, y, 8, 1, '#53595c');
    p.rect(3, 6, 8, 9, '#f0c04a');
    p.line(7, 7, 5, 11, INK);
    p.line(5, 11, 9, 10, INK);
    p.line(9, 10, 6, 14, INK);
    p.rect(14, 12, 8, 10, '#f3ead2');
    p.rect(15, 13, 6, 2, '#c43c33');
    p.rect(15, 16, 5, 1, '#5b5458');
    p.rect(15, 18, 6, 1, '#5b5458');
    p.rect(4, 17, 6, 6, '#cfe0d2');
    p.rect(5, 18, 4, 1, '#2b5634');
    for (const x of [3, 20]) p.rect(x, 25, 3, 4, '#5b5458');
  },
};

function bicycle(p: Pix, x: number, y: number, frame: string): void {
  for (const wheel of [x + 4, x + 17]) {
    for (let i = 0; i < 32; i++) p.dot(wheel + Math.cos(i * Math.PI / 16) * 4, y + 10 + Math.sin(i * Math.PI / 16) * 4, '#26242a');
    p.dot(wheel, y + 10, '#c9ced0');
  }
  p.line(x + 4, y + 10, x + 8, y + 4, frame);
  p.line(x + 8, y + 4, x + 15, y + 4, frame);
  p.line(x + 15, y + 4, x + 10, y + 10, frame);
  p.line(x + 10, y + 10, x + 4, y + 10, frame);
  p.line(x + 8, y + 4, x + 10, y + 10, frame);
  p.line(x + 15, y + 3, x + 17, y + 10, frame);
  p.rect(x + 6, y + 2, 4, 1, INK);
  p.rect(x + 14, y + 1, 4, 1, '#8d959c');
}

const cycle: Piece = { w: 24, h: 17, shade: 22, solid: [[-9, -4, 18, 4]], draw: (p) => bicycle(p, 1, 1, '#c43c33') };

const cycleStand: Piece = {
  w: 74, h: 22, solid: [[-34, -5, 68, 5]], shade: 66,
  draw: (p) => {
    p.rect(1, 19, 72, 2, '#8d959c');
    for (const [x, color] of [[2, '#2f6fb0'], [18, '#c43c33'], [33, '#3a3335'], [49, '#3f8f5a']] as const) {
      p.rect(x + 11, 10, 1, 10, '#8d959c');
      bicycle(p, x, 5, color);
    }
  },
};

const letterbox: Piece = {
  w: 14, h: 28, outline: true, solid: [[-5, -4, 10, 4]], shade: 14,
  draw: (p) => {
    p.rect(2, 5, 10, 19, '#c8342c');
    p.rect(2, 5, 2, 19, '#ee7a6c');
    p.rect(10, 5, 2, 19, '#8e1f1b');
    p.oval(7, 4, 5, 2, '#d9483c');
    p.rect(4, 9, 6, 1, INK);
    p.rect(4, 12, 6, 6, '#f3ead2');
    p.rect(5, 14, 4, 1, '#5b5458');
    p.rect(2, 24, 10, 3, '#3a2a2a');
  },
};

/** Long distance, once. Now short distance, for a family of sparrows. */
const phoneBooth: Piece = {
  w: 28, h: 44, outline: true, solid: [[-12, -8, 24, 8]], shade: 26, lamps: [{ x: 0, y: -32, scale: 0.3, tint: 0xffe08a }],
  draw: (p) => {
    p.box(1, 1, 26, 11, '#f0b92e', '#ffe27a', '#a5812f');
    p.text(4, 4, 'PHONE', '#7a1f1b');
    p.rect(3, 12, 22, 31, '#d9c7a0');
    p.rect(5, 14, 18, 20, '#5a7c88');
    p.line(7, 31, 14, 15, '#9fc4cc');
    p.rect(13, 14, 1, 28, '#8a6a4a');
    p.rect(15, 21, 6, 7, '#c43c33');
    p.rect(16, 20, 4, 2, INK);
    p.rect(3, 34, 22, 9, '#b09a70');
    p.oval(9, 32, 3, 2, '#8d6f45');
    p.dot(8, 30, '#5b4736');
  },
};

type Paint = (p: Pix) => void;

/** A length of boundary wall. Everything in Delhi is announced on one. */
const painted = (base: string, paint: Paint): Piece => ({
  w: 80, h: 28, solid: [[-40, -6, 80, 6]],
  draw: (p) => {
    p.rect(0, 0, 80, 4, '#d5c9b2');
    p.rect(0, 0, 80, 1, '#f3e9d2');
    p.rect(0, 4, 80, 22, base);
    p.specks(0, 4, 80, 22, ['#ffffff', '#5b4736'], 90, base.length + 4, 0.18);
    paint(p);
    p.rect(0, 25, 80, 3, '#7d705f');
    p.rect(0, 27, 80, 1, INK);
    for (const x of [0, 78]) p.rect(x, 1, 2, 26, '#b9ab90');
  },
});

const walls: PieceSet = {
  'ad-coaching': painted('#f3e2a8', (p) => {
    label(p, 40, 7, 'LESSONS TO GET', '#2f4a8a');
    label(p, 40, 14, 'INTO OUR LESSONS', '#c8342c');
    p.rect(4, 21, 72, 2, '#2f4a8a');
  }),
  'ad-tiffin': painted('#c8342c', (p) => {
    title(p, 34, 9, 'LUNCH', '#ffe27a', '#7a1f1b');
    p.text(62, 9, 'HOT', '#ffffff');
    p.rect(62, 17, 14, 2, '#ffffff');
  }),
  'ad-bank': painted('#2f5a7a', (p) => {
    label(p, 40, 7, 'YAMUNA BANK', '#ffffff');
    label(p, 40, 15, 'YOUR MONEY FLOWS', '#9fd8e8');
  }),
  'ad-clean': painted('#dfe9dc', (p) => {
    label(p, 40, 7, 'DO NOT PASTE BILLS', '#2b6a42');
    for (let i = 0; i < 9; i++) {
      p.rect(3 + i * 8, 13 + i % 3, 8, 10, ['#f0c04a', '#e8a08a', '#bfd0e8', '#f3ead2'][i % 4]);
      p.rect(4 + i * 8, 15 + i % 3, 5, 1, '#7a1f1b');
      p.rect(4 + i * 8, 18 + i % 3, 6, 1, '#5b5458');
    }
  }),
  /** Painted by a school in one afternoon; the peacock has kept its dignity. */
  'ad-mural': painted('#8fd0d8', (p) => {
    p.rect(2, 19, 76, 6, '#6fae5a');
    p.oval(14, 9, 4, 4, '#ffce5a');
    for (let i = 0; i < 9; i++) p.line(46, 20, 34 + i * 3, 7 + Math.abs(i - 4), i % 2 ? '#1f7a6a' : '#2f5ab0');
    for (let i = 0; i < 9; i++) p.rect(33 + i * 3, 6 + Math.abs(i - 4), 2, 2, '#f0c04a');
    p.oval(46, 18, 3, 4, '#2a4fae');
    p.rect(45, 11, 2, 5, '#2a4fae');
    p.rect(66, 12, 9, 9, '#e8722e');
    p.line(65, 12, 70, 7, '#7a2f22');
    p.line(70, 7, 75, 12, '#7a2f22');
  }),
  'ad-tuition': painted('#e8d2c0', (p) => {
    label(p, 40, 7, 'LEARN ENGLISH', '#7a1f1b');
    label(p, 40, 14, 'IN 30 DAYS', '#2d3a4a');
    p.text(5, 20, 'CLASS 41', '#c8342c');
  }),
};

/** Everyone's directions start with this and end with an argument. */
const tower: Piece = {
  w: 92, h: 150, solid: [[-34, -16, 12, 16], [22, -16, 12, 16], [-6, -20, 12, 20]], shade: 84,
  draw: (p) => {
    for (const x of [14, 68]) {
      p.rect(x, 58, 9, 91, '#b9b3a6');
      p.rect(x, 58, 2, 91, '#dedacb');
      p.rect(x + 7, 58, 2, 91, '#837d70');
      p.rect(x - 2, 144, 13, 6, '#8b8579');
    }
    p.rect(41, 58, 10, 91, '#a59f92');
    p.rect(49, 58, 2, 91, '#756f64');
    for (const y of [82, 112]) p.box(12, y, 68, 5, '#c9c4b6', '#e6e2d4', '#837d70');
    for (let y = 60; y < 143; y += 5) p.rect(44, y, 5, 1, '#5b5458');
    bowl(p);
  },
};

function bowl(p: Pix): void {
  for (let y = 0; y < 46; y++) {
    const half = y < 8 ? 24 + y * 2 : y < 32 ? 40 : 40 - (y - 32) * 1.5;
    p.rect(46 - half, 12 + y, half * 2, 1, '#d8d2c2');
    p.rect(46 - half, 12 + y, Math.round(half * 0.4), 1, '#eeeadc');
    p.rect(46 + half * 0.45, 12 + y, Math.round(half * 0.55), 1, '#b3ad9d');
  }
  p.box(4, 30, 84, 4, '#2f7fae', '#8fc8e6', '#1f5a80');
  title(p, 47, 36, 'WATER', '#2f5a7a');
  p.rect(20, 10, 52, 3, '#c9c4b6');
  p.rect(43, 3, 7, 8, '#8d959c');
  p.rect(46, 0, 1, 4, '#c43c33');
  for (const x of [17, 34, 60, 77]) p.rect(x, 48, 1, 9, '#a39d8d');
}

const tanker: Piece = {
  w: 82, h: 40, outline: true, solid: [[-38, -11, 76, 11]], shade: 78,
  draw: (p) => {
    p.oval(35, 16, 32, 11, '#4a9ac0');
    p.oval(33, 12, 28, 5, '#8fd0e6');
    p.rect(8, 23, 54, 3, '#2a6a8a');
    title(p, 35, 13, 'WATER', '#ffffff', '#2a6a8a');
    p.rect(30, 2, 9, 4, '#2a6a8a');
    p.box(62, 9, 18, 22, '#e08a2a', '#ffc46a', '#9a5214');
    p.box(66, 12, 12, 8, '#2f4350', '#9fc4cc', '#1f2d38');
    p.rect(1, 26, 80, 5, '#3a3538');
    p.rect(77, 24, 3, 3, '#fff3b0');
    for (const x of [12, 26, 69]) {
      p.oval(x, 33, 5, 5, '#231f20');
      p.oval(x, 33, 2, 2, '#8d9196');
    }
    p.rect(1, 20, 4, 3, '#c9ced0');
    p.line(2, 22, 2, 30, '#3f8f5a');
  },
};

const buckets: Piece = {
  w: 58, h: 13, outline: true, solid: [[-27, -4, 54, 4]],
  draw: (p) => {
    for (const [i, color] of ['#2f6fb0', '#c8342c', '#3f8f5a', '#e08a2a', '#e8e2d0', '#8a5ac0', '#2f6fb0'].entries()) {
      p.rect(1 + i * 8, 3 + i % 2, 7, 9 - i % 2, color);
      p.rect(1 + i * 8, 3 + i % 2, 7, 1, '#ffffff', 0.5);
      p.rect(2 + i * 8, 12, 5, 1, INK, 0.5);
    }
  },
};

/** The family car since 1981, asleep under a sheet since 2009. */
const ambassador: Piece = {
  w: 64, h: 28, outline: true, solid: [[-29, -9, 58, 9]], shade: 60,
  draw: (p) => {
    for (const x of [14, 49]) p.oval(x, 23, 4, 4, '#231f20');
    for (let x = 2; x < 62; x++) {
      const top = x < 14 ? 13 - (x - 2) / 6 : x < 20 ? 11 - (x - 14) : x < 42 ? 4 : x < 48 ? 4 + (x - 42) : 11 + (x - 48) / 9;
      p.rect(x, Math.round(top), 1, 22 - Math.round(top), '#a9aeb0');
      p.rect(x, Math.round(top), 1, 2, '#dfe3e3');
      if (x % 7 === 0) p.rect(x, Math.round(top) + 3, 1, 18 - Math.round(top), '#7d868a');
    }
    p.rect(3, 20, 58, 1, '#c98d4a');
    p.rect(29, 1, 7, 3, '#8d959c');
    for (const [x, y] of [[23, 7], [38, 6], [9, 14]]) p.rect(x, y, 2, 1, '#f4f4ee');
  },
};

const taxiStand: Piece = {
  w: 60, h: 40, outline: true, solid: [[-28, -4, 6, 4], [22, -4, 6, 4]], shade: 0,
  draw: (p) => {
    for (const x of [3, 54]) p.rect(x, 8, 3, 31, '#8d959c');
    p.rect(1, 12, 58, 3, '#3f7a4a');
    p.box(1, 1, 58, 12, '#e0b13a', '#ffe27a', '#94683f');
    label(p, 30, 5, 'RICKSHAWS', '#1f4f2f');
    p.box(22, 18, 16, 12, '#f3ead2', '#ffffff', '#8f8374');
    p.rect(24, 21, 12, 1, '#c43c33');
    p.rect(24, 24, 10, 1, '#5b5458');
    p.rect(24, 27, 11, 1, '#5b5458');
  },
};

/** A barber's whole establishment, less the barber. */
const mirrorTree: Piece = {
  w: 26, h: 40, outline: true, solid: [[-11, -6, 22, 6]], shade: 24,
  draw: (p) => {
    p.box(6, 1, 14, 15, '#8d6244', '#c99a6b', '#553525');
    p.rect(8, 3, 10, 11, '#9fd0d8');
    p.line(10, 12, 15, 4, '#e9f6f6');
    p.rect(4, 16, 18, 2, '#8d6244');
    p.rect(12, 16, 2, 8, '#6b4a34');
    p.box(5, 22, 16, 9, '#b8322c', '#e0685c', '#7a1f1b');
    p.rect(3, 24, 3, 5, '#7a1f1b');
    p.rect(20, 24, 3, 5, '#7a1f1b');
    p.rect(11, 31, 4, 5, '#8d959c');
    p.rect(7, 36, 12, 2, '#53595c');
  },
};

/** Saplings, seedlings and one owner who has answered this question before. */
const nurserySign: Piece = {
  w: 84, h: 40, outline: true, solid: [[-38, -5, 76, 5]], shade: 72,
  draw: (p) => {
    for (const x of [8, 73]) p.rect(x, 24, 3, 15, '#c9a26a');
    p.box(1, 1, 82, 24, '#2f6a42', '#a8d8a0', '#1f4a2c');
    title(p, 42, 4, 'NURSERY', '#ffffff', '#1f4a2c');
    label(p, 42, 17, 'PLANTS ONLY', '#ffe27a');
    for (const [i, flower] of ['#f06a8a', '#ffce5a', '#ff7a4a'].entries()) pot(p, 22 + i * 14, 29, '#4f8245', flower);
  },
};

const potRack: Piece = {
  w: 58, h: 30, outline: true, solid: [[-27, -9, 54, 9]], shade: 52,
  draw: (p) => {
    for (const y of [11, 20]) p.box(1, y, 56, 3, '#a87048', '#d9a874', '#5d3d28');
    for (let i = 0; i < 7; i++) {
      pot(p, 2 + i * 8, 2, ['#4f8245', '#6da552', '#35663e'][i % 3], ['#f06a8a', undefined, '#ffce5a', '#ffffff'][i % 4]);
      pot(p, 2 + i * 8, 11, ['#6da552', '#35663e', '#4f8245'][i % 3], [undefined, '#ff7a4a', '#e84a7a', undefined][i % 4]);
    }
    p.rect(1, 23, 2, 6, '#5d3d28');
    p.rect(55, 23, 2, 6, '#5d3d28');
    leaves(p, 29, 26, 24, 3, ['#23483a', '#356a40', '#5f9448', '#a5c25a'], 3);
  },
};

const greenNet: Piece = {
  w: 96, h: 58, solid: [[-47, -5, 5, 5], [42, -5, 5, 5]],
  draw: (p) => {
    for (const x of [1, 47, 92]) p.rect(x, 12, 3, 46, '#c9a26a');
    for (let y = 0; y < 18; y++) for (let x = 0; x < 96; x++) if ((x + y) % 2 || y < 1 || y > 16) p.dot(x, y, y < 2 ? '#7fd0a0' : '#2f8f5f', 0.92);
    p.rect(0, 17, 96, 2, '#1f5f40');
  },
};

const transformer: Piece = {
  w: 50, h: 58, outline: true, solid: [[-23, -6, 46, 6]], shade: 44,
  draw: (p) => {
    for (const x of [4, 43]) {
      p.rect(x, 2, 3, 55, '#8a8377');
      p.rect(x + 2, 2, 1, 55, '#665f55');
    }
    p.rect(2, 9, 46, 2, '#5f4a3a');
    for (const x of [12, 24, 36]) p.rect(x, 4, 2, 6, '#d8d2c0');
    p.box(12, 17, 27, 21, '#6f8f98', '#a8c4ca', '#465f66');
    for (let x = 15; x < 38; x += 4) p.rect(x, 19, 2, 16, '#54727a');
    p.rect(4, 38, 42, 3, '#5f4a3a');
    board(p, 14, 43, 23, 9, '#c8342c', 'DANGER', '#ffffff');
    for (const [x1, x2] of [[12, 16], [24, 25], [36, 34]]) p.line(x1, 9, x2, 17, '#2a2326');
  },
};

const hoarding: Piece = {
  w: 88, h: 66, outline: true, solid: [[-32, -5, 6, 5], [26, -5, 6, 5]], shade: 60, lamps: [{ x: 0, y: -42, scale: 0.8, tint: 0xfff0c8 }],
  draw: (p) => {
    for (const x of [14, 70]) p.rect(x, 40, 4, 25, '#53595c');
    p.box(1, 1, 86, 41, '#4a2f8a', '#c0a8f0', '#2a1a55');
    title(p, 44, 5, 'TEN', '#ffe27a', '#2a1a55');
    title(p, 44, 17, 'MINUTES', '#ffffff', '#2a1a55');
    label(p, 44, 30, 'BRINGS IT IN FORTY', '#c0a8f0');
    p.rect(5, 37, 78, 2, '#ffe27a');
  },
};

/** Three people wait here for a bus. The fourth is waiting for the fan. */
const shelter: Piece = {
  w: 72, h: 46, outline: true, solid: [[-33, -7, 66, 7]], shade: 66, lamps: [{ x: 0, y: -30, scale: 0.6, tint: 0xe4f2ff }],
  draw: (p) => {
    p.box(1, 1, 70, 8, '#2f8f6a', '#8fe0b8', '#1f5f48');
    label(p, 36, 3, 'BUS 534 UTTAM NGR', '#fff6d8');
    p.rect(4, 9, 64, 26, '#a3bfbd');
    p.line(8, 33, 20, 11, '#dcecec');
    p.line(12, 33, 24, 11, '#c3d8d6');
    for (const x of [3, 34, 67]) p.rect(x, 9, 2, 36, '#5f6a70');
    p.box(44, 12, 18, 21, '#f0c04a', '#fff0b0', '#a5812f');
    p.text(46, 14, 'YOUR', '#7a1f1b');
    p.text(48, 20, 'AD', '#7a1f1b');
    p.text(46, 26, 'HERE', '#7a1f1b');
    p.box(6, 33, 60, 4, '#8d959c', '#dfe4e4', '#53595c');
    for (const x of [10, 60]) p.rect(x, 37, 2, 7, '#53595c');
  },
  lit: (p) => p.rect(4, 9, 64, 24, '#e4f2ff', 0.18),
};

/** Municipal marigolds, planted for a visit that was postponed. */
const flowerbed: Piece = {
  w: 46, h: 13, solid: [[-22, -6, 44, 6]],
  draw: (p) => {
    p.box(0, 6, 46, 7, '#b5624a', '#d9927a', '#7d3f30');
    for (let i = 0; i < 46; i += 6) p.rect(i, 7, 1, 5, '#7d3f30');
    leaves(p, 23, 5, 21, 3, ['#23483a', '#356a40', '#5f9448', '#a5c25a'], 5);
    for (let i = 0; i < 15; i++) {
      const [x, y] = [3 + i * 2.9, 2 + (i * 7) % 4];
      p.rect(x, y, 2, 2, i % 3 ? '#f59a1c' : '#ffd24a');
      p.dot(x, y, '#fff0a0');
    }
  },
};

const brokenWall: Piece = {
  w: 46, h: 20, solid: [[-22, -6, 44, 6]],
  draw: (p) => {
    for (let i = 0; i < 6; i++) bricks(p, i * 8, [2, 0, 5, 9, 6, 11][i], 8 - (i === 5 ? 2 : 0), 20 - [2, 0, 5, 9, 6, 11][i], '#a7634a', '#82483a', '#c88a6c');
    p.rect(0, 19, 46, 1, INK, 0.7);
  },
};

export const verge: PieceSet = {
  matkas, handpump, milestone, junctionBox, cycle, 'cycle-stand': cycleStand, letterbox, phoneBooth, ...walls, tower, tanker, buckets, ambassador,
  taxiStand, mirrorTree, 'nursery-sign': nurserySign, 'pot-rack': potRack, greenNet, transformer, hoarding, brokenWall, shelter, flowerbed,
};
