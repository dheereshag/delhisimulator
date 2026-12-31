import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

const GREEN = '#1f6b57';
const GOLD = '#f2b33d';
const CREAM = '#f6f3e8';
const INK = '#23262e';

function tail(p: Pix): void {
  for (let i = 0; i < 9; i++) p.rect(4 + i * 0.7, 11 - i, 9 - i * 0.7 + 1, 1, GREEN);
  p.rect(9, 3, 4, 2, GOLD);
  p.rect(1, 11, 14, 3, CREAM);
  p.rect(1, 13, 14, 1, '#b9b5a6');
}

function plane(p: Pix, body: string, dark: string): void {
  for (let i = 0; i < 12; i++) p.rect(2 + i, 12 - i, 3, 3, body);
  p.rect(13, 1, 2, 2, body);
  for (let i = 0; i < 5; i++) {
    p.rect(3 + i, 4 + (i >> 2), 3, 2, dark);
    p.rect(9 + (i >> 2), 7 + i, 2, 3, dark);
  }
  p.rect(1, 9, 3, 2, dark);
  p.rect(5, 12, 2, 3, dark);
}

export const flightsIcons = {
  /** The airline. */
  'fly-tail': tail,
  'fly-plane': p => plane(p, '#f4f1ea', '#8fa3b0'),
  'fly-missed': p => {
    plane(p, '#c9ced4', '#7d8890');
    p.line(1, 1, 14, 14, '#d8322f');
    p.line(2, 1, 15, 14, '#d8322f');
  },
  'fly-pass': p => {
    p.rect(1, 3, 14, 10, CREAM);
    p.rect(1, 3, 14, 3, GREEN);
    p.rect(3, 4, 5, 1, GOLD);
    p.rect(3, 8, 5, 1, INK);
    p.rect(3, 10, 3, 1, INK);
    for (let i = 0; i < 4; i++) p.rect(10, 3 + i * 3, 1, 1, '#9a9688');
    for (const x of [11, 13]) p.rect(x, 7, 1, 5, INK);
  },
  'fly-case': p => {
    p.rect(6, 1, 4, 3, '#8d959a');
    p.rect(7, 2, 2, 2, INK);
    p.rect(3, 4, 10, 10, '#33363f');
    p.rect(3, 4, 10, 1, '#5a5e6b');
    p.rect(6, 5, 1, 8, '#4a4e5a');
    p.rect(9, 5, 1, 8, '#4a4e5a');
    p.rect(9, 2, 4, 2, '#ff8a2a');
    p.rect(12, 3, 2, 3, '#ff8a2a');
  },
  'fly-scale': p => {
    p.rect(6, 0, 4, 2, '#8d959a');
    p.rect(3, 2, 10, 8, '#d9dde0');
    p.rect(5, 4, 6, 3, '#23362e');
    p.rect(6, 5, 1, 1, '#8fe0a8');
    p.rect(8, 5, 2, 1, '#8fe0a8');
    p.rect(7, 10, 2, 2, '#8d959a');
    p.rect(7, 13, 4, 2, '#6f787d');
    p.rect(10, 11, 1, 3, '#6f787d');
  },
  'fly-cab': p => {
    p.rect(1, 7, 14, 5, '#f4f1ea');
    p.rect(3, 3, 9, 4, '#f4f1ea');
    p.rect(4, 4, 3, 3, '#3a4c5a');
    p.rect(8, 4, 3, 3, '#3a4c5a');
    p.rect(1, 9, 14, 1, GOLD);
    p.oval(4, 12, 1, 1, INK);
    p.oval(11, 12, 1, 1, INK);
  },
  'fly-seat': p => {
    p.rect(3, 1, 4, 9, '#33507a');
    p.rect(3, 1, 4, 2, '#dfe6ea');
    p.rect(3, 9, 9, 3, '#4d6f9e');
    p.rect(11, 6, 2, 4, '#6f787d');
    p.rect(5, 12, 2, 3, '#6f787d');
    p.rect(10, 12, 2, 3, '#6f787d');
  },
  'fly-gate': p => {
    p.rect(1, 2, 14, 9, INK);
    p.rect(4, 4, 2, 5, '#f7d04a');
    p.rect(6, 6, 4, 1, '#f7d04a');
    p.rect(9, 4, 1, 5, '#f7d04a');
    p.rect(11, 4, 1, 5, '#f7d04a');
    p.rect(3, 11, 1, 3, '#8d959a');
    p.rect(12, 11, 1, 3, '#8d959a');
  },
  'fly-sim': p => {
    p.rect(3, 1, 10, 14, '#f4f1ea');
    p.rect(10, 1, 3, 3, '#6d6a75');
    p.rect(5, 6, 6, 6, GOLD);
    p.rect(7, 6, 1, 6, '#a87a24');
    p.rect(5, 8, 6, 1, '#a87a24');
  },
} satisfies Record<string, Draw>;
