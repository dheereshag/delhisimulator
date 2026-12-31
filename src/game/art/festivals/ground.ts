import { POWDERS } from './floor.ts';
import type { Pix, Sprite } from '../pix.ts';

/** Where the pattern is, and how far it reaches, on a picture of the lane seen from straight above. */
export const VIEW = { w: 760, h: 460, x: 380, y: 228, r: 116 } as const;
export const BOWL = { x: 174, y: 124, step: 31 } as const;

const STONES = ['#7a6a66', '#736360', '#80706a', '#6e5f5c'] as const;
const TALL = 37;

/** The flagstones of the lane, washed this morning for the occasion. */
export const ground: Sprite = {
  w: VIEW.w, h: VIEW.h,
  draw: p => {
    p.rect(0, 0, VIEW.w, VIEW.h, '#574a48');
    for (let row = 0; row * TALL < VIEW.h; row++) {
      for (let x = -((row * 29) % 50), i = 0; x < VIEW.w; i++) {
        const wide = 46 + (row * 13 + i * 17) % 26;
        p.rect(x + 1, row * TALL + 1, wide - 2, TALL - 2, STONES[(row * 3 + i) % STONES.length]);
        p.rect(x + 1, row * TALL + 1, wide - 2, 1, '#ffffff', 0.08);
        p.rect(x + 1, row * TALL + TALL - 2, wide - 2, 1, '#000000', 0.12);
        x += wide;
      }
    }
    for (let i = 0; i < 1100; i++) p.dot((i * 137) % VIEW.w, (i * 71 + i * i * 3) % VIEW.h, i % 2 ? '#8a7a74' : '#5f5250', 0.6);
  },
};

const steelBowl = (p: Pix, color: string): void => {
  p.oval(14, 14, 12, 12, '#6d7b8c');
  p.oval(14, 13, 12, 11, '#c6d0da');
  p.oval(14, 14, 10, 9, '#8696a6');
  p.oval(14, 15, 9, 8, color);
  for (let i = 0; i < 16; i++) p.dot(8 + (i * 7) % 13, 10 + (i * 5) % 9, i % 2 ? '#ffffff' : '#000000', 0.16);
  p.oval(11, 12, 3, 2, '#ffffff', 0.25);
};
export const bowls: Sprite = { w: 28, h: 28, frames: POWDERS.length, outline: true, draw: (p, frame) => steelBowl(p, POWDERS[frame]) };

/** A closed hand with powder running out of it, his or hers: open, pouring. */
const hand = (skin: string, dark: string, sleeve: string, bangles: boolean): Sprite => ({
  w: 34, h: 44, frames: 2, outline: true,
  draw: (p, frame) => {
    p.rect(14, 26, 12, 17, sleeve);
    p.rect(14, 26, 2, 17, '#ffffff', 0.15);
    p.rect(15, 18, 9, 10, skin);
    if (bangles) for (const [y, color] of [[22, '#f0c04a'], [24, '#e0608a'], [26, '#f0c04a']] as const) p.rect(14, y, 11, 1, color);
    p.oval(17, 13, 8, 7, skin);
    p.oval(20, 15, 5, 5, dark, 0.35);
    for (let i = 0; i < 4; i++) p.rect(8 + i * 4, 5 + Math.abs(i - 1), 3, 8, skin);
    for (let i = 0; i < 3; i++) p.rect(11 + i * 4, 6, 1, 7, dark);
    p.rect(6, 10 - frame * 3, 4, 7, skin);
    if (frame) p.rect(9, 4, 3, 3, dark);
  },
});
export const hands = { 'rangoli-his': hand('#b07a52', '#7d5236', '#4f86c0', false), 'rangoli-hers': hand('#c99468', '#96683f', '#c03f86', true) };
