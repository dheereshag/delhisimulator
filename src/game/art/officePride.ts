import type { TenantId } from '../companies.ts';
import { FLOOR_IDS } from './officeLife.ts';
import type { Pix, Sprite } from './pix.ts';

const ink = '#272335';
const cream = '#fff2ce';
const steel = '#8d949e';

function plinth(p: Pix, color: string, light: string): void {
  p.box(9, 34, 26, 9, color, light, ink);
  p.box(6, 41, 32, 4, color, light, ink);
}

/** The first umbrella they ever insured, open, under glass. */
function kettle(p: Pix): void {
  plinth(p, '#7a5636', '#b08a5a');
  p.rect(7, 4, 30, 30, '#cfe4e4', 0.35);
  for (const [i, color] of ['#a33f3a', '#c0564a', '#e0c04a', '#c0564a', '#a33f3a'].entries()) {
    const height = [4, 7, 9, 7, 4][i];
    p.rect(9 + i * 5, 19 - height, 6, height, color);
    p.oval(12 + i * 5, 19, 2, 1, color);
  }
  p.line(22, 7, 22, 31, '#5a3820');
  p.line(22, 31, 19, 31, '#5a3820');
  p.rect(7, 4, 30, 1, cream);
  p.rect(9, 6, 2, 26, cream, 0.6);
}

/** A bull made of brass, polished by every hand that hoped. */
function northgate(p: Pix): void {
  plinth(p, '#3a4152', '#6a7388');
  p.oval(24, 23, 10, 6, '#c9a552');
  p.oval(12, 20, 5, 5, '#c9a552');
  for (const x of [16, 20, 28, 32]) p.rect(x, 27, 3, 8, '#a8863a');
  p.oval(23, 20, 7, 2, '#f0d794');
  p.line(8, 16, 6, 11, cream);
  p.line(15, 15, 17, 11, cream);
  p.line(34, 21, 37, 28, '#a8863a');
  p.oval(9, 22, 2, 1, '#f0d794');
  p.dot(11, 19, ink);
}

/** A rocket. It is cardboard. It has a sponsor. */
function limitless(p: Pix): void {
  p.box(8, 41, 28, 4, '#5a3f9a', '#8d6ad0', ink);
  p.rect(16, 12, 12, 26, '#ffffff');
  p.rect(25, 12, 3, 26, '#d5cce4');
  for (let i = 0; i < 9; i++) p.rect(22 - i * 0.65, 3 + i, 1 + i * 1.3, 1, '#ff7ab0');
  p.oval(22, 19, 3, 3, '#5a3f9a');
  p.oval(22, 19, 2, 2, '#7dffd0');
  for (let i = 0; i < 8; i++) {
    p.rect(15 - i * 0.7, 30 + i, 2 + i * 0.7, 1, '#ff7ab0');
    p.rect(28, 30 + i, 2 + i * 0.7, 1, '#d8558c');
  }
  p.rect(18, 38, 8, 3, '#ffd23f');
}

/** The papaya of the founding night, a hundred times the size. */
function papaya(p: Pix): void {
  plinth(p, '#2f7a68', '#5fb09a');
  p.oval(22, 20, 10, 14, '#c9621f');
  p.oval(21, 19, 9, 13, '#f0953f');
  p.oval(22, 21, 4, 8, '#7a2f1a');
  for (let i = 0; i < 9; i++) p.oval(20 + i * 5 % 5, 15 + i * 1.5, 1, 1, i % 2 ? ink : '#4a4560');
  p.rect(21, 3, 3, 4, '#3f7a3a');
  p.rect(16, 11, 2, 9, '#ffc98a');
}

/** The world, slightly smaller than they present it. */
function atlas(p: Pix): void {
  p.box(12, 41, 20, 4, '#2e3658', '#5b6a8c', ink);
  p.rect(21, 34, 3, 8, '#c9a552');
  p.oval(22, 19, 16, 16, '#c9a552');
  p.oval(22, 19, 14, 14, '#3a6b9a');
  p.oval(18, 14, 9, 6, '#5a8fc0');
  for (const [x, y, rx, ry] of [[16, 14, 5, 4], [18, 24, 3, 5], [28, 13, 5, 3], [29, 22, 3, 4]]) p.oval(x, y, rx, ry, '#8fb070');
  p.dot(27, 17, '#d8504c');
}

/** A windmill as tall as a trainee. */
function sunrise(p: Pix): void {
  p.box(12, 41, 20, 4, '#7d8a3c', '#b0c060', ink);
  p.rect(21, 16, 3, 26, '#f1efe8');
  p.rect(23, 16, 1, 26, steel);
  for (const [x, y] of [[22, 1], [36, 24], [8, 24]]) for (const d of [0, 1]) p.line(22 + d, 16, x + d, y, d ? '#dfe6ec' : '#ffffff');
  p.oval(22, 16, 2, 2, '#ffb52e');
}

/** A moon on a string, so that somebody is awake with them. */
function evening(p: Pix): void {
  p.box(12, 41, 20, 4, '#4a2f66', '#8e6ab0', ink);
  p.rect(21, 28, 3, 14, '#8e88b0');
  p.oval(22, 16, 16, 15, '#ffd98a', 0.14);
  p.oval(22, 16, 12, 12, '#ffd98a');
  p.oval(20, 14, 9, 9, '#fff2ce');
  for (const [x, y] of [[17, 12], [26, 20], [24, 9]]) p.oval(x, y, 2, 1, '#e0b868');
}

const PRIDE: Record<TenantId, (p: Pix) => void> = { kettle, northgate, limitless, papaya, atlas, sunrise, evening };

/** What each company puts in the middle of the floor, so that visitors ask. One frame each, in the order of FLOOR_IDS. */
export const officePride: Sprite = { w: 44, h: 46, frames: FLOOR_IDS.length, outline: true, draw: (p, frame) => PRIDE[FLOOR_IDS[frame]](p) };
