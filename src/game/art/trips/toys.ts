import type { SpriteSet } from '../pix.ts';

export const toySprites: SpriteSet = {
  toy: {
    w: 15, h: 13, frames: 4,
    draw: (p, frame) => {
      const wide = [6, 4, 1, 4][frame];
      p.rect(7, 4, 1, 7, '#e8f0ff');
      p.rect(7 - wide, 3, wide * 2 + 1, 1, '#7fc8ff');
      p.rect(7 - wide, 4, Math.max(1, wide >> 1), 1, '#3f7fe8');
      p.rect(7, 2, 1, 2, '#ffffff');
      p.oval(7, 10, 1, 1, '#9affea');
    },
  },
  band: { w: 13, h: 16, outline: true, draw: (p) => { p.rect(5, 8, 3, 7, '#8a5a3a'); p.line(6, 8, 2, 2, '#8a5a3a'); p.line(7, 8, 10, 2, '#8a5a3a'); p.rect(1, 1, 2, 2, '#c8342c'); p.rect(10, 1, 2, 2, '#c8342c'); } },
  duck: {
    w: 26, h: 22, frames: 2, outline: true,
    draw: (p, frame) => {
      const y = frame * 2;
      p.oval(12, 15 + (frame >> 1), 9, 5 - frame, '#ffd23c');
      p.oval(16, 6 + y, 5, 5, '#ffd23c');
      p.oval(15, 4 + y, 2, 2, '#fff0a0');
      p.rect(21, 6 + y, 4, 2, '#e8782a');
      p.rect(17, 5 + y, 1, 2, '#1d1719');
      p.oval(9, 14, 4, 2, '#e8b020');
    },
  },
};
