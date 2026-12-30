import { HAIR_COLORS, SHIRTS } from '../../life/look.ts';
import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

const razor: Draw = (p) => {
  p.box(2, 2, 11, 4, '#aebccb', '#eef4f8', '#6d7b8c');
  p.rect(3, 4, 9, 1, '#4a5563');
  p.rect(7, 6, 2, 9, '#2c729b');
  p.rect(7, 6, 1, 9, '#91bcca');
  p.rect(6, 13, 4, 2, '#2c729b');
};

const scissors: Draw = (p) => {
  for (const d of [0, 1]) {
    p.line(4 + d, 1, 10 + d, 10, '#c9d4dd');
    p.line(11 - d, 1, 5 - d, 10, '#8f9dab');
  }
  for (const x of [4, 12]) {
    p.oval(x, 12, 2, 2, '#d9583f');
    p.dot(x, 12, '#3a2430');
  }
  p.dot(8, 7, '#30283a');
};

const glasses: Draw = (p) => {
  for (const x of [1, 9]) {
    p.rect(x, 5, 6, 6, '#30283a');
    p.rect(x + 1, 6, 4, 4, '#a9ccd0');
    p.line(x + 1, 8, x + 3, 6, '#ffffff');
  }
  p.rect(7, 7, 2, 1, '#30283a');
};

const shirt = (color: string): Draw => (p) => {
  p.rect(1, 3, 14, 4, color);
  p.rect(4, 2, 8, 13, color);
  p.rect(4, 2, 1, 13, '#ffffff', 0.35);
  p.rect(11, 2, 1, 13, '#1d1719', 0.25);
  p.rect(6, 2, 4, 2, '#1d1719', 0.45);
};

/** A tube of dye with a lock of what it does. */
const dye = (color: string): Draw => (p) => {
  p.box(2, 3, 5, 10, '#dfe7ee', '#ffffff', '#8f9dab');
  p.rect(3, 6, 3, 4, color);
  p.rect(3, 1, 3, 2, '#4a5563');
  for (const [x, y, h] of [[9, 3, 9], [10, 2, 12], [11, 2, 13], [12, 3, 11], [13, 4, 8]]) p.rect(x, y, 1, h, color);
  p.rect(10, 4, 1, 4, '#ffffff', 0.3);
};

const needle: Draw = (p) => {
  p.box(2, 3, 6, 10, '#d9583f', '#f0866a', '#8d2f27');
  p.rect(1, 2, 8, 2, '#c99a62');
  p.rect(1, 12, 8, 2, '#8d6a42');
  p.line(8, 6, 11, 3, '#d9583f');
  p.line(11, 3, 11, 14, '#dfe7ee');
  p.dot(11, 3, '#30283a');
};

/** A heart with a line that has been for a walk. */
const health: Draw = (p) => {
  p.oval(5, 6, 3, 3, '#dc4f4a');
  p.oval(10, 6, 3, 3, '#dc4f4a');
  for (let i = 0; i < 7; i++) p.rect(2 + i, 8 + i, 12 - i * 2, 1, '#dc4f4a');
  p.rect(3, 4, 2, 2, '#f79a8c');
  for (const [x, y] of [[1, 8], [2, 8], [3, 8], [4, 8], [5, 7], [6, 5], [7, 8], [8, 10], [9, 7], [10, 8], [11, 8], [12, 8], [13, 8]]) p.dot(x, y, '#fff6e1');
};

/** Somebody has typed something at him. */
const message: Draw = (p) => {
  p.box(1, 2, 14, 9, '#5aa86a', '#9ad6a2', '#2f6f45');
  p.rect(3, 11, 4, 2, '#2f6f45');
  p.rect(3, 13, 2, 1, '#2f6f45');
  p.rect(3, 4, 10, 1, '#f4fff2');
  p.rect(3, 6, 8, 1, '#f4fff2');
  p.rect(3, 8, 5, 1, '#f4fff2');
};

type Numbered<T extends string> = Record<`${T}-${0 | 1 | 2 | 3 | 4 | 5}`, Draw>;
const numbered = <T extends string>(id: T, list: readonly { color: string }[], draw: (color: string) => Draw) =>
  Object.fromEntries(list.map(({ color }, i) => [`${id}-${i}`, draw(color)])) as Numbered<T>;

export const bodyIcons = {
  razor, scissors, glasses, needle, health, message, shirt: shirt(SHIRTS[2].color),
  ...numbered('shirt', SHIRTS, shirt), ...numbered('dye', HAIR_COLORS, dye),
} satisfies Record<string, Draw>;
