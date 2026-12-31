import type { Pix, Sprite } from '../pix.ts';
import { board } from './openings.ts';

const [PAINT, WORN] = ['#ece2c6', '#c9b98f'];
/** Bays, from its left edge. */
const LINES = [0, 18, 37, 56] as const;

/** Four white lines that somebody repaints before every election. */
const bays: Sprite = {
  w: 57, h: 25,
  draw: (p: Pix) => {
    for (const x of LINES) for (let y = 0; y < 25; y++) p.rect(x, y, 1, 1, y % 7 === 3 ? WORN : PAINT, y % 7 === 3 ? 0.35 : 0.8);
    p.rect(0, 0, 57, 1, PAINT, 0.7);
    for (const x of [9, 28, 47]) {
      p.oval(x - 3, 20, 2, 2, PAINT, 0.45);
      p.oval(x + 3, 20, 2, 2, PAINT, 0.45);
      p.line(x - 2, 18, x + 2, 18, PAINT, 0.45);
    }
  },
};

const sign: Sprite = {
  w: 40, h: 32, outline: true,
  draw: (p: Pix) => {
    p.rect(19, 18, 2, 13, '#7d8286');
    p.rect(19, 18, 1, 13, '#b9bfc0');
    p.rect(16, 29, 8, 2, '#8a8377');
    board(p, 2, 2, ['TWO', 'WHEELERS'], '#26549a', '#ffffff');
  },
};

export const standPieces = { bays, sign } satisfies Record<string, Sprite>;
