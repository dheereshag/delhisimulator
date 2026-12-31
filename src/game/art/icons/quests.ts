import type { Pix } from '../pix.ts';

type Draw = (p: Pix) => void;

/** A round of brass on a ribbon. */
const medal: Draw = (p) => {
  p.rect(4, 0, 4, 6, '#c0341f');
  p.rect(8, 0, 4, 6, '#26357a');
  p.oval(8, 10, 5, 5, '#c99a2a');
  p.oval(8, 9, 4, 4, '#f0c04a');
  p.rect(7, 7, 2, 5, '#fff0b8');
  p.rect(6, 8, 4, 1, '#fff0b8');
};

const board: Draw = (p) => {
  p.rect(1, 1, 14, 2, '#8f9da2');
  for (const x of [2, 12]) p.rect(x, 3, 2, 12, '#7a4a2e');
  p.box(1, 3, 14, 9, '#2f5a40', '#4a7d5c', '#1f3f2c');
  p.rect(3, 5, 4, 5, '#fff3d0');
  p.rect(9, 5, 4, 4, '#f4d9d4');
  p.rect(4, 4, 2, 1, '#c0341f');
  p.rect(10, 4, 2, 1, '#f0c04a');
};

const star: Draw = (p) => {
  for (const [x, y, w] of [[7, 1, 2], [6, 3, 4], [1, 5, 14], [3, 7, 10], [4, 9, 8], [3, 11, 10], [2, 13, 4], [10, 13, 4]] as const) p.rect(x, y, w, 2, y < 7 ? '#ffe08a' : '#f0c04a');
};

/** The tin trunk that the whole story came in. */
const trunk: Draw = (p) => {
  p.box(1, 4, 14, 10, '#5f7f8e', '#8fb0bd', '#3a5462');
  p.rect(1, 7, 14, 1, '#3a5462');
  for (const x of [3, 12]) p.rect(x, 4, 1, 10, '#3a5462');
  p.rect(6, 2, 4, 2, '#8f9da2');
  p.box(7, 6, 3, 4, '#c99a2a', '#f0d060', '#7a5a14');
};

/** Five steps, one after the other. */
const skills: Draw = (p) => ['#6db878', '#67b8ee', '#f0c04a', '#f0a13c', '#e0604f'].forEach((color, i) => p.rect(1 + i * 3, 12 - i * 2, 2, 3 + i * 2, color));

const secret: Draw = (p) => {
  p.oval(8, 8, 6, 6, '#8b8577');
  p.oval(8, 7, 5, 5, '#a59f90');
  for (const [x, y, w, h] of [[6, 4, 4, 1], [9, 5, 2, 2], [7, 7, 3, 1], [7, 8, 2, 1], [7, 10, 2, 2]] as const) p.rect(x, y, w, h, '#fff8e7');
};

/** Property of the road crew. */
const cone: Draw = (p) => {
  for (let y = 0; y < 12; y++) p.rect(7 - Math.floor(y / 2.6), 1 + y, 2 + 2 * Math.floor(y / 2.6), 1, y % 7 > 3 ? '#fff8e7' : '#f0793a');
  p.rect(1, 13, 14, 2, '#c4532a');
};

/** Three whistles and it is done. */
const cooker: Draw = (p) => {
  p.box(2, 6, 9, 9, '#c4d0da', '#eef4f8', '#7f8d99');
  p.box(1, 4, 11, 2, '#93a2ae', '#dfe8ee', '#59606b');
  p.rect(11, 5, 5, 2, '#23262c');
  p.rect(6, 2, 2, 2, '#59606b');
  p.rect(6, 0, 1, 2, '#ffffff');
};

export const questsIcons = { 'q-medal': medal, 'q-board': board, 'q-star': star, 'q-trunk': trunk, 'q-skills': skills, 'q-secret': secret, 'q-cone': cone, 'q-cooker': cooker } satisfies Record<string, Draw>;
