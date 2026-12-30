import type { Pix } from '../pix.ts';

export const cityIcons = {
  eye: (p: Pix): void => {
    p.oval(8, 8, 7, 4, '#fff6e8');
    p.line(1, 8, 5, 4, '#5a3d2c');
    p.line(5, 4, 11, 4, '#5a3d2c');
    p.line(11, 4, 15, 8, '#5a3d2c');
    p.line(1, 8, 5, 12, '#a87c50');
    p.line(5, 12, 11, 12, '#a87c50');
    p.line(11, 12, 15, 8, '#a87c50');
    p.oval(8, 8, 3, 3, '#7a4a2a');
    p.oval(8, 8, 1, 1, '#1d1719');
    p.dot(7, 7, '#ffffff');
  },
  cat: (p: Pix): void => {
    p.rect(3, 3, 2, 3, '#a8622a');
    p.rect(11, 3, 2, 3, '#a8622a');
    p.oval(8, 9, 6, 5, '#e09a4a');
    for (const x of [6, 8, 10]) p.rect(x, 4, 1, 3, '#a8622a');
    p.oval(8, 11, 3, 2, '#ffd9a0');
    p.rect(5, 8, 1, 2, '#1d1719');
    p.rect(11, 8, 1, 2, '#1d1719');
    p.rect(8, 10, 1, 1, '#c0564a');
    p.line(1, 10, 3, 10, '#fff6e8');
    p.line(13, 10, 15, 10, '#fff6e8');
  },
};
