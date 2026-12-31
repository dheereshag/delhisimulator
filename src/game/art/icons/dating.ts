import type { Pix } from '../pix.ts';

const cup = (p: Pix, x: number, y: number, color: string, light: string): void => {
  p.rect(x, y, 6, 6, color);
  p.rect(x, y, 6, 1, light);
  p.rect(x + 1, y + 1, 4, 1, '#8a4a24');
  p.rect(x + 1, y + 6, 4, 1, color);
};

export const datingIcons = {
  'dt-cups': (p: Pix) => {
    cup(p, 2, 7, '#e8604f', '#ffb09a');
    cup(p, 9, 7, '#2f9a8a', '#8fe0cf');
    for (const [x, y] of [[4, 4], [5, 3], [4, 2], [11, 4], [12, 3], [11, 2]]) p.dot(x, y, '#cfc6bc');
  },
  'dt-kite': (p: Pix) => {
    for (let i = 0; i < 6; i++) p.rect(8 - i, 1 + i, i * 2 + 1, 1, i % 2 ? '#e8604f' : '#ef7f66');
    for (let i = 0; i < 5; i++) p.rect(4 + i, 7 + i, 9 - i * 2, 1, '#f0b030');
    p.line(8, 12, 5, 15, '#f5ecd8');
    p.line(8, 1, 8, 11, '#7a3a26');
  },
  'dt-stones': (p: Pix) => {
    p.rect(1, 10, 14, 5, '#3f7f98');
    p.rect(1, 10, 14, 1, '#8fd0e0');
    p.oval(4, 12, 2, 0, '#cfeef6');
    p.oval(11, 13, 2, 0, '#cfeef6');
    p.oval(12, 5, 2, 1, '#9a948c');
    for (const [x, y] of [[3, 9], [5, 7], [8, 9], [10, 7]]) p.dot(x, y, '#f5ecd8');
  },
  'dt-statue': (p: Pix) => {
    p.oval(8, 3, 2, 2, '#cfc4ae');
    p.rect(6, 6, 4, 6, '#cfc4ae');
    p.line(5, 7, 2, 4, '#cfc4ae');
    p.line(10, 7, 13, 10, '#b0a48c');
    p.box(4, 12, 8, 3, '#8d8374', '#b9ad98', '#5f574c');
  },
  'dt-film': (p: Pix) => {
    p.rect(2, 2, 12, 9, '#f4efe2');
    p.rect(2, 2, 12, 1, '#ffffff');
    p.oval(8, 8, 3, 3, '#4a5a80');
    p.rect(5, 9, 7, 2, '#4a5a80');
    p.line(3, 11, 2, 15, '#7a5236');
    p.line(12, 11, 13, 15, '#7a5236');
  },
  'dt-umbrella': (p: Pix) => {
    p.oval(8, 7, 6, 5, '#d2453a');
    p.clear(1, 8, 14, 6);
    p.rect(5, 3, 2, 5, '#ef7a68');
    p.rect(8, 8, 1, 6, '#5a3a28');
    p.rect(6, 14, 3, 1, '#5a3a28');
    p.rect(6, 13, 1, 1, '#5a3a28');
  },
  'dt-stars': (p: Pix) => {
    p.rect(1, 1, 14, 14, '#1d2548');
    const stars = [[4, 4], [8, 6], [11, 4], [12, 9], [7, 11]] as const;
    stars.forEach(([x, y], i) => { if (i) p.line(stars[i - 1][0], stars[i - 1][1], x, y, '#5a6aa8'); });
    for (const [x, y] of stars) p.rect(x, y, 1, 1, '#fff3c0');
  },
  'dt-mend': (p: Pix) => {
    for (const x of [5, 10]) p.oval(x, 6, 3, 3, '#d8546a');
    for (let i = 0; i < 6; i++) p.rect(3 + i, 8 + i, 11 - i * 2, 1, '#d8546a');
    for (let y = 4; y < 12; y += 2) p.line(7, y, 9, y + 1, '#fff1cf');
  },
  'dt-ring': (p: Pix) => {
    p.oval(8, 10, 5, 4, '#e0b040');
    p.clear(5, 8, 7, 5);
    p.rect(4, 13, 9, 1, '#a87820');
    p.rect(6, 2, 5, 3, '#a8e4ef');
    p.rect(7, 5, 3, 1, '#6fc0d0');
    p.dot(7, 2, '#ffffff');
  },
} as const;
