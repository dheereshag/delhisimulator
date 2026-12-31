import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

const STEEL = '#aebccb';
const DARK = '#4c5560';
const PAPER = '#fff6e1';
const INK = '#30283a';
const ORANGE = '#e2701f';
const PINK = '#d93a7c';

/** A bar with a plate at each end, and one more plate for people who asked. */
const bar = (x: number, y: number): Draw => p => {
  p.rect(1, y + 3, 14, 2, STEEL);
  for (const side of [x, 13 - x]) {
    p.rect(side, y, 3, 8, DARK);
    p.rect(side, y, 1, 8, '#7d8a99');
  }
};

export const gymIcons = {
  gym: (p: Pix) => {
    bar(3, 4)(p);
    p.rect(1, 6, 2, 4, ORANGE);
    p.rect(13, 6, 2, 4, ORANGE);
  },
  'gym-bar': bar(2, 4),
  'gym-card': (p: Pix) => {
    p.box(1, 4, 14, 9, '#22303b', '#6f98ac', '#0f1a24');
    p.text(3, 6, '24', '#eaffff');
    p.rect(12, 6, 1, 1, '#6fe0a0');
  },
  'gym-book': (p: Pix) => {
    p.box(3, 1, 10, 14, PAPER, '#ffffff', '#d8c8a8');
    p.rect(3, 1, 2, 14, '#c43c33');
    for (const y of [4, 7, 10]) p.rect(6, y, 6, 1, '#7fa5c4');
    p.line(6, 12, 11, 11, INK);
  },
  'gym-whistle': (p: Pix) => {
    p.oval(6, 9, 4, 4, ORANGE);
    p.rect(6, 5, 9, 3, ORANGE);
    p.rect(6, 5, 9, 1, '#ff9a4a');
    p.oval(6, 9, 1, 1, INK);
    p.line(3, 5, 1, 1, PINK);
  },
  'gym-paper': (p: Pix) => {
    p.box(3, 1, 10, 14, PAPER, '#ffffff', '#d8c8a8');
    for (const y of [4, 6, 8]) p.rect(5, y, 6, 1, '#9a92a0');
    p.line(5, 12, 8, 11, '#26549a');
    p.line(8, 11, 11, 12, '#26549a');
  },
  'gym-towel': (p: Pix) => {
    p.box(3, 2, 10, 12, '#dfe8ec', '#ffffff', '#9ab4c0');
    p.rect(3, 11, 10, 1, '#67b8ee');
    p.rect(8, 2, 1, 12, '#c4d4da');
  },
  'gym-egg': (p: Pix) => {
    p.oval(6, 9, 4, 5, '#fff6e1');
    p.oval(6, 9, 2, 2, '#f0b43a');
    p.oval(12, 11, 3, 3, '#f2ece4');
  },
  'gym-banana': (p: Pix) => {
    p.line(3, 5, 6, 11, '#f0c04a');
    p.line(4, 5, 7, 10, '#ffdc7a');
    p.line(6, 11, 13, 12, '#f0c04a');
    p.line(7, 10, 13, 11, '#ffdc7a');
    p.rect(3, 3, 2, 2, '#7a5a30');
  },
  'gym-water': (p: Pix) => {
    p.rect(4, 3, 8, 12, '#cfe9f4');
    p.rect(4, 6, 8, 9, '#7fc4e4');
    p.rect(5, 6, 1, 7, '#eaffff');
    p.oval(8, 6, 2, 1, '#4b8b5c');
  },
  'gym-shake': (p: Pix) => {
    p.rect(5, 4, 7, 11, '#e8b48a');
    p.rect(5, 4, 2, 11, '#ffd8b8');
    p.rect(4, 2, 9, 3, '#22303b');
    p.line(10, 2, 12, 0, PINK);
  },
} satisfies Record<string, Draw>;
