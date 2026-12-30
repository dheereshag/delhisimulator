import type { Rect } from '../../map.ts';
import { mix } from '../figure/solid.ts';
import type { Pix } from '../pix.ts';

/** One street in the whole picture has no lamp of its own. That is his. */
export const LANE_LIGHT = { x: 214, y: 92 } as const;

const DUSK = { sky: ['#3f4a7a', '#c9708a', '#ffc27a'], far: '#7a5a7f', near: '#4a3a58', light: '#ffd98c' } as const;
const NIGHT = { sky: ['#141a38', '#2c2f58', '#6a4a6a'], far: '#2f2f50', near: '#1f1f38', light: '#ffcf7a' } as const;

const blend = ([a, b, c]: readonly [string, string, string], t: number): string => t < 0.55 ? mix(a, b, t / 0.55) : mix(b, c, (t - 0.55) / 0.45);

/** The whole city, from the one place in it where it is quiet. */
export function skyline(p: Pix, [x, y, w, h]: Rect, dark: boolean): void {
  const { sky, far, near, light } = dark ? NIGHT : DUSK;
  for (let row = 0; row < h; row++) p.rect(x, y + row, w, 1, blend(sky, row / h));
  if (dark) p.specks(x, y, w, h * 0.4, ['#ffffff', '#b9c4ea'], 46, 5);
  else p.oval(x + w * 0.72, y + h * 0.6, 11, 11, '#ffe7a8');
  row(p, [x, y, w, h], 34, 17, 7, far, light, dark ? 5 : 11);
  row(p, [x, y, w, h], 18, 23, 3, near, light, dark ? 3 : 6);
  hisLane(p, near, light);
}

/** Towers, water tanks and one crane that has been there since he was born. */
function row(p: Pix, [x, y, w, h]: Rect, tall: number, step: number, seed: number, color: string, light: string, every: number): void {
  for (let i = 0, left = 0; left < w; i++) {
    const wide = Math.min(w - left, step - 6 + (i * seed) % 11);
    const high = Math.round(tall * (0.45 + ((i * 37 + seed) % 11) / 16));
    const top = y + h - high;
    p.rect(x + left, top, wide, high, color);
    p.rect(x + left, top, wide, 1, light, 0.25);
    if (i % 4 === 1) p.rect(x + left + 3, top - 4, 5, 4, color);
    if (i % 9 === 4) p.rect(x + left + 4, top - 9, 1, 9, color);
    for (let dy = 4; dy < high - 2; dy += 5) for (let dx = 2; dx < wide - 2; dx += 4) if ((dx * 7 + dy * 5 + i * 3) % every === 0) p.rect(x + left + dx, top + dy, 2, 2, light, 0.85);
    left += wide;
  }
}

function hisLane(p: Pix, near: string, light: string): void {
  const { x, y } = LANE_LIGHT;
  p.rect(x - 15, y - 3, 32, 17, near);
  p.rect(x - 14, y - 4, 7, 2, mix(near, '#000000', 0.2));
  p.rect(x + 4, y - 6, 6, 3, mix(near, '#000000', 0.2));
  p.rect(x - 1, y - 2, 3, 16, mix(near, '#000000', 0.45));
  p.rect(x, y + 2, 1, 1, light);
  p.rect(x + 7, y + 3, 2, 2, light, 0.9);
}
