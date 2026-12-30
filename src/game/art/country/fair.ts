import { bazaar } from '../landmarks/bazaar.ts';
import { awning, bulbs, INK, label, shine, wire, type Piece, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { lamplit } from './cottages.ts';

const CABINS = ['#c43c33', '#f0c04a', '#c43c33', '#f0c04a', '#c43c33', '#f0c04a', '#c43c33', '#f0c04a'];
const RADIUS = 46;
/** Every other cabin is alike, so the picture repeats after two of them. */
export const WHEEL_FRAMES = 12;
export const WHEEL = { cabins: CABINS.length, radius: RADIUS, hub: 74 } as const;
/** How far a cabin has moved, in cabins, at each frame. */
export const TURN_PER_FRAME = 2 / WHEEL_FRAMES;

function wheelAt(cx: number, cy: number, turn: number, each: (x: number, y: number, i: number) => void): void {
  for (let i = 0; i < CABINS.length; i++) {
    const angle = (i + turn) * Math.PI * 2 / CABINS.length;
    each(cx + Math.cos(angle) * RADIUS, cy + Math.sin(angle) * RADIUS, i);
  }
}

function rim(p: Pix, cx: number, cy: number): void {
  for (let i = 0; i < 300; i++) for (const far of [RADIUS, RADIUS - 1, RADIUS - 9]) p.dot(cx + Math.cos(i * Math.PI / 150) * far, cy + Math.sin(i * Math.PI / 150) * far, far === RADIUS ? '#dfe6ea' : '#8d959c');
}

/** Turned by a diesel engine and one uncle who says when it is enough. */
const wheel: Piece = {
  w: 116, h: 132, frames: WHEEL_FRAMES, outline: true, shade: 80, solid: [[-34, -10, 68, 9]],
  draw: (p, frame) => {
    const [cx, cy] = [58, 58];
    p.line(cx - 2, cy, 26, 130, '#2f6fa8');
    p.line(cx - 1, cy, 27, 130, '#6fa8d8');
    p.line(cx + 2, cy, 90, 130, '#2f6fa8');
    p.line(cx + 3, cy, 91, 130, '#1f4a78');
    rim(p, cx, cy);
    wheelAt(cx, cy, frame * TURN_PER_FRAME, (x, y) => p.line(cx, cy, x, y, '#aeb6bc'));
    p.oval(cx, cy, 5, 5, '#f0c04a');
    p.oval(cx, cy, 2, 2, '#c43c33');
    wheelAt(cx, cy, frame * TURN_PER_FRAME, (x, y, i) => {
      const [left, top] = [Math.round(x) - 7, Math.round(y)];
      p.rect(left, top, 14, 2, CABINS[(i + 3) % CABINS.length]);
      p.rect(left + 1, top + 2, 1, 6, '#8d959c');
      p.rect(left + 12, top + 2, 1, 6, '#8d959c');
      if (i % 2) p.rect(left + 5, top + 3, 4, 5, '#a87048');
      p.box(left, top + 8, 14, 5, CABINS[i], '#ffffff', INK);
    });
    p.box(20, 124, 76, 7, '#a87a4a', '#d9ae78', '#6b4a2c');
  },
};

function shape(paint: (p: Pix) => void, cloth: string, stripe: string, sign: string): Piece {
  const lights = bulbs(4, 16, 58, 16, 2, 8);
  return lamplit(62, 48, s => {
    const { day: p } = s;
    for (const x of [3, 56]) p.rect(x, 12, 3, 36, '#8d6244');
    p.box(5, 28, 52, 18, '#a87a4a', '#d9ae78', '#6b4a2c');
    for (let i = 8; i < 56; i += 10) p.rect(i, 33, 1, 12, '#6b4a2c');
    paint(p);
    awning(p, 0, 6, 62, 10, cloth, stripe);
    p.rect(12, 0, 38, 9, INK);
    p.rect(13, 1, 36, 7, '#fff1cf');
    label(p, 31, 2, sign, '#a5281f');
    shine(s.lit, lights);
  }, { outline: true, shade: 60, solid: [[-28, -14, 56, 12]], lamps: [{ x: 0, y: -26, scale: 0.7, tint: 0xffc878 }] });
}

function heaps(p: Pix, colors: readonly string[]): void {
  for (const [i, color] of colors.entries()) {
    const x = 11 + i * 10;
    p.oval(x, 27, 5, 3, '#c9a878');
    for (let j = 0; j < 9; j++) p.rect(x - 4 + (j * 5) % 8, 22 + (j * 3) % 5, 2, 2, color);
    p.rect(x - 2, 22, 2, 1, '#ffffff', 0.5);
  }
}

const vegetables = shape(p => heaps(p, ['#e8482f', '#5fae5a', '#f1ecdc', '#7a3a8a', '#e8862a']), '#3f8a5a', '#f1ecdc', 'TODAY');
const spirals = shape(p => {
  p.oval(20, 25, 12, 4, '#4a4446');
  p.oval(20, 24, 10, 3, '#e8a13f');
  for (const [x, y] of [[40, 24], [48, 25], [44, 21]]) { p.oval(x, y, 4, 3, '#e8791b'); p.oval(x, y, 2, 1, '#ffc060'); }
}, '#e8862a', '#fff1cf', 'SWEETS');
const seeds = shape(p => heaps(p, ['#d8b04a', '#3a2a24', '#e8d8a8', '#8f7148', '#c9824a']), '#2f6fa8', '#e8eef0', 'SEEDS');
const tools = shape(p => {
  for (const [i, x] of [10, 20, 30, 40, 50].entries()) {
    p.rect(x, 18, 2, 10, '#8d6244');
    p.rect(x - 2 + (i % 2) * 2, 15, 6, 4, '#aeb6bc');
    p.rect(x - 2 + (i % 2) * 2, 15, 6, 1, '#eef2f4');
  }
}, '#a5382f', '#f0c04a', 'TOOLS');

/** The scale at the ring. A thumb weighs four hundred grams. */
const scale: Piece = {
  w: 34, h: 40, outline: true, shade: 26, solid: [[-13, -9, 26, 8]],
  draw: p => {
    p.box(3, 30, 28, 8, '#3f7a9a', '#8ab8d0', '#27506a');
    p.rect(5, 28, 24, 2, '#c4ccd2');
    p.rect(26, 8, 3, 22, '#8d959c');
    p.oval(27, 8, 6, 6, '#f4f1e2');
    p.oval(27, 8, 7, 7, '#c43c33', 0.35);
    p.line(27, 8, 30, 4, '#c43c33');
    p.box(8, 14, 15, 15, '#d9c496', '#f4e8c8', '#a08a5e');
  },
};

const sack: Piece = {
  w: 18, h: 18, outline: true, shade: 16, solid: [[-7, -7, 14, 6]],
  draw: p => {
    p.box(2, 4, 14, 13, '#d9c496', '#f4e8c8', '#a08a5e');
    p.rect(5, 1, 8, 4, '#cbb083');
    p.rect(5, 4, 8, 1, '#8d6244');
    p.rect(12, 6, 3, 10, '#b59f70');
  },
};

const FLAGS = ['#e8482f', '#f0c04a', '#3f8fc0', '#5fae5a', '#e8608a'];
const bunting: Piece = {
  w: 130, h: 18,
  draw: p => {
    wire(p, 0, 1, 129, 1, 7);
    for (let i = 0; i < 16; i++) {
      const x = 3 + i * 8;
      const y = 1 + Math.round(28 * (x / 129) * (1 - x / 129));
      for (let j = 0; j < 5; j++) p.rect(x + j / 2, y + j, 6 - j, 1, FLAGS[i % FLAGS.length]);
    }
  },
};

/** What the market ground wears on Wednesdays, and what it adds for a fair. */
export const fair: PieceSet = {
  wheel, vegetables, spirals, seeds, tools, scale, sack, bunting,
  clothes: bazaar.clothes, bangles: bazaar.bangles, toys: bazaar.toys,
};
