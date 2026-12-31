import { INK } from '../landmarks/kit.ts';
import { Pix, type Sprite } from '../pix.ts';

export const PLATE = { w: 78, h: 46 } as const;

/** A steel table that is wiped once an hour, by the same cloth since 1998. */
export function tabletop(w: number, h: number): Pix {
  const p = new Pix(w, h);
  p.rect(0, 0, w, h, '#8f9aa0');
  p.rect(0, 0, w, 2, '#d8e0e4');
  p.rect(0, 2, w, 2, '#b4bfc5');
  for (let i = 0; i < 26; i++) p.rect((i * 97) % w, 8 + (i * 31) % (h - 10), 24 + (i * 13) % 40, 1, i % 2 ? '#a5b0b6' : '#7f8a90', 0.7);
  for (const [x, y] of [[26, h - 24], [w - 40, 16]] as const) {
    p.oval(x, y, 9, 4, '#6f7a80', 0.45);
    p.oval(x, y, 7, 3, '#8f9aa0');
  }
  return p;
}

const BREADS = [['#e2a04a', '#f6cc80', '#9c5a26'], ['#d69a4e', '#ecc07c', '#95582a'], ['#a88a66', '#bfa584', '#7a6248']] as const;

/** 0 is an empty plate, then hot, right and cold. */
export const plate: Sprite = {
  w: PLATE.w, h: PLATE.h, frames: 4,
  draw: (p, frame) => {
    p.oval(39, 27, 37, 17, INK, 0.3);
    p.oval(39, 23, 37, 18, INK);
    p.oval(39, 23, 36, 17, '#c3ccd1');
    p.oval(39, 22, 33, 14, '#e6ecef');
    p.oval(39, 24, 32, 13, '#b2bcc2');
    for (const [x, y, color, light] of [[62, 17, '#8a4a2a', '#c07a44'], [65, 27, '#7f9a3a', '#b4cc6a']] as const) {
      p.oval(x, y, 6, 4, '#8f9aa0');
      p.oval(x, y, 5, 3, color);
      p.oval(x - 1, y - 1, 2, 1, light);
    }
    if (!frame) return;
    const [base, light, dark] = BREADS[frame - 1];
    p.oval(33, 22, 23, 11, dark);
    p.oval(33, 20, 23, 11, base);
    p.oval(30, 18, 16, 6, light, 0.55);
    for (const [x, y, r] of [[22, 19, 3], [33, 15, 2], [42, 20, 4], [30, 25, 3], [47, 25, 2], [16, 23, 2]] as const) p.oval(x, y, r, Math.max(1, r - 1), dark, 0.75);
    p.box(29, 16, 8, 5, frame === 3 ? '#e9dfae' : '#ffe98a', '#fffbd8', '#d0a83c');
    if (frame < 3) p.oval(33, 22, 8, 2, '#ffe07a', 0.5);
  },
};

/** His own hand, about to do something. */
export const hand: Sprite = {
  w: 30, h: 34, outline: true,
  draw: (p) => {
    p.rect(9, 0, 13, 15, '#a87048');
    p.rect(9, 0, 3, 15, '#c08a60');
    p.oval(15, 18, 8, 6, '#a87048');
    p.oval(12, 17, 4, 4, '#c08a60');
    for (const [x, y] of [[7, 21], [11, 24], [15, 25], [19, 23]] as const) {
      p.rect(x, y, 3, 7, '#a87048');
      p.rect(x, y, 1, 7, '#c08a60');
      p.dot(x + 1, y + 6, '#e8c0a0');
    }
    p.line(23, 17, 26, 24, '#a87048');
    p.line(24, 17, 27, 24, '#8a5a3c');
  },
};

export const steam: Sprite = { w: 8, h: 8, draw: (p) => { p.oval(4, 4, 2, 2, '#ffffff', 0.5); p.oval(4, 4, 1, 1, '#ffffff', 0.8); } };
