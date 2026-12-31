import { INK } from '../landmarks/kit.ts';
import type { Pix, Sprite } from '../pix.ts';

function drum(p: Pix, cx: number, wide: number, tall: number, [body, light, dark]: readonly [string, string, string], pressed: boolean): void {
  const top = 12;
  for (let i = 0; i < tall; i++) {
    const half = Math.round(wide * (1 - 0.34 * (i / tall) ** 2.2));
    p.rect(cx - half, top + i, half * 2 + 1, 1, body);
    p.rect(cx - half + 2, top + i, 4, 1, light, 0.8);
    p.rect(cx + half - 5, top + i, 5, 1, dark, 0.8);
  }
  for (let k = -3; k <= 3; k++) p.line(cx + k * wide * 0.3, top + 3, cx + k * wide * 0.22, top + tall - 4, '#efe0c0', 0.75);
  p.oval(cx, top, wide, 9, INK);
  p.oval(cx, top - 1 + Number(pressed), wide - 1, 8, '#c9a06a');
  p.oval(cx, top - 1 + Number(pressed), wide - 4, 6, pressed ? '#fff6dc' : '#f0e2c4');
  p.oval(cx - 2, top - 1 + Number(pressed), Math.round(wide * 0.36), 3, '#2f2826');
}

/** Low on the left, high on the right. Struck in the frames after the first. */
export const drums: Sprite = {
  w: 132, h: 62, frames: 3,
  draw: (p, frame) => {
    drum(p, 36, 33, 44, ['#b8a07a', '#e4d2ac', '#7a6448'], frame === 1);
    drum(p, 101, 24, 44, ['#8a4a2a', '#c07a4a', '#5a2c1a'], frame === 2);
    for (const [cx, r] of [[36, 24], [101, 19]] as const) p.oval(cx, 57, r, 4, '#a82f3a');
  },
};
export const tin: Sprite = { w: 24, h: 18, outline: true, draw: (p) => { p.box(3, 6, 18, 11, '#c8a03c', '#ffe08a', '#7a5a1f'); p.oval(12, 6, 9, 3, '#4a3818'); for (const [x, y] of [[8, 6], [12, 7], [15, 5]] as const) p.rect(x, y, 2, 1, '#e8edf0'); } };
export const coin: Sprite = { w: 4, h: 4, draw: (p) => { p.oval(2, 2, 1, 1, '#e8edf0'); p.dot(1, 1, '#ffffff'); } };
