import { INK } from '../landmarks/kit.ts';
import type { SpriteSet } from '../pix.ts';

/** Things to drive round, and the reason to. */
export const laneSprites: SpriteSet = {
  hole: {
    w: 34, h: 14,
    draw: (p) => {
      p.oval(17, 7, 15, 5, '#5a4c42');
      p.oval(17, 8, 13, 4, '#33292a');
      p.oval(17, 9, 10, 2, '#5f7f92');
      p.rect(11, 9, 6, 1, '#a8c4d2');
      for (const [x, y] of [[2, 4], [30, 10], [27, 2]] as const) p.rect(x, y, 2, 2, '#8a7866');
    },
  },
  cake: {
    w: 22, h: 24, frames: 4, outline: true,
    draw: (p, frame) => {
      const lean = frame;
      p.box(1, 21, 20, 2, '#d8dde0', '#ffffff', '#8a949a');
      const floors = [[3, 15, 16, 6], [5, 9, 12, 6], [7, 4, 8, 5]].slice(0, frame === 3 ? 2 : 3);
      for (const [i, [x, y, w, h]] of floors.entries()) {
        const left = x + (lean * i >> 1);
        p.box(left, y, w, h, '#f6d8e0', '#fff4f6', '#d89aae');
        p.rect(left, y + 2, w, 1, '#c8505f');
        for (let k = 1; k < w; k += 3) p.rect(left + k, y, 1, 2 + ((k + frame) % 3), '#fff8ee');
      }
      if (frame < 3) p.oval(11 + lean, 2, 1, 1, '#c8242f');
      else p.oval(17, 20, 3, 1, '#c8505f');
    },
  },
  ring: {
    w: 22, h: 22,
    draw: (p) => {
      for (const [r, alpha] of [[10, 0.35], [7, 0.6], [4, 0.9]] as const) for (let a = -7; a <= 7; a++) p.dot(4 + Math.cos(a / 9) * r, 11 + Math.sin(a / 9) * r, '#fff2b0', alpha);
    },
  },
  crumbs: { w: 3, h: 3, draw: (p) => { p.rect(0, 0, 3, 3, '#f6d8e0'); p.dot(1, 1, '#c8505f'); p.dot(2, 2, INK, 0.4); } },
};
