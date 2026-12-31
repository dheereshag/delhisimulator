import type { Pix } from '../pix.ts';

export const radioIcons = {
  radio: (p: Pix): void => {
    p.line(11, 1, 8, 5, '#c9c4b8');
    p.box(1, 5, 14, 9, '#b4482f', '#d9694a', '#7c2c1d');
    p.oval(5, 9, 2, 2, '#2c2320');
    p.oval(5, 9, 1, 1, '#6a5a50');
    p.rect(9, 7, 5, 2, '#f0d890');
    p.dot(11, 7, '#c8302f');
    p.dot(11, 8, '#c8302f');
    p.rect(9, 11, 1, 1, '#f3e6c8');
    p.rect(11, 11, 1, 1, '#f3e6c8');
    p.rect(13, 11, 1, 1, '#f3e6c8');
  },
};
