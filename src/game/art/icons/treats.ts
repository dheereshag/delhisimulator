import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

function dish(p: Pix): void {
  p.oval(8, 12, 7, 2, '#8d9aa2');
  p.oval(8, 11, 7, 2, '#dfe8ea');
}
function leaf(p: Pix): void {
  p.oval(8, 12, 7, 2, '#535c26');
  p.oval(8, 11, 7, 2, '#7d8a3f');
}
const momo = (face: string, light: string): Draw => (p) => {
  dish(p);
  for (const [x, y] of [[4, 9], [11, 9], [8, 6]]) {
    p.oval(x, y, 3, 2, face);
    p.oval(x, y - 1, 2, 1, light);
    p.dot(x, y - 3, light);
  }
};
const cup = (body: string, drink: string, top: string): Draw => (p) => {
  for (let y = 4; y < 15; y++) p.rect(4 + (y >> 3), y, 9 - (y >> 3) * 2, 1, body);
  p.oval(8, 4, 5, 1, drink);
  p.oval(8, 3, 3, 1, top);
};
const chilli = (count: number, color: string): Draw => (p) => {
  for (let i = 0; i < count; i++) {
    const x = count > 1 ? 2 + i * 6 : 5;
    p.line(x + 5, 4, x + 4, 9, color);
    p.line(x + 6, 4, x + 5, 9, color);
    p.line(x + 4, 9, x, 13, color);
    p.line(x + 5, 9, x + 1, 13, color);
    p.rect(x + 4, 1, 3, 3, '#4f8f3a');
  }
};
const ring = (p: Pix, x: number, y: number): void => {
  p.oval(x, y, 4, 3, '#c4551a');
  p.oval(x, y, 3, 2, '#ff9a2e');
  p.oval(x, y, 1, 1, '#c4551a');
};
function betel(p: Pix): void {
  for (let y = 0; y < 9; y++) p.rect(8 - y, 5 + y, y * 2, 1, y < 2 ? '#7fbf5a' : '#3f7f3a');
  p.line(8, 6, 8, 13, '#7fbf5a');
}

/** Food, clubs, ducks, and everything else a good day is made of. */
export const treatsIcons = {
  'tr-bread': (p) => { dish(p); p.oval(6, 7, 5, 4, '#c98a3a'); p.oval(6, 6, 4, 3, '#efc06a'); p.oval(12, 10, 3, 2, '#7a3a1a'); },
  'tr-flatbread': (p) => { dish(p); p.oval(8, 8, 6, 3, '#a86a2a'); p.oval(8, 7, 6, 3, '#dba850'); p.rect(4, 7, 2, 1, '#8a4a1c'); p.rect(7, 4, 4, 3, '#fbf3c8'); },
  'tr-lassi': cup('#b0623a', '#f6efd8', '#ffffff'),
  'tr-momos': momo('#cfc3a8', '#f7f0de'),
  'tr-crisp': momo('#a8622a', '#e0a04e'),
  'tr-soup': (p) => { p.oval(8, 11, 6, 3, '#aab6bd'); p.rect(2, 7, 13, 4, '#aab6bd'); p.oval(8, 7, 6, 2, '#c9843a'); p.line(4, 7, 8, 6, '#f6e0a0'); p.oval(11, 7, 2, 1, '#fbf6ea'); p.line(12, 1, 9, 6, '#7a4a2b'); },
  'tr-puffs': (p) => { leaf(p); for (const [x, y] of [[4, 9], [12, 9], [8, 7]]) { p.oval(x, y, 3, 3, '#c98a3a'); p.oval(x, y - 1, 2, 2, '#e8b45c'); p.dot(x, y - 3, '#4f6a2a'); } },
  'tr-crisps': (p) => { leaf(p); p.oval(8, 8, 5, 3, '#d9a04a'); p.oval(8, 7, 5, 2, '#fbf6ea'); p.line(5, 6, 8, 8, '#7a2f1a'); p.line(9, 6, 11, 8, '#4f8f3a'); },
  'tr-kulfi': (p) => { p.box(5, 1, 6, 10, '#ecd9a4', '#fff6d8', '#c9ae70'); p.rect(7, 11, 2, 4, '#c99a5a'); p.rect(6, 4, 2, 1, '#6f9a4a'); p.rect(8, 7, 2, 1, '#6f9a4a'); },
  'tr-falooda': cup('#e9b8c4', '#e0608a', '#fff0f4'),
  'tr-spirals': (p) => { leaf(p); ring(p, 5, 9); ring(p, 11, 9); ring(p, 8, 5); },
  'tr-carrot': (p) => { p.oval(8, 11, 6, 3, '#aab6bd'); p.oval(8, 8, 6, 3, '#d9582a'); for (const [x, y] of [[5, 7], [9, 6], [11, 8]]) p.rect(x, y, 2, 1, '#ffb070'); },
  'tr-milk': (p) => { p.oval(8, 11, 7, 3, '#c9842a'); for (const x of [5, 11]) { p.oval(x, 8, 3, 3, '#5a2412'); p.oval(x, 7, 2, 1, '#8a3f1e'); } },
  'tr-leaf': betel,
  'tr-fire': (p) => { betel(p); p.oval(8, 5, 3, 4, '#ff7a1a'); p.oval(8, 6, 2, 3, '#ffd23f'); p.rect(8, 1, 1, 2, '#ff7a1a'); },
  'tr-mild': chilli(1, '#6fa84a'),
  'tr-chilli': chilli(1, '#d8341f'),
  'tr-chilli2': chilli(2, '#d8341f'),
  'tr-card': (p) => {
    p.box(1, 3, 14, 10, '#f1dfb8', '#fff6e0', '#b99a62');
    for (const [i, x] of [3, 6, 9, 12].entries()) for (const y of [6, 9]) p.rect(x, y, 2, 2, i * 2 + (y > 6 ? 1 : 0) < 5 ? '#c43c33' : '#cbb58a');
  },
  'tr-club': (p) => { for (let i = 0; i < 9; i++) p.oval(4 + i, 12 - i, 1 + ((8 - i) >> 2), 1 + ((8 - i) >> 2), i < 5 ? '#a26a42' : '#7a4a2b'); p.rect(2, 11, 2, 1, '#c98d5c'); p.oval(13, 3, 1, 1, '#5a3520'); },
  'tr-grip': (p) => { p.oval(4, 8, 3, 4, '#c08a60'); p.oval(12, 8, 3, 4, '#7d4e33'); p.rect(4, 6, 6, 2, '#c08a60'); p.rect(6, 9, 6, 2, '#7d4e33'); p.oval(4, 3, 2, 2, '#c08a60'); p.oval(12, 3, 2, 2, '#7d4e33'); },
  'tr-duck': (p) => { p.oval(6, 10, 5, 3, '#e8e2d0'); p.rect(2, 8, 3, 2, '#c9bfa4'); p.oval(11, 5, 2, 2, '#2f7a5a'); p.rect(10, 7, 3, 2, '#fff6e2'); p.rect(13, 5, 2, 1, '#f0a02a'); p.dot(11, 4, '#ffffff'); },
  'tr-pencil': (p) => { for (let i = 0; i < 9; i++) p.rect(3 + i, 11 - i, 2, 2, i < 1 ? '#e8c9a0' : i > 6 ? '#e0808a' : '#f0b73a'); p.dot(2, 13, '#2a2326'); p.line(5, 14, 13, 14, '#8d959c'); },
  'tr-swing': (p) => { p.rect(1, 1, 14, 2, '#c43c33'); p.line(5, 3, 7, 11, '#8d959c'); p.line(11, 3, 13, 11, '#8d959c'); p.rect(6, 11, 9, 2, '#a26a42'); },
  'tr-ball': (p) => { p.oval(8, 8, 6, 6, '#f4f1e6'); p.oval(8, 8, 2, 2, '#2a2326'); for (const [x, y] of [[3, 5], [12, 5], [4, 12], [11, 13], [8, 2]]) p.rect(x, y, 2, 2, '#2a2326'); },
  'tr-book': (p) => { p.box(1, 3, 14, 10, '#f4ead0', '#fffaf0', '#c9b88c'); p.rect(7, 3, 2, 10, '#b89a62'); for (const y of [5, 7, 9]) { p.rect(3, y, 3, 1, '#8d857a'); p.rect(10, y, 3, 1, '#8d857a'); } },
  'tr-shade': (p) => { p.oval(8, 5, 7, 4, '#3f7f3a'); p.oval(6, 4, 4, 2, '#7fbf5a'); p.rect(7, 8, 2, 5, '#6b4a34'); p.rect(1, 13, 14, 2, '#5f8a3f'); },
  'tr-note': (p) => { p.rect(6, 2, 8, 2, '#f1ecdc'); p.rect(6, 2, 1, 10, '#f1ecdc'); p.rect(13, 2, 1, 8, '#f1ecdc'); p.oval(5, 12, 2, 2, '#f0c04a'); p.oval(12, 10, 2, 2, '#f0c04a'); },
  'tr-lotus': (p) => { for (const [x, y, c] of [[3, 9, '#e98aa8'], [13, 9, '#e98aa8'], [5, 7, '#f3a8c0'], [11, 7, '#f3a8c0'], [8, 6, '#ffd0de']] as const) p.oval(x, y, 2, 4, c); p.oval(8, 13, 6, 1, '#4f8f3a'); },
  'tr-seesaw': (p) => { p.line(1, 11, 14, 5, '#c43c33'); p.line(1, 12, 14, 6, '#8a2a2a'); for (let y = 0; y < 5; y++) p.rect(7 - (y >> 1), 9 + y, 2 + y, 1, '#3f8f9a'); },
  'tr-tag': (p) => { p.box(2, 4, 12, 8, '#f0b73a', '#ffe08a', '#b67a1f'); p.rect(4, 7, 2, 2, '#1d1719'); p.rect(7, 6, 5, 1, '#7a4a1a'); p.rect(7, 9, 4, 1, '#7a4a1a'); },
} satisfies Record<string, Draw>;
