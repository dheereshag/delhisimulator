import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

/** Everything a festival needs, 16 pixels square. */
export const festivalsIcons = {
  'fest-calendar': p => {
    p.box(2, 3, 12, 11, '#fff8e7', '#ffffff', '#c8b89a');
    p.rect(2, 3, 12, 3, '#d2453a');
    for (const x of [4, 10]) p.rect(x, 1, 2, 3, '#4a4340');
    for (let i = 0; i < 9; i++) p.rect(4 + i % 3 * 3, 8 + Math.floor(i / 3) * 2, 2, 1, i === 4 ? '#f0a13c' : '#a89880');
  },
  'fest-photo': p => {
    p.box(1, 2, 14, 12, '#fff8e7', '#ffffff', '#c8b89a');
    p.rect(3, 4, 10, 7, '#2a2a52');
    for (const [x, y, color] of [[5, 5, '#f7cf2e'], [10, 5, '#ff7a6a'], [8, 6, '#8fc8ff']] as const) p.rect(x, y, 1, 1, color);
    for (const [x, color] of [[4, '#e8782a'], [7, '#3fae5a'], [10, '#c04fd0']] as const) p.rect(x, 8, 2, 3, color);
  },
  'fest-floor': p => {
    p.oval(7, 7, 6, 6, '#e8384f');
    p.oval(7, 7, 4, 4, '#f7cf2e');
    p.oval(7, 7, 2, 2, '#3a7fd0');
    p.dot(7, 7, '#fff8e7');
  },
  'fest-box': p => {
    p.box(2, 5, 12, 9, '#f4ead2', '#ffffff', '#c0a878');
    p.rect(2, 9, 12, 1, '#e8384f');
    p.rect(7, 5, 2, 9, '#e8384f');
    p.rect(5, 2, 2, 3, '#e8384f');
    p.rect(9, 2, 2, 3, '#e8384f');
  },
  'fest-rocket': p => {
    p.line(3, 14, 7, 9, '#c99a5e');
    p.line(7, 9, 11, 4, '#e8384f');
    p.line(8, 9, 12, 4, '#e8384f');
    p.line(8, 10, 12, 5, '#b8283c');
    p.rect(12, 2, 2, 2, '#3a8fe0');
    for (const [x, y] of [[2, 11], [5, 14], [2, 15]]) p.dot(x, y, '#ffc85a');
  },
  'fest-bread': p => {
    p.oval(7, 8, 6, 5, '#e8c088');
    p.oval(7, 7, 5, 4, '#f4dcb0');
    for (const [x, y] of [[5, 6], [9, 8], [6, 10], [10, 5]]) p.rect(x, y, 2, 1, '#a8703c');
  },
  'fest-fire': p => {
    p.oval(7, 10, 5, 4, '#e8582a');
    p.rect(6, 2, 3, 6, '#e8582a');
    p.oval(7, 11, 3, 3, '#ffb03a');
    p.rect(7, 6, 2, 4, '#ffb03a');
    p.oval(7, 12, 1, 1, '#fff0a0');
  },
  'fest-wood': p => {
    for (const [y, x] of [[10, 1], [6, 3], [2, 5]]) {
      p.rect(x, y, 10, 3, '#a5703c');
      p.rect(x, y, 10, 1, '#d9a368');
      p.rect(x + 8, y, 2, 3, '#f0d0a0');
    }
  },
  'fest-peanuts': p => {
    for (const [x, y] of [[3, 4], [8, 7], [3, 10]]) {
      p.oval(x + 1, y + 1, 1, 1, '#d9a368');
      p.oval(x + 4, y + 1, 1, 1, '#d9a368');
      p.rect(x + 2, y + 1, 1, 1, '#a5703c');
    }
  },
  'fest-drum': p => {
    p.oval(7, 8, 6, 4, '#a5382f');
    p.oval(2, 8, 1, 4, '#f4ead2');
    p.oval(12, 8, 1, 4, '#f4ead2');
    p.line(4, 5, 10, 11, '#ffe08a');
    p.line(4, 11, 10, 5, '#ffe08a');
  },
  'fest-colour': p => {
    for (const [x, y, r, color] of [[5, 6, 4, '#e8384f'], [10, 5, 3, '#f7d72e'], [9, 11, 3, '#3a8fe0'], [4, 12, 2, '#3fb85a']] as const) p.oval(x, y, r, r, color);
  },
  'fest-dumpling': p => {
    p.oval(7, 9, 6, 4, '#e0a860');
    p.rect(1, 9, 13, 5, '#e0a860');
    p.rect(2, 7, 11, 1, '#f4cf98');
    for (let x = 1; x < 14; x += 2) p.rect(x, 13, 1, 2, '#a5703c');
  },
  'fest-chalk': p => {
    p.line(1, 13, 14, 13, '#f4f1e6');
    p.box(5, 3, 6, 8, '#c8322f', '#ff7a5a', '#7e1b22');
    p.rect(6, 5, 4, 3, '#f4f1e6');
    p.rect(7, 11, 2, 2, '#f4f1e6');
  },
  'fest-cup': p => {
    p.box(5, 2, 6, 7, '#d99a2b', '#ffe08a', '#8f5a14');
    for (const x of [3, 11]) p.rect(x, 3, 2, 3, '#d99a2b');
    p.rect(7, 9, 2, 3, '#d99a2b');
    p.rect(4, 12, 8, 2, '#6a4420');
  },
  'fest-moon': p => {
    p.oval(7, 7, 5, 5, '#ffe9a8');
    p.clear(7, 1, 8, 9);
    p.oval(9, 6, 4, 4, '#2a2a52', 0);
    p.rect(10, 4, 1, 3, '#ffffff');
    p.rect(9, 5, 3, 1, '#ffffff');
  },
  'fest-noodles': p => {
    p.oval(7, 9, 6, 3, '#aebccb');
    p.rect(3, 11, 9, 3, '#aebccb');
    p.oval(7, 8, 5, 2, '#f6e6c4');
    for (const x of [4, 7, 10]) p.line(x, 9, x + 1, 7, '#d8b070');
  },
  'fest-envelope': p => {
    p.box(2, 4, 12, 9, '#2f8f5a', '#7fd0a0', '#1c5a38');
    p.line(2, 4, 7, 8, '#ffe08a');
    p.line(13, 4, 8, 8, '#ffe08a');
  },
  'fest-thread': p => {
    p.line(1, 9, 14, 6, '#e8384f');
    p.line(1, 10, 14, 7, '#b8283c');
    p.oval(7, 8, 3, 3, '#f7a21f');
    p.oval(7, 8, 1, 1, '#fff8e7');
  },
  'fest-suitcase': p => {
    p.box(2, 5, 12, 9, '#e8a12c', '#ffd98a', '#a86a14');
    p.rect(6, 2, 4, 1, '#4a4340');
    p.rect(6, 2, 1, 3, '#4a4340');
    p.rect(9, 2, 1, 3, '#4a4340');
    p.text(3, 8, 'ABC', '#4a2f27');
  },
  'fest-flag': p => {
    p.rect(2, 1, 1, 14, '#8a8278');
    for (const [i, color] of ['#f58a1f', '#fbfaf4', '#2f8f45'].entries()) p.rect(3, 2 + i * 3, 11, 3, color);
    p.rect(8, 6, 1, 1, '#1f3f8f');
  },
  'fest-steel': p => {
    p.oval(6, 11, 5, 3, '#aebccb');
    p.oval(6, 10, 4, 1, '#6d7b8c');
    p.line(9, 9, 14, 1, '#aebccb');
    p.dot(4, 12, '#ffffff');
  },
  'fest-broom': p => {
    p.line(3, 1, 8, 8, '#a5703c');
    p.line(4, 1, 9, 8, '#d9a368');
    for (let i = 0; i < 6; i++) p.line(8 + i % 3, 8, 5 + i * 2, 14, i % 2 ? '#e8c050' : '#c99a2e');
    p.rect(7, 7, 4, 2, '#c43c33');
  },
  'fest-dog': p => {
    p.oval(7, 9, 5, 4, '#c88a4c');
    p.oval(7, 11, 3, 2, '#f3dfba');
    p.rect(1, 5, 3, 5, '#96602f');
    p.rect(11, 5, 3, 5, '#96602f');
    for (const x of [5, 9]) p.rect(x, 8, 1, 2, '#1d1719');
    p.rect(7, 10, 1, 1, '#1d1719');
  },
} satisfies Record<string, Draw>;
