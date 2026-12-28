import { OUTFITS } from '../config.ts';
import type { Pix } from './pix.ts';

/** Little pictures for the choices in popups, 16 pixels square with a dark edge. */
const drawn = {
  tea: (p: Pix) => {
    p.rect(4, 5, 7, 8, '#c98d4a');
    p.rect(4, 5, 7, 2, '#e9c08a');
    p.rect(4, 5, 1, 8, '#f1dfc0');
    p.rect(5, 13, 5, 1, '#8d5a2a');
    p.rect(6, 1, 1, 2, '#b9bfc6');
    p.rect(9, 2, 1, 2, '#b9bfc6');
  },
  noodles: (p: Pix) => {
    p.rect(2, 7, 12, 3, '#d2453a');
    p.rect(3, 10, 10, 2, '#b03329');
    p.rect(5, 12, 6, 2, '#8a2620');
    p.rect(3, 5, 10, 2, '#f3d47a');
    for (const x of [4, 7, 10]) p.dot(x, 5, '#d99a45');
    p.line(8, 5, 13, 1, '#8d6244');
    p.line(10, 5, 14, 2, '#8d6244');
  },
  dal_rice: (p: Pix) => {
    p.rect(1, 11, 14, 2, '#b9bfc6');
    p.rect(3, 13, 10, 1, '#8d959c');
    p.rect(2, 7, 6, 4, '#fbf8ee');
    p.rect(3, 5, 4, 2, '#fbf8ee');
    p.dot(4, 7, '#cfc8b4');
    p.dot(6, 9, '#cfc8b4');
    p.rect(9, 7, 5, 4, '#8d959c');
    p.rect(9, 6, 5, 2, '#e0a92e');
    p.dot(11, 6, '#5f8f45');
  },
  samosa: (p: Pix) => {
    for (let y = 0; y < 10; y++) p.rect(7 - Math.floor(y * 0.6), 3 + y, 2 + Math.floor(y * 0.6) * 2, 1, y > 7 ? '#a8682c' : '#d99a45');
    p.line(7, 4, 4, 11, '#f3c87a');
    p.dot(8, 8, '#a8682c');
    p.dot(10, 10, '#a8682c');
  },
  groceries: (p: Pix) => {
    p.rect(3, 6, 10, 8, '#b98a62');
    p.rect(3, 6, 10, 1, '#d8b088');
    p.rect(4, 3, 3, 3, '#5f8f45');
    p.rect(8, 2, 2, 4, '#e0b13a');
    p.rect(10, 4, 3, 2, '#d2453a');
    p.rect(6, 9, 4, 3, '#8d6244');
  },
  gas: (p: Pix) => {
    p.rect(4, 5, 8, 9, '#d2453a');
    p.rect(4, 5, 2, 9, '#e87468');
    p.rect(5, 4, 6, 1, '#b03329');
    p.rect(6, 1, 4, 3, '#8d959c');
    p.rect(5, 14, 6, 1, '#8a2620');
  },
  petrol: (p: Pix) => {
    p.rect(3, 2, 7, 12, '#c43c33');
    p.rect(4, 3, 5, 4, '#e4e8ea');
    p.rect(3, 13, 7, 1, '#8a2620');
    p.rect(11, 6, 1, 6, '#53595c');
    p.rect(12, 4, 2, 6, '#53595c');
  },
  power: (p: Pix) => {
    p.rect(8, 1, 4, 2, '#f0c04a');
    p.rect(6, 3, 4, 3, '#f0c04a');
    p.rect(4, 6, 8, 2, '#f7dc86');
    p.rect(7, 8, 3, 3, '#f0c04a');
    p.rect(6, 11, 2, 3, '#e0a92e');
  },
  cash: (p: Pix) => {
    p.rect(1, 4, 14, 8, '#7fae7a');
    p.rect(1, 4, 14, 1, '#b5d6ae');
    p.rect(1, 11, 14, 1, '#4f7d4e');
    p.oval(8, 7, 2, 2, '#e4f0dc');
    p.rect(3, 6, 2, 1, '#4f7d4e');
    p.rect(11, 9, 2, 1, '#4f7d4e');
  },
  challan: (p: Pix) => {
    p.rect(3, 1, 10, 13, '#fbf5e6');
    p.rect(3, 1, 10, 3, '#3a5c96');
    for (const y of [6, 8]) p.rect(5, y, 6, 1, '#a59d8a');
    p.oval(10, 11, 1, 1, '#d2453a');
  },
  helmet: (p: Pix) => {
    p.rect(4, 2, 8, 2, '#e06a50');
    p.rect(2, 4, 12, 7, '#c8452e');
    p.rect(3, 11, 9, 2, '#9c3220');
    p.rect(8, 6, 6, 3, '#26303a');
    p.rect(10, 6, 3, 1, '#7f97a8');
  },
  hair: (p: Pix) => {
    p.rect(4, 6, 8, 7, '#b97f56');
    p.rect(3, 3, 9, 4, '#211b1a');
    p.rect(6, 1, 7, 3, '#211b1a');
    p.rect(8, 1, 3, 1, '#5a4a46');
    p.rect(5, 8, 3, 1, '#1d1719');
    p.rect(9, 8, 3, 1, '#1d1719');
    p.rect(7, 11, 3, 1, '#fff1cf');
  },
  boot: (p: Pix) => {
    p.rect(4, 1, 5, 9, '#3b4252');
    p.rect(4, 9, 6, 2, '#8d6244');
    p.rect(4, 11, 10, 2, '#8d6244');
    p.rect(4, 13, 10, 1, '#3a2a20');
  },
  walk: (p: Pix) => {
    p.oval(8, 2, 1, 1, '#b97f56');
    p.rect(6, 5, 4, 4, '#6f97b5');
    p.line(10, 5, 13, 8, '#6f97b5');
    p.line(6, 5, 3, 8, '#6f97b5');
    p.line(7, 9, 4, 14, '#3b4252');
    p.line(9, 9, 12, 14, '#3b4252');
  },
  sun: (p: Pix) => {
    p.oval(8, 8, 3, 3, '#f0c04a');
    p.oval(7, 7, 1, 1, '#fff1cf');
    for (const [x, y] of [[8, 2], [8, 14], [2, 8], [14, 8], [4, 4], [12, 4], [4, 12], [12, 12]]) p.dot(x, y, '#e8a13f');
  },
  snooze: (p: Pix) => {
    p.text(2, 9, 'Z', '#5b8bad');
    p.text(6, 5, 'Z', '#5b8bad');
    p.text(11, 1, 'Z', '#5b8bad');
  },
  no: (p: Pix) => {
    for (const d of [0, 1]) {
      p.line(4 + d, 4, 11 + d, 11, '#c8452e');
      p.line(11 + d, 4, 4 + d, 11, '#c8452e');
    }
  },
};

const outfit = (shirt: string, pants: string) => (p: Pix): void => {
  p.rect(2, 2, 12, 4, shirt);
  p.rect(4, 2, 8, 7, shirt);
  p.rect(6, 2, 4, 1, '#b97f56');
  p.rect(5, 9, 6, 2, pants);
  p.rect(5, 11, 2, 4, pants);
  p.rect(9, 11, 2, 4, pants);
};

export type IconId = keyof typeof drawn | keyof typeof OUTFITS;

export const icons = {
  ...drawn,
  ...Object.fromEntries(Object.entries(OUTFITS).map(([id, { shirt, pants }]) => [id, outfit(shirt, pants)])),
} as Record<IconId, (p: Pix) => void>;
