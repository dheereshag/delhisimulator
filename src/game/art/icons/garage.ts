import type { Pix } from '../pix.ts';

export const garageIcons = {
  key: (p: Pix): void => {
    p.oval(5, 5, 4, 4, '#e8c25a');
    p.oval(5, 5, 1, 1, '#6d4a1c');
    for (let i = 0; i < 7; i++) p.rect(7 + i, 7 + i, 2, 2, '#e8c25a');
    p.rect(12, 9, 2, 2, '#c99a34');
    p.rect(10, 13, 2, 2, '#c99a34');
    p.rect(3, 3, 2, 1, '#fff1c0');
  },
  paintpot: (p: Pix): void => {
    p.box(3, 6, 10, 9, '#a3a9ae', '#d9dee0', '#6d7378');
    p.rect(3, 5, 10, 2, '#c03a34');
    p.rect(5, 6, 2, 6, '#c03a34');
    p.rect(9, 6, 1, 3, '#c03a34');
    p.line(3, 5, 8, 1, '#6d7378');
    p.line(8, 1, 13, 5, '#6d7378');
  },
  wheel: (p: Pix): void => {
    p.oval(7, 7, 6, 6, '#33343d');
    p.oval(7, 7, 4, 4, '#f3ead2');
    p.rect(2, 7, 12, 2, '#33343d');
    p.rect(7, 8, 2, 5, '#33343d');
    p.oval(7, 7, 2, 2, '#c03a34');
  },
  pricetag: (p: Pix): void => {
    p.box(2, 2, 12, 13, '#9aa2a8', '#d9dee0', '#5b6368');
    p.rect(3, 4, 10, 10, '#f4f3e8');
    for (let i = 0; i < 3; i++) p.rect(3, 5 + i * 3, 10, 1, '#b9d6b2');
    p.rect(4, 7, 5, 1, '#33424d');
    p.rect(4, 10, 6, 1, '#33424d');
    p.line(4, 13, 11, 12, '#2f55b0');
    p.rect(5, 1, 6, 2, '#5b6368');
  },
  hooter: (p: Pix): void => {
    p.oval(3, 9, 2, 3, '#33343d');
    p.rect(5, 8, 4, 3, '#e8c25a');
    for (let i = 0; i < 5; i++) p.rect(9 + i, 7 - i, 1, 5 + i * 2, '#e8c25a');
    p.rect(13, 3, 1, 13, '#fff1c0');
  },
  plug: (p: Pix): void => {
    p.rect(5, 1, 2, 4, '#c9cfd4');
    p.rect(9, 1, 2, 4, '#c9cfd4');
    p.box(3, 5, 10, 6, '#f4f8f6', '#ffffff', '#8d9a95');
    p.rect(7, 11, 2, 2, '#33343d');
    p.line(8, 12, 12, 15, '#33343d');
    p.rect(6, 7, 4, 2, '#5fbf8a');
  },
  spanner: (p: Pix): void => {
    for (let i = 0; i < 8; i++) p.rect(4 + i, 11 - i, 3, 2, '#a3a9ae');
    p.oval(12, 3, 3, 3, '#c9cfd4');
    p.rect(12, 0, 2, 3, '#4a2f27');
    p.oval(3, 12, 2, 2, '#c9cfd4');
  },
  magnet: (p: Pix): void => {
    p.oval(8, 7, 6, 6, '#c03a34');
    p.oval(8, 7, 3, 3, '#f3ead2');
    p.rect(5, 8, 7, 8, '#f3ead2');
    p.rect(2, 8, 3, 6, '#c03a34');
    p.rect(12, 8, 3, 6, '#c03a34');
    p.rect(2, 12, 3, 3, '#d9dee0');
    p.rect(12, 12, 3, 3, '#d9dee0');
  },
  garage: (p: Pix): void => {
    p.rect(1, 8, 14, 5, '#c03a34');
    p.rect(3, 4, 9, 5, '#c03a34');
    p.rect(4, 5, 3, 3, '#a9d6e0');
    p.rect(8, 5, 3, 3, '#a9d6e0');
    p.rect(1, 8, 14, 1, '#e8746c');
    p.rect(13, 9, 2, 2, '#fff3b0');
    for (const x of [4, 11]) {
      p.oval(x, 13, 2, 2, '#2a2c33');
      p.dot(x, 13, '#c9cfd4');
    }
  },
} satisfies Record<string, (p: Pix) => void>;
