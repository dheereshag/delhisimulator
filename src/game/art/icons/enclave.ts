import type { Pix } from '../pix.ts';

export const enclaveIcons = {
  orchid: (p: Pix): void => {
    p.line(8, 14, 7, 7, '#4f8a4e');
    p.rect(8, 11, 4, 2, '#6fae5e');
    for (const [x, y] of [[4, 5], [11, 5], [7, 2], [5, 8], [10, 8]]) p.oval(x, y, 2, 2, '#e26aa8');
    p.rect(3, 4, 2, 1, '#ffc4e0');
    p.rect(7, 5, 2, 2, '#f0c84a');
  },
  shoe: (p: Pix): void => {
    p.rect(2, 5, 6, 6, '#6d2f1f');
    p.rect(7, 8, 7, 3, '#6d2f1f');
    p.rect(3, 5, 4, 1, '#a8553a');
    p.rect(8, 8, 3, 1, '#a8553a');
    p.rect(2, 11, 12, 2, '#26242a');
  },
  wristwatch: (p: Pix): void => {
    p.rect(6, 1, 4, 14, '#6d4526');
    p.oval(8, 8, 5, 5, '#e9c46a');
    p.oval(8, 8, 3, 3, '#fffaf0');
    p.rect(8, 6, 1, 3, '#26242a');
    p.rect(8, 8, 2, 1, '#26242a');
  },
  loaf: (p: Pix): void => {
    p.oval(8, 9, 6, 4, '#b5713a');
    p.rect(4, 6, 7, 1, '#e8b06a');
    for (const x of [5, 8, 11]) p.line(x, 6, x - 1, 10, '#fbe3b4');
  },
  golf: (p: Pix): void => {
    p.oval(8, 13, 6, 2, '#5f9657');
    p.rect(9, 2, 1, 11, '#f6efdf');
    p.rect(3, 2, 6, 4, '#d8402f');
    p.oval(5, 12, 1, 1, '#ffffff');
  },
  gavel: (p: Pix): void => {
    p.box(4, 2, 7, 5, '#8a5a34', '#c98f5a', '#5a3820');
    p.line(8, 7, 13, 13, '#a8703f');
    p.line(9, 7, 14, 13, '#a8703f');
    p.box(1, 12, 8, 3, '#6d4526', '#a8703f', '#4a2f1a');
  },
  spoon: (p: Pix): void => {
    p.oval(5, 4, 3, 3, '#cfd8e2');
    p.oval(4, 3, 1, 1, '#ffffff');
    p.line(7, 7, 13, 14, '#aebccb');
    p.line(8, 7, 14, 14, '#7d8a99');
  },
  horse: (p: Pix): void => {
    p.rect(6, 3, 5, 11, '#8a5230');
    p.rect(3, 6, 5, 4, '#8a5230');
    p.rect(2, 8, 3, 3, '#5f3820');
    p.rect(10, 3, 3, 10, '#3a241a');
    p.rect(7, 1, 2, 3, '#8a5230');
    p.rect(7, 6, 1, 1, '#fffaf0');
  },
  juice: (p: Pix): void => {
    p.box(4, 5, 8, 10, '#e9795a', '#ffc19a', '#b04a34');
    p.rect(4, 4, 8, 2, '#ffe6c8');
    p.line(8, 5, 11, 0, '#f6efdf');
    p.oval(12, 5, 2, 2, '#f0c84a');
  },
  scissors: (p: Pix): void => {
    p.line(3, 2, 10, 10, '#cfd8e2');
    p.line(12, 2, 5, 10, '#aebccb');
    for (const x of [4, 11]) {
      p.oval(x, 12, 2, 2, '#c8447f');
      p.dot(x, 12, '#fff6e2');
    }
  },
};
