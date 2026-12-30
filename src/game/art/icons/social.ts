import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

const PAPER = '#fff6e1';
const INK = '#30283a';
const RED = '#c8452e';

function heartShape(p: Pix, color: string, light: string): void {
  for (const x of [3, 9]) p.rect(x, 3, 4, 1, color);
  p.rect(2, 4, 12, 4, color);
  for (let i = 0; i < 6; i++) p.rect(2 + i, 8 + i, 12 - 2 * i, 1, color);
  p.rect(4, 4, 2, 2, light);
}

const canister: Draw = p => {
  p.rect(4, 5, 9, 9, '#e0a23a');
  p.rect(4, 5, 9, 2, '#ffd98a');
};

const errands = {
  'soc-cups': p => {
    for (const [x, y] of [[2, 5], [8, 3], [6, 8]]) {
      p.rect(x, y, 6, 1, '#ffffff');
      p.rect(x, y + 1, 6, 3, '#f3ece0');
      p.rect(x + 1, y + 4, 4, 2, '#d9cbb2');
      p.line(x + 1, y + 2, x + 4, y + 3, '#5b8bad');
    }
  },
  'soc-paint': p => {
    p.box(3, 6, 9, 8, '#aebccb', '#eef4f8', '#6d7b8c');
    p.oval(7, 5, 4, 1, RED);
    p.rect(5, 6, 2, 5, RED);
    p.line(3, 5, 7, 1, '#6d7b8c');
    p.line(7, 1, 11, 5, '#6d7b8c');
    p.line(12, 3, 14, 12, '#9a6236');
  },
  'soc-bulb': p => {
    p.oval(8, 6, 4, 4, '#ffe08a');
    p.oval(7, 5, 1, 1, '#ffffff');
    p.line(7, 8, 8, 5, '#e8791b');
    p.rect(6, 11, 4, 3, '#8d8a88');
    p.rect(6, 12, 4, 1, '#5d5a58');
  },
  'soc-mango': p => {
    p.oval(7, 9, 5, 4, '#7fae4a');
    p.oval(6, 7, 3, 2, '#b4d06a');
    p.rect(10, 4, 1, 2, '#6a4a2a');
    p.rect(11, 3, 3, 2, '#3f7a3a');
  },
  'soc-onion': p => {
    p.oval(8, 9, 5, 4, '#b4486a');
    p.oval(6, 8, 2, 2, '#dc86a0');
    p.line(8, 5, 8, 13, '#8e3350');
    p.line(8, 5, 6, 1, '#7fae4a');
    p.line(8, 5, 10, 2, '#7fae4a');
  },
  'soc-letter': p => {
    p.box(1, 4, 14, 9, PAPER, '#ffffff', '#c9b48c');
    p.line(1, 4, 7, 9, '#c9a77e');
    p.line(14, 4, 8, 9, '#c9a77e');
    p.rect(11, 5, 3, 3, RED);
  },
  'soc-phone': p => {
    p.box(4, 1, 8, 14, '#4a5470', '#7d8aad', '#2c3354');
    p.rect(5, 3, 6, 4, '#bcd9a0');
    for (const y of [8, 10, 12]) for (const x of [5, 7, 9]) p.rect(x, y, 1, 1, PAPER);
  },
  'soc-watch': p => {
    p.rect(6, 0, 4, 15, '#7a4a2a');
    p.oval(8, 7, 5, 5, '#d8b04a');
    p.oval(8, 7, 3, 3, PAPER);
    p.line(8, 7, 8, 5, INK);
    p.line(8, 7, 10, 7, INK);
  },
  'soc-battery': p => {
    p.box(2, 5, 11, 7, '#3b4252', '#6d7484', '#20242e');
    p.rect(13, 7, 2, 3, '#aebccb');
    p.rect(3, 6, 3, 5, '#6db878');
    p.line(9, 6, 7, 9, '#ffe08a');
    p.line(7, 9, 10, 8, '#ffe08a');
  },
  'soc-samosa': p => {
    for (let i = 0; i < 9; i++) p.rect(8 - Math.ceil(i * 0.7), 3 + i, 1 + 2 * Math.ceil(i * 0.7), 1, i > 6 ? '#a8641f' : '#d9953f');
    p.line(8, 4, 5, 10, '#f3bd6c');
    p.rect(2, 12, 12, 2, PAPER);
  },
  'soc-glass': p => {
    p.box(3, 2, 10, 12, '#bfe0ea', '#ffffff', '#6fa3b4');
    p.line(5, 8, 9, 4, '#ffffff');
    p.line(6, 10, 11, 5, '#ffffff');
  },
  'soc-tea': p => {
    for (const x of [2, 9]) {
      p.rect(x, 6, 5, 1, '#eef4f8');
      p.rect(x, 7, 5, 5, '#c4824a');
      p.rect(x + 1, 12, 3, 1, '#8d5a30');
      p.rect(x, 7, 1, 4, '#eab87c');
      p.dot(x + 2, 4, '#ffffff', 0.8);
      p.dot(x + 3, 2, '#ffffff', 0.7);
    }
  },
  'soc-parcel': p => {
    p.box(2, 4, 12, 10, '#c99a5e', '#e8c08a', '#8d6234');
    p.rect(7, 4, 2, 10, '#f07c1e');
    p.rect(2, 8, 12, 1, '#f07c1e');
  },
  'soc-film': p => {
    p.box(2, 3, 7, 11, '#e8b13a', '#ffdc7d', '#a8721c');
    p.rect(3, 1, 5, 2, INK);
    p.rect(9, 5, 6, 8, INK);
    for (const y of [6, 11]) for (const x of [10, 12, 14]) p.rect(x, y, 1, 1, PAPER);
    p.rect(3, 7, 5, 3, '#4f9a7c');
  },
  'soc-soil': p => {
    p.box(3, 3, 10, 11, '#7a5a3a', '#a98458', '#4d3722');
    p.rect(4, 2, 8, 1, '#c9b48c');
    p.rect(5, 7, 6, 4, PAPER);
    p.line(8, 10, 8, 8, '#3f7a3a');
    p.rect(6, 7, 2, 1, '#6db878');
    p.rect(9, 7, 2, 1, '#6db878');
  },
  'soc-folder': p => {
    p.rect(2, 3, 5, 2, '#a5382f');
    p.box(2, 5, 12, 9, RED, '#e8775f', '#8d2c20');
    p.rect(4, 3, 8, 3, PAPER);
    p.rect(2, 6, 12, 8, RED);
    p.rect(9, 6, 1, 8, '#ffd98a');
  },
} satisfies Record<string, Draw>;

const presents = {
  'gift-jasmine': p => {
    p.line(3, 4, 6, 10, '#7fae4a');
    p.line(6, 10, 12, 11, '#7fae4a');
    for (const [x, y] of [[3, 3], [3, 6], [5, 9], [8, 11], [11, 11], [13, 9]]) p.oval(x, y, 1, 1, '#ffffff');
  },
  'gift-sweets': p => {
    p.box(1, 6, 14, 8, '#d2456a', '#f59ab0', '#8d2444');
    for (const [x, color] of [[2, '#fff1cf'], [6, '#f3b63a'], [10, '#fff1cf']] as const) p.box(x, 4, 4, 4, color, '#ffffff', '#c9a77e');
    p.rect(1, 9, 14, 1, '#ffd98a');
  },
  'gift-tea': p => {
    p.box(3, 4, 10, 10, '#2f6d5a', '#5aa08a', '#1c4438');
    p.rect(4, 2, 8, 2, '#d8b04a');
    p.rect(5, 7, 6, 4, PAPER);
    p.line(6, 10, 10, 8, '#3f7a3a');
  },
  'gift-plant': p => {
    p.rect(4, 10, 8, 1, '#e08a5a');
    p.rect(5, 11, 6, 4, '#b5613a');
    for (const [x, y] of [[8, 3], [5, 5], [11, 5], [7, 7], [10, 8]]) p.oval(x, y, 2, 1, '#4f9a4a');
    p.dot(8, 3, '#a6d67a');
    p.dot(5, 5, '#a6d67a');
  },
  'gift-notebook': p => {
    p.box(3, 1, 10, 14, '#33527a', '#6b8fc0', '#1f3350');
    p.rect(3, 1, 2, 14, INK);
    p.rect(7, 4, 5, 3, PAPER);
    p.rect(13, 3, 1, 11, PAPER);
  },
  'gift-ball': p => {
    p.oval(8, 8, 5, 5, '#b8322a');
    p.oval(6, 6, 2, 2, '#e0695a');
    p.line(5, 12, 11, 4, PAPER);
    p.line(6, 13, 12, 5, '#7d1f1a');
  },
  'gift-kite': p => {
    for (let i = 0; i < 6; i++) {
      p.rect(8 - i, 1 + i, 1 + 2 * i, 1, i % 2 ? '#e0604f' : '#f0c04a');
      p.rect(3 + i, 7 + i, 11 - 2 * i, 1, i % 2 ? '#f0c04a' : '#e0604f');
    }
    p.line(8, 1, 8, 12, '#7a4a2a');
    p.line(8, 12, 12, 15, PAPER);
  },
  'gift-book': p => {
    p.box(2, 3, 12, 11, '#8a4a5e', '#c07f92', '#5a2a3a');
    p.rect(3, 12, 11, 2, PAPER);
    p.rect(5, 5, 6, 1, '#ffd98a');
    p.rect(5, 7, 4, 1, '#ffd98a');
    p.rect(11, 3, 1, 9, '#e0604f');
  },
  'gift-film': p => {
    canister(p);
    p.rect(5, 3, 7, 2, INK);
    p.rect(5, 8, 7, 4, '#4f9a7c');
    p.text(5, 8, '36', PAPER);
  },
  'gift-scarf': p => {
    p.rect(3, 3, 10, 4, '#c8506a');
    p.rect(8, 6, 4, 8, '#c8506a');
    for (const y of [8, 11]) p.rect(8, y, 4, 1, PAPER);
    p.rect(3, 4, 10, 1, '#e98aa6');
    for (const x of [8, 10]) p.rect(x, 14, 1, 1, '#e98aa6');
  },
  'gift-radio': p => {
    p.line(4, 4, 11, 0, '#aebccb');
    p.box(1, 5, 14, 9, '#a5703c', '#d9a368', '#6a4420');
    p.oval(5, 9, 2, 2, INK);
    p.rect(9, 7, 5, 2, PAPER);
    p.dot(11, 7, RED);
    p.oval(12, 11, 1, 1, '#ffd98a');
  },
} satisfies Record<string, Draw>;

export const socialIcons = {
  ...errands, ...presents,
  contacts: p => {
    p.box(2, 1, 12, 14, '#4f9a7c', '#84c9ab', '#2f6350');
    p.rect(2, 1, 2, 14, '#2f6350');
    p.oval(9, 6, 2, 2, '#f3c79c');
    p.rect(6, 9, 7, 3, PAPER);
    for (const [y, color] of [[3, RED], [7, '#f0c04a'], [11, '#67b8ee']] as const) p.rect(14, y, 1, 3, color);
  },
  heart: p => heartShape(p, '#d9485a', '#ffb3bd'),
  'heart-empty': p => heartShape(p, '#d8c4a4', '#eadbc0'),
  gift: p => {
    p.box(2, 7, 12, 7, '#67b8ee', '#a6dcff', '#33709a');
    p.box(1, 5, 14, 3, '#67b8ee', '#a6dcff', '#33709a');
    p.rect(7, 5, 2, 9, '#ffe08a');
    p.line(8, 4, 4, 1, '#ffe08a');
    p.line(8, 4, 12, 1, '#ffe08a');
  },
  biscuit: p => {
    p.oval(8, 8, 6, 5, '#d9a055');
    p.oval(7, 7, 4, 3, '#efc07a');
    for (const [x, y] of [[5, 7], [8, 6], [11, 7], [6, 10], [10, 10]]) p.dot(x, y, '#96602f');
  },
  paw: p => {
    p.oval(8, 10, 3, 3, '#96602f');
    for (const [x, y] of [[3, 7], [6, 4], [10, 4], [13, 7]]) p.oval(x, y, 1, 1, '#96602f');
  },
  birthday: p => {
    p.box(2, 8, 12, 6, '#f3b6c4', '#ffffff', '#b8657b');
    for (const x of [4, 7, 10]) {
      p.rect(x, 5, 1, 3, '#67b8ee');
      p.rect(x, 3, 1, 2, '#f0a13c');
    }
    p.rect(2, 11, 12, 1, RED);
  },
} satisfies Record<string, Draw>;
