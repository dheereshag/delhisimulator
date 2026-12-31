import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

const INK = '#2b2b38';
const SHEET = '#fff6e1';
const LINE = '#b9a98a';
const NAVY = '#23306a';
const GOLD = '#e8c060';
const RED = '#c43c33';

const page = (p: Pix, x: number, y: number, w: number, h: number, lines = 3): void => {
  p.rect(x, y, w, h, SHEET);
  p.rect(x, y, w, 1, '#ffffff');
  p.rect(x, y + h - 1, w, 1, '#d8c69c');
  for (let i = 0; i < lines; i++) p.rect(x + 2, y + 3 + i * 3, w - 4 - (i % 2) * 2, 1, LINE);
};

export const papersIcons = {
  /** The app: a navy booklet with something gold on it. */
  'papers-passport': p => {
    p.rect(3, 1, 11, 14, '#151d44');
    p.rect(2, 1, 11, 14, NAVY);
    p.rect(2, 1, 1, 14, '#4a5aa0');
    p.rect(3, 1, 10, 1, '#4a5aa0');
    p.oval(7, 6, 3, 3, GOLD);
    p.oval(7, 6, 1, 1, NAVY);
    p.rect(4, 11, 7, 1, GOLD);
    p.rect(5, 13, 5, 1, GOLD);
  },
  'papers-folder': p => {
    p.rect(1, 3, 6, 3, '#b58f52');
    p.rect(1, 5, 14, 9, '#c9a76a');
    page(p, 4, 2, 9, 7, 2);
    p.rect(1, 7, 14, 7, '#d8bd88');
    p.rect(1, 7, 14, 1, '#ecdcb4');
    p.rect(7, 7, 2, 7, RED);
  },
  'papers-token': p => {
    p.rect(3, 1, 10, 14, SHEET);
    for (let x = 3; x < 13; x += 2) p.rect(x, 14, 1, 1, '#d8c69c');
    p.rect(5, 3, 6, 1, LINE);
    p.text(5, 6, '47', INK);
    p.rect(5, 12, 6, 1, RED);
  },
  'papers-stamp': p => {
    p.oval(8, 3, 2, 2, '#b07a50');
    p.rect(7, 4, 2, 4, '#8a5a3a');
    p.rect(4, 8, 8, 3, '#5f3a24');
    p.rect(4, 8, 8, 1, '#b07a50');
    p.rect(3, 13, 10, 1, RED);
    p.rect(5, 14, 6, 1, RED, 0.5);
  },
  'papers-pencil': p => {
    for (let i = 0; i < 8; i++) {
      p.rect(4 + i, 10 - i, 2, 2, '#e8b23a');
      p.dot(4 + i, 11 - i, '#b5842a');
    }
    p.rect(12, 2, 2, 2, '#e08a90');
    p.rect(2, 12, 2, 2, '#ecd3a8');
    p.dot(2, 13, INK);
    p.rect(6, 14, 7, 1, '#8a8a92');
  },
  'papers-camera': p => {
    p.rect(1, 4, 14, 9, INK);
    p.rect(2, 5, 12, 7, '#5a6470');
    p.rect(5, 2, 5, 3, INK);
    p.oval(8, 8, 3, 3, '#1d2530');
    p.oval(8, 8, 2, 2, '#6f9ab8');
    p.dot(7, 7, '#ffffff');
    p.rect(12, 6, 1, 1, '#ffd24a');
  },
  'papers-letter': p => {
    page(p, 2, 1, 11, 14, 4);
    p.rect(8, 11, 4, 1, '#3a5fb0');
  },
  'papers-complaint': p => {
    page(p, 2, 1, 11, 14, 3);
    p.rect(11, 5, 3, 7, RED);
    p.rect(11, 13, 3, 2, RED);
  },
  'papers-visa': p => {
    page(p, 1, 2, 14, 12, 1);
    p.oval(6, 9, 3, 3, '#4f8f6a');
    p.oval(6, 9, 2, 2, SHEET);
    p.rect(10, 8, 3, 4, '#5f8fc0');
  },
  'papers-chair': p => {
    p.rect(4, 1, 8, 7, '#e07a4a');
    p.rect(4, 1, 8, 1, '#f4a87c');
    p.rect(3, 8, 10, 2, '#c4622f');
    p.rect(3, 10, 1, 5, '#7f8a94');
    p.rect(12, 10, 1, 5, '#7f8a94');
  },
  /** Looking at somebody until he works. */
  'papers-eye': p => {
    p.oval(8, 8, 7, 4, INK);
    p.oval(8, 8, 6, 3, '#ffffff');
    p.oval(8, 8, 2, 3, '#6b4a2a');
    p.dot(8, 8, INK);
    p.dot(7, 7, '#ffffff');
    p.rect(2, 2, 12, 1, '#4a3a30');
  },
  'papers-key': p => {
    p.oval(4, 5, 3, 3, GOLD);
    p.oval(4, 5, 1, 1, '#6b4a1a');
    for (let i = 0; i < 7; i++) p.rect(6 + i, 6 + i, 2, 2, GOLD);
    p.rect(12, 10, 2, 1, '#b5842a');
    p.rect(10, 12, 1, 2, '#b5842a');
  },
} satisfies Record<string, Draw>;
