import { label } from '../landmarks/kit.ts';
import { Pix } from '../pix.ts';
import { sheet } from './little.ts';

const GRAPHITE = ['#3a3638', '#5c5759', '#8b8582', '#b8b0a4'] as const;

/** Turns what was in front of him into pencil on paper: edges first, and lines across whatever is dark. */
export function pencil(data: Uint8ClampedArray, w: number, h: number, title: string): Pix {
  const p = new Pix(w + 14, h + 24);
  sheet(p, w, h);
  const grey = (x: number, y: number): number => {
    const i = (Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))) * 4;
    return (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255;
  };
  // Dark is whatever is darker than the rest, or nobody could draw at dusk.
  let [low, high] = [1, 0];
  for (let i = 0; i < w * h; i += 7) [low, high] = [Math.min(low, grey(i % w, Math.floor(i / w))), Math.max(high, grey(i % w, Math.floor(i / w)))];
  const range = Math.max(0.15, high - low);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // Nobody draws into the corners.
    const rim = Math.max(Math.abs(x / w - 0.5), Math.abs(y / h - 0.5)) * 2;
    if (rim > 0.9 && (x * 7 + y * 13) % 5 < 3) continue;
    const edge = (Math.abs(grey(x + 1, y) - grey(x - 1, y)) + Math.abs(grey(x, y + 1) - grey(x, y - 1))) / range;
    const tone = (grey(x, y) - low) / range;
    if (edge > 0.28) p.dot(x + 6, y + 6, GRAPHITE[edge > 0.7 ? 0 : edge > 0.45 ? 1 : 2]);
    else if (tone < 0.55 && (x + y) % (tone < 0.25 ? 2 : 4) === 0) p.dot(x + 6, y + 6, GRAPHITE[tone < 0.25 ? 2 : 3]);
  }
  label(p, (w + 12) / 2, h + 11, title, '#5c5759');
  return p;
}
