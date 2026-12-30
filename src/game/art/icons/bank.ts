import type { Pix } from '../pix.ts';

export const bankIcons = {
  bank: (p: Pix): void => {
    for (let i = 0; i < 6; i++) p.rect(7 - i, 1 + Math.floor(i * 0.8), 2 + i * 2, 1, '#e9d8b0');
    p.rect(2, 5, 12, 2, '#c9a867');
    for (const x of [3, 7, 11]) p.box(x, 7, 2, 5, '#f3e6c8', '#ffffff', '#b99a5c');
    p.rect(1, 12, 14, 2, '#c9a867');
    p.rect(1, 13, 14, 1, '#8c6d3a');
    p.rect(7, 3, 2, 1, '#8c6d3a');
  },
  towtruck: (p: Pix): void => {
    p.box(1, 5, 6, 6, '#e8b23a', '#ffd774', '#9a6c1a');
    p.rect(2, 6, 3, 2, '#9fd6e0');
    p.rect(7, 9, 8, 2, '#4b4a55');
    p.line(8, 8, 13, 2, '#c8413c');
    p.line(13, 2, 13, 6, '#c9c4b8');
    p.rect(12, 6, 2, 1, '#c9c4b8');
    for (const x of [4, 12]) {
      p.oval(x, 12, 2, 2, '#26222a');
      p.dot(x, 12, '#8b8794');
    }
  },
  gavel: (p: Pix): void => {
    p.line(6, 7, 13, 13, '#9a6a3c');
    p.line(7, 7, 14, 13, '#c08a52');
    for (let i = 0; i < 4; i++) p.line(3 + i, 7 - i, 6 + i, 10 - i, i % 3 ? '#a8743f' : '#7a4f28');
    p.rect(1, 13, 7, 2, '#7a4f28');
    p.rect(1, 13, 7, 1, '#c08a52');
  },
};
