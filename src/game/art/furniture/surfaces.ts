import { chance, INK, type Wash } from '../gali/masonry.ts';
import type { Pix } from '../pix.ts';

/** Paint out of a tin, and the darker colour somebody always chooses for the lower part. */
interface Colours { wash: Wash; dado: Wash }

export const PAINTS = {
  sun: { wash: { base: '#e2bd62', light: '#f3d88c', dark: '#bd943f' }, dado: { base: '#b8693a', light: '#d98c56', dark: '#7f4326' } },
  sky: { wash: { base: '#6f97b8', light: '#93b7d0', dark: '#4f7593' }, dado: { base: '#34506f', light: '#527394', dark: '#22374e' } },
  rose: { wash: { base: '#cf8f8a', light: '#e4b0a6', dark: '#a86a68' }, dado: { base: '#7c4455', light: '#9c6070', dark: '#542c3a' } },
  lime: { wash: { base: '#e4e2d6', light: '#f6f5ec', dark: '#c0beb0' }, dado: { base: '#5f8a86', light: '#82aaa4', dark: '#40625f' } },
} as const satisfies Record<string, Colours>;
export type PaintId = keyof typeof PAINTS;

const DADO_TALL = 11;

/** One coat with a wide brush, by a man who was nearly careful at the edges. */
export function freshWall(p: Pix, x: number, y: number, w: number, id: PaintId): void {
  const { wash, dado } = PAINTS[id];
  const foot = y + 32 - DADO_TALL;
  p.rect(x, y, w, 32, wash.base);
  for (let i = 0; i < w; i++) {
    const stroke = chance(Math.floor(i / 5), 3);
    if (stroke > 0.72) p.rect(x + i, y + 2, 1, 32 - DADO_TALL - 2, wash.light, 0.35);
    else if (stroke < 0.16) p.rect(x + i, y + 2, 1, 32 - DADO_TALL - 2, wash.dark, 0.18);
  }
  p.rect(x, y, w, 2, wash.dark, 0.6);
  p.rect(x, foot, w, DADO_TALL, dado.base);
  p.rect(x, foot, w, 1, dado.light);
  for (let i = 0; i < w; i += 3) if (chance(i, 8) > 0.7) p.dot(x + i, foot - 1, dado.base);
  p.rect(x, y + 29, w, 3, dado.dark);
  p.rect(x, y + 31, w, 1, INK, 0.5);
}

/** Painted over, because nobody takes a wire down to paint. */
export function paintedWires(p: Pix, id: PaintId, lines: ReadonlyArray<readonly [x1: number, y1: number, x2: number, y2: number]>): void {
  const { wash } = PAINTS[id];
  for (const line of lines) {
    p.line(line[0], line[1] + 1, line[2], line[3] + 1, wash.dark);
    p.line(...line, wash.light);
  }
}

const WOOD = ['#a8713f', '#b57c47', '#9c6838', '#ad7542'] as const;

/** Teak by the metre. The same knot comes round every so often, like a face in a crowd. */
export function planks(p: Pix, x: number, y: number, w: number, h: number): void {
  for (let row = 0; row * 7 < h; row++) {
    const top = y + row * 7;
    const tall = Math.min(7, y + h - top);
    const shift = (row * 17) % 36;
    for (let i = 0; i < w; i++) {
      const board = Math.floor((i + shift) / 36);
      p.rect(x + i, top, 1, tall, WOOD[(board + row * 2) % WOOD.length]);
      if ((i + shift) % 36 === 0) p.rect(x + i, top, 1, tall, '#6e4524');
    }
    p.rect(x, top, w, 1, '#c98f58', 0.55);
    p.rect(x, top + tall - 1, w, 1, '#6e4524', 0.7);
    for (let i = 5; i < w; i += 13) if (tall > 4) p.rect(x + i + (row % 3) * 3, top + 3, 5 + (row + i) % 4, 1, '#8a5a30', 0.6);
    if (tall > 4) p.dot(x + (row * 53 + 20) % w, top + 4, '#7a4c28');
  }
  for (let i = 0; i < 5; i++) p.rect(x, y + i, w, 1, INK, 0.28 - i * 0.05);
}

/** A tin with the colour running down it. */
export function tin(p: Pix, id: PaintId): void {
  const { wash } = PAINTS[id];
  p.box(2, 4, 12, 11, '#c9ced2', '#f2f5f6', '#80868d');
  p.rect(2, 7, 12, 5, wash.base);
  p.oval(8, 4, 6, 1, wash.light);
  p.rect(4, 4, 2, 4, wash.light);
  p.rect(11, 4, 1, 6, wash.light);
  p.line(3, 3, 8, 0, '#8d939a');
  p.line(8, 0, 13, 3, '#8d939a');
}
