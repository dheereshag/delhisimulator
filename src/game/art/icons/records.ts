import type { Pix } from '../pix.ts';
import { treatsIcons } from './treats.ts';

type Draw = (p: Pix) => void;

const kite: Draw = (p) => {
  for (let y = 1; y < 12; y++) {
    const half = y < 6 ? y : 11 - y;
    p.rect(8 - half, y, half * 2 + 1, 1, y < 6 ? '#ff4d7e' : '#ffd23f');
  }
  p.line(8, 1, 8, 11, '#6b4327');
  p.rect(7, 12, 3, 1, '#c99a2a');
  p.line(8, 13, 11, 15, '#ff9cc0');
};

const spool: Draw = (p) => {
  p.rect(1, 7, 14, 2, '#7a4a2b');
  for (const x of [3, 11]) p.box(x, 2, 2, 12, '#a26a42', '#c98d5c', '#5a3520');
  p.box(5, 4, 6, 8, '#ff5d8f', '#ff9cc0', '#c73a68');
  for (const y of [6, 8, 10]) p.rect(5, y, 6, 1, '#c73a68');
};

const laundry: Draw = (p) => {
  p.line(0, 3, 15, 3, '#3f8fd0');
  p.box(1, 4, 6, 7, '#6f97b5', '#9cc0d8', '#4a6d88');
  p.box(9, 4, 5, 10, '#e8e0c8', '#fffaf0', '#b8ad90');
  p.rect(9, 11, 5, 1, '#c9483f');
  for (const x of [2, 5, 10, 13]) p.rect(x, 2, 1, 3, '#f0d060');
};

const stars: Draw = (p) => {
  const points = [[2, 4], [6, 2], [9, 6], [13, 9], [10, 13]] as const;
  points.slice(1).forEach(([x, y], i) => p.line(points[i][0], points[i][1], x, y, '#6f86c8'));
  for (const [x, y] of points) {
    p.rect(x - 1, y, 3, 1, '#ffe08a');
    p.rect(x, y - 1, 1, 3, '#ffe08a');
    p.dot(x, y, '#ffffff');
  }
};

const charpai: Draw = (p) => {
  p.rect(1, 5, 14, 6, '#d8c295');
  for (let i = 0; i < 12; i += 3) p.line(2 + i, 6, 4 + i, 10, '#b89a67');
  p.box(1, 4, 14, 2, '#a26a42', '#c98d5c', '#7a4a2b');
  p.rect(1, 11, 14, 1, '#7a4a2b');
  for (const x of [1, 13]) p.rect(x, 11, 2, 4, '#7a4a2b');
};

const terrace: Draw = (p) => {
  p.oval(11, 5, 3, 3, '#ffc64a');
  p.rect(2, 3, 6, 6, '#23262c');
  p.rect(3, 2, 4, 1, '#59606b');
  p.rect(3, 4, 1, 4, '#707985');
  p.box(0, 9, 16, 3, '#e2cf9c', '#fbeec6', '#a88f5e');
  p.rect(1, 12, 14, 3, '#c9a878');
};

const jars: Draw = (p) => {
  for (const [x, cloth, inside] of [[1, '#d8434a', '#b9722a'], [9, '#3f8f9a', '#8f9a2c']] as const) {
    p.rect(x, 5, 6, 10, '#cfdcd2');
    p.rect(x + 1, 7, 4, 7, inside);
    p.rect(x - 1 + (x > 1 ? 0 : 1), 2, 7, 3, cloth);
    p.rect(x + 1, 6, 1, 8, '#f3fbf4');
  }
};

const pigeon: Draw = (p) => {
  p.oval(6, 9, 4, 3, '#8d97a8');
  p.rect(1, 9, 4, 2, '#5a6272');
  p.rect(9, 5, 3, 4, '#4f7f78');
  p.rect(10, 3, 3, 3, '#6b7486');
  p.dot(13, 5, '#e0a04a');
  p.dot(11, 4, '#f0e4c0');
  p.rect(4, 8, 4, 1, '#c4ccd6');
  for (const x of [5, 8]) p.rect(x, 12, 1, 3, '#c8674a');
};

const trophy: Draw = (p) => {
  p.box(4, 2, 8, 6, '#f0b73a', '#ffe08a', '#b67a1f');
  p.rect(5, 8, 6, 1, '#b67a1f');
  p.rect(7, 9, 2, 3, '#d99a2a');
  p.box(4, 12, 8, 2, '#7a4a2b', '#a26a42', '#4c2b19');
  for (const x of [2, 12]) p.rect(x, 3, 2, 1, '#f0b73a');
  for (const x of [2, 13]) p.rect(x, 3, 1, 3, '#d99a2a');
};

const bat: Draw = (p) => {
  for (let i = 0; i < 3; i++) p.line(4 + i, 13 - i % 2, 10 + i, 5, i ? '#dfbb7c' : '#f6dfb0');
  p.line(6, 14, 12, 7, '#a0703f');
  p.line(12, 5, 14, 1, '#3a3335');
  p.oval(3, 5, 2, 2, '#e2362c');
  p.dot(2, 4, '#ff9a7a');
};

export const recordsIcons = { bat, kite, spool, laundry, stars, charpai, terrace, jars, pigeon, trophy, ...treatsIcons } satisfies Record<string, Draw>;
