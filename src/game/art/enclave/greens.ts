import type { Pix } from '../pix.ts';
import { leaves } from '../landmarks/kit.ts';

type Tones = readonly [dark: string, mid: string, light: string, tip: string];

export const CLIPPED: Tones = ['#1f4030', '#2f5f3e', '#478450', '#7cb069'];
const CANOPY: readonly Tones[] = [['#1b3a30', '#28523a', '#3a7048', '#5f9657'], ['#20402f', '#33603c', '#4d8049', '#7ba75c'], ['#193430', '#264c40', '#376a52', '#5b9069']];

/** A hedge that somebody checks with a ruler. */
export function hedge(p: Pix, x: number, y: number, w: number, h: number): void {
  const [dark, mid, light, tip] = CLIPPED;
  p.rect(x + 1, y + h, w, 2, '#16302a', 0.35);
  p.rect(x, y - 5, w, h + 5, dark);
  p.rect(x, y - 6, w, h, mid);
  p.rect(x, y - 6, w, 1, tip);
  p.specks(x, y - 5, w, h - 1, [light, light, mid, tip], Math.round(w * h * 0.3), Math.round(x + y));
  p.specks(x, y + 1, w, h - 2, [mid, '#183328'], Math.round(w * h * 0.14), Math.round(x + w));
}

/** The gardens behind the houses: old trees that were here before the wall. */
export function canopy(p: Pix, w: number, bottom: number): void {
  p.rect(0, 0, w, bottom, '#17322c');
  for (let row = 0, y = -4; y < bottom + 4; y += 17, row++) {
    for (let x = (row % 2) * 19 - 8, i = 0; x < w + 20; i++) {
      const seed = row * 13 + i * 7;
      const r = 15 + seed % 9;
      leaves(p, x, y + seed % 7, r, r - 5, CANOPY[seed % 3], seed);
      x += r + 10 + seed % 5;
    }
  }
}

/** A ball, a cone, a corkscrew or a small dog, in a stone pot. The gardener was asked for a swan. */
export type Topiary = 'ball' | 'cone' | 'spiral' | 'dog';

const rowsOf: Record<Topiary, (i: number) => number> = {
  ball: i => i < 14 ? Math.sqrt(49 - (i - 7) ** 2) : 0,
  cone: i => 1 + i * 0.34,
  spiral: i => 2 + i * 0.2 + (i % 5 < 2 ? 2 : 0),
  dog: () => 0,
};

export function topiary(p: Pix, kind: Topiary, cx: number, foot: number): void {
  const [dark, mid, light, tip] = CLIPPED;
  p.box(cx - 5, foot - 7, 10, 7, '#d8d0be', '#f4eee0', '#9d9484');
  p.rect(cx - 6, foot - 8, 12, 2, '#e9e2d2');
  if (kind === 'dog') return clippedDog(p, cx, foot - 9);
  const tall = kind === 'ball' ? 14 : 22;
  for (let i = 0; i < tall; i++) {
    const half = Math.round(rowsOf[kind](i));
    const y = foot - 8 - tall + i;
    p.rect(cx - half, y, half * 2, 1, kind === 'spiral' && i % 5 === 2 ? dark : mid);
    p.rect(cx - half, y, Math.max(1, Math.round(half * 0.7)), 1, i % 3 ? light : tip);
    p.rect(cx + half - 2, y, 2, 1, dark);
  }
}

function clippedDog(p: Pix, cx: number, y: number): void {
  const [dark, mid, light, tip] = CLIPPED;
  for (const x of [-7, -4, 3, 6]) p.rect(cx + x, y - 5, 2, 6, dark);
  p.rect(cx - 8, y - 11, 16, 7, mid);
  p.rect(cx - 8, y - 11, 15, 2, light);
  p.rect(cx + 5, y - 17, 7, 7, mid);
  p.rect(cx + 5, y - 17, 6, 1, tip);
  p.rect(cx + 11, y - 14, 3, 3, light);
  p.rect(cx + 5, y - 15, 2, 5, dark);
  p.line(cx - 9, y - 11, cx - 11, y - 16, light);
}

/** Flowers in rows, as if they had been told. */
export function bed(p: Pix, x: number, y: number, w: number, h: number, colors: readonly string[]): void {
  p.rect(x, y, w, h, '#4a3a30');
  p.rect(x, y, w, 1, '#6b5644');
  for (let j = 1; j < h; j += 3) for (let i = (j % 2) + 1; i < w - 1; i += 3) {
    p.rect(x + i, y + j, 2, 2, '#3f7a48');
    p.dot(x + i, y + j - 1, colors[(i + j) % colors.length]);
    p.dot(x + i + 1, y + j, colors[(i * 3 + j) % colors.length]);
  }
}
