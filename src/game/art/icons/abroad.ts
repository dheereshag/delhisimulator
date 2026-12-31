import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

function bowl(p: Pix, body: string, light: string): void {
  p.oval(8, 7, 7, 3, light);
  for (let y = 8; y < 15; y++) p.rect(2 + (y - 8) * 0.7, y, 12 - Math.floor((y - 8) * 0.7) * 2, 1, y > 12 ? '#3a2a2a' : body);
}
function plate(p: Pix): void {
  p.oval(8, 12, 7, 2, '#8d9aa2');
  p.oval(8, 11, 7, 2, '#eef4f4');
}
const box = (inside: Draw): Draw => (p) => {
  p.box(1, 3, 14, 11, '#23262e', '#4a505c', '#14161b');
  inside(p);
};

const ramen: Draw = (p) => {
  bowl(p, '#c8342c', '#f4e6c0');
  p.oval(8, 7, 6, 2, '#d8924a');
  for (let x = 3; x < 12; x += 2) p.line(x, 7, x + 2, 6, '#ffe8a0');
  p.oval(11, 6, 2, 1, '#fff6e0');
  p.dot(11, 6, '#ffb030');
  p.rect(4, 5, 2, 2, '#4a9a50');
  p.line(9, 5, 14, 0, '#8a5a34');
  p.line(10, 6, 15, 1, '#8a5a34');
};

const dumplings: Draw = (p) => {
  plate(p);
  for (const [x, y] of [[4, 9], [8, 9], [12, 9], [6, 6], [10, 6]]) {
    p.oval(x, y, 2, 2, '#f4e0b4');
    p.rect(x - 2, y + 1, 5, 1, '#c8863a');
    p.dot(x, y - 2, '#fff8e4');
  }
};

const riceball: Draw = (p) => {
  for (let y = 0; y < 12; y++) p.rect(8 - Math.min(6, 1 + y * 0.6), 2 + y, Math.min(12, 2 + Math.floor(y * 1.2)), 1, '#f8f8f4');
  p.rect(5, 9, 6, 5, '#23382c');
  p.rect(5, 9, 6, 1, '#4a6a54');
  p.dot(7, 6, '#d8dcd8');
};

const curry: Draw = (p) => {
  bowl(p, '#a8703a', '#e8b878');
  p.oval(8, 7, 5, 2, '#e8782a');
  p.rect(4, 6, 3, 1, '#ffb45c');
  p.line(8, 7, 11, 6, '#fff6e0');
  p.rect(6, 7, 2, 1, '#4a9a50');
};

const wrapped = (paper: string, light: string, ribbon: string): Draw => (p) => {
  p.box(2, 5, 12, 10, paper, light, '#3a2a2a');
  p.rect(7, 5, 2, 10, ribbon);
  p.rect(2, 9, 12, 2, ribbon);
  p.oval(5, 3, 2, 1, ribbon);
  p.oval(10, 3, 2, 1, ribbon);
};

export const abroadIcons = {
  'ab-ramen': ramen,
  'ab-dumplings': dumplings,
  'ab-riceball': riceball,
  'ab-bento': box((p) => {
    p.rect(3, 5, 6, 7, '#f8f8f4');
    p.dot(6, 8, '#c8342c');
    p.rect(10, 5, 4, 3, '#c8863a');
    p.rect(10, 5, 4, 1, '#e8b45c');
    p.rect(10, 9, 2, 3, '#4a9a50');
    p.rect(12, 9, 2, 3, '#f0c04a');
  }),
  'ab-tin': (p: Pix) => {
    p.box(4, 2, 8, 13, '#c8543a', '#f08a6a', '#7a2a1c');
    p.rect(4, 2, 8, 2, '#c8d0d4');
    p.rect(5, 7, 6, 4, '#fff0d0');
    p.rect(7, 8, 2, 2, '#5a3422');
  },
  'ab-curry': curry,
  'ab-mochi': (p: Pix) => {
    plate(p);
    p.oval(5, 9, 3, 3, '#f4a8bc');
    p.oval(11, 9, 3, 3, '#a8cc88');
    p.oval(8, 6, 3, 3, '#fbf6f0');
    for (const x of [4, 10, 7]) p.dot(x, x === 7 ? 4 : 7, '#ffffff');
  },
  'ab-leaf': (p: Pix) => {
    for (const [x, y] of [[8, 2], [3, 5], [13, 5], [4, 10], [12, 10]]) p.line(8, 9, x, y, '#e8a13f');
    for (const [x, y] of [[8, 4], [5, 6], [11, 6], [6, 9], [10, 9]]) p.oval(x, y, 2, 2, '#d8782a');
    p.oval(8, 7, 2, 2, '#f0b04a');
    p.line(8, 9, 8, 15, '#8a5a2a');
  },
  'ab-cheesepot': (p: Pix) => {
    p.box(2, 6, 11, 7, '#c8342c', '#f0685a', '#7a1a16');
    p.rect(2, 5, 11, 2, '#f8d860');
    p.rect(5, 7, 2, 2, '#f8d860');
    p.rect(13, 8, 3, 2, '#5a3422');
    p.line(8, 5, 12, 0, '#8d959c');
    p.rect(7, 3, 3, 3, '#d8a35a');
    p.rect(5, 14, 5, 1, '#ff9a3a');
  },
  'ab-rosti': (p: Pix) => {
    plate(p);
    p.oval(8, 9, 6, 2, '#c8863a');
    p.oval(8, 8, 6, 2, '#e8b45c');
    p.oval(8, 6, 4, 2, '#ffffff');
    p.oval(8, 6, 1, 1, '#ffb030');
  },
  'ab-cocoa': (p: Pix) => {
    p.box(2, 5, 10, 9, '#f4f1ea', '#ffffff', '#b8b0a0');
    p.rect(12, 7, 3, 1, '#f4f1ea');
    p.rect(14, 7, 1, 4, '#f4f1ea');
    p.rect(12, 11, 3, 1, '#f4f1ea');
    p.rect(3, 5, 8, 2, '#6a3a22');
    p.oval(7, 4, 3, 1, '#ffffff');
    p.rect(5, 9, 4, 3, '#c8342c');
  },
  'ab-chocolate': (p: Pix) => {
    p.box(3, 1, 10, 14, '#6a3a22', '#94583a', '#3a1c10');
    for (const x of [5, 9]) for (const y of [3, 6]) p.box(x - 1, y - 1, 4, 3, '#7a462a', '#a86a44', '#4a2616');
    p.rect(3, 8, 10, 7, '#3f7a9a');
    p.rect(3, 8, 10, 1, '#dfe8ea');
    p.rect(5, 10, 6, 2, '#ffe08a');
  },
  'ab-satay': (p: Pix) => {
    for (const x of [3, 8, 13]) {
      p.line(x, 1, x, 15, '#d8b478');
      for (const y of [3, 6, 9]) {
        p.rect(x - 1, y, 3, 2, '#a8582a');
        p.dot(x - 1, y, '#e8984a');
      }
    }
  },
  'ab-leafmeal': (p: Pix) => {
    for (let y = 0; y < 11; y++) p.rect(1, 3 + y, 14, 1, y % 3 ? '#4a9a50' : '#6ab868');
    p.oval(8, 9, 3, 2, '#ffffff');
    p.oval(3, 6, 1, 1, '#e8782a');
    p.oval(7, 5, 1, 1, '#f0c04a');
    p.oval(12, 6, 1, 1, '#c8342c');
    p.oval(12, 11, 1, 1, '#8a5a34');
  },
  'ab-dates': (p: Pix) => {
    plate(p);
    for (const [x, y] of [[5, 9], [10, 9], [8, 6]]) {
      p.oval(x, y, 3, 2, '#6a3420');
      p.rect(x - 2, y - 1, 2, 1, '#a86444');
      p.rect(x, y - 1, 2, 2, '#f0dcb0');
    }
  },
  'ab-pie': (p: Pix) => {
    p.box(2, 8, 12, 6, '#8d959c', '#c8d0d4', '#5a6068');
    p.oval(8, 7, 7, 3, '#c8863a');
    p.oval(8, 6, 6, 2, '#e8b45c');
    p.rect(7, 5, 2, 1, '#8a5424');
    p.line(5, 3, 6, 1, '#e4ecee');
    p.line(10, 3, 11, 1, '#e4ecee');
  },
  /** The guide on his phone. */
  'ab-guide': (p: Pix) => {
    p.box(2, 1, 12, 14, '#2f6a7a', '#5a9aa8', '#1a424e');
    p.rect(3, 1, 1, 14, '#1a424e');
    p.oval(9, 7, 4, 4, '#a8d8e8');
    for (const [x, y, w, h] of [[7, 4, 3, 2], [6, 6, 2, 3], [10, 7, 3, 2], [9, 10, 2, 1]]) p.rect(x, y, w, h, '#4a9a50');
    p.rect(6, 13, 6, 1, '#ffe08a');
  },
  'ab-present': wrapped('#c83a5a', '#f07a90', '#ffe08a'),
  'ab-train': (p: Pix) => {
    p.box(3, 1, 10, 12, '#e8ecee', '#ffffff', '#8d959c');
    p.rect(4, 3, 8, 4, '#2a4050');
    p.rect(3, 9, 10, 1, '#2f6ab0');
    for (const x of [4, 11]) p.dot(x, 11, '#ffd24a');
    p.line(5, 13, 3, 15, '#5a6068');
    p.line(10, 13, 12, 15, '#5a6068');
  },
} satisfies Record<string, Draw>;
