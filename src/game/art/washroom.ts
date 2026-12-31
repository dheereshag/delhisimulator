import { cement } from './gali/indoors.ts';
import { bare, chance, damp, INK, stain, WASH } from './gali/masonry.ts';
import type { Pix, Sprite } from './pix.ts';

const [STEEL, LIT, WATER] = ['#8f9aa0', '#e3e7ea', '#8fc4d8'];
/** Bought one box at a time, from whoever had some left over. */
const TILES = ['#c9d2c4', '#d8cdb2', '#9fbfb8', '#c9d2c4', '#d0b8a8'];

/** Shared by eleven rooms, and cleaned by whoever lost. */
function shell(p: Pix): void {
  p.rect(0, 0, 80, 112, '#2a2426');
  p.rect(6, 2, 68, 30, WASH.sea.base);
  p.specks(6, 2, 68, 18, [WASH.sea.light, WASH.sea.dark], 60, 7, 0.35);
  stain(p, 30, 10, 9, 5, '#3f5a50', 0.35, 3);
  bare(p, 24, 6, 5, 4, WASH.sea, 4);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 10; x++) {
    if (chance(x, y, 5) < 0.12) p.rect(6 + x * 7, 18 + y * 7, 6, 6, '#8c847a');
    else p.box(6 + x * 7, 18 + y * 7, 6, 6, TILES[Math.floor(chance(x, y) * TILES.length)], '#eef0e4', '#7f8a80');
  }
  damp(p, 6, 32, 68, 10, 5);
  cement(p, 6, 32, 68, 72, 21);
  p.rect(6, 32, 2, 72, INK, 0.3);
  p.rect(72, 32, 2, 72, INK, 0.25);
  p.rect(28, 104, 24, 8, '#8b8378');
  p.rect(28, 104, 24, 1, '#c9bda8');
}

/** The tap is at knee height, because that is how high a bucket is. */
function bathing(p: Pix): void {
  p.rect(7, 33, 27, 27, '#6f7f7c', 0.45);
  p.rect(7, 59, 29, 3, '#9d9385');
  p.rect(7, 59, 29, 1, '#c9bda8');
  p.rect(34, 33, 2, 27, '#9d9385');
  p.rect(17, 14, 2, 14, STEEL);
  p.rect(17, 14, 1, 14, LIT);
  p.rect(16, 27, 5, 2, STEEL);
  p.rect(19, 29, 2, 2, STEEL);
  p.rect(16, 25, 3, 2, '#c43c33');
  p.rect(20, 31, 1, 7, WATER);
  p.oval(20, 46, 8, 2, INK, 0.35);
  p.box(13, 37, 14, 10, '#3a78a8', '#7fb0dc', '#1f4a72');
  p.oval(20, 38, 6, 2, WATER);
  p.oval(19, 38, 3, 1, '#d6eef4');
  p.box(26, 41, 5, 5, '#c43c33', '#f0786a', '#7a2320');
  p.rect(30, 42, 2, 1, '#c43c33');
  p.rect(12, 54, 6, 3, '#3a3335');
  for (const x of [13, 15, 17]) p.rect(x, 54, 1, 3, STEEL);
  p.box(8, 21, 6, 2, '#9d9385', '#c9bda8', '#5e564e');
  p.rect(9, 19, 4, 2, '#d86a8a');
}

/** The part of the mirror that still shows something. The hero's reflection goes here. */
export const GLASS = { x: 40, y: 6, w: 15, h: 9 } as const;

/** Half a mirror. The other half went with a tenant, by agreement. */
function basin(p: Pix): void {
  p.rect(39, 5, 17, 17, '#4a3226');
  p.rect(40, 6, 15, 15, '#7fa4ad');
  p.line(41, 15, 49, 7, '#cfe4e4');
  p.line(41, 18, 52, 7, '#b2d3d3');
  p.line(55, 11, 47, 21, '#2a2426');
  for (let i = 0; i < 7; i++) p.rect(55 - i, 14 + i, i + 1, 1, WASH.sea.base);
  p.rect(38, 39, 34, 3, INK, 0.4);
  p.box(37, 29, 35, 10, '#7a7f82', '#b1b6b8', '#4c5053');
  for (const x of [40, 64]) p.rect(x, 39, 5, 3, '#a4614a');
  p.oval(50, 33, 8, 3, '#d8d2c0');
  p.oval(50, 33, 6, 2, '#a9b4b2');
  p.dot(50, 33, INK);
  p.rect(49, 24, 2, 6, STEEL);
  p.rect(49, 24, 1, 6, LIT);
  p.box(61, 25, 5, 7, '#c9cfd4', '#ffffff', '#858c92');
  for (const [x, c] of [[62, '#c43c33'], [64, '#3f7d96']] as const) p.rect(x, 21, 1, 5, c);
  p.rect(67, 27, 3, 5, '#d8a13f');
  p.rect(68, 25, 1, 2, '#7a5a38');
}

/** A pan in a step, and a can beside it. */
function pan(p: Pix): void {
  p.rect(57, 60, 17, 20, INK, 0.3);
  p.box(56, 57, 18, 20, '#a89e90', '#d4c9b6', '#6d655c');
  p.oval(65, 67, 5, 7, '#eee9d4');
  p.oval(65, 67, 3, 5, '#c4c9c0');
  p.oval(65, 70, 1, 2, INK);
  for (const x of [58, 70]) for (let y = 63; y < 71; y += 2) p.rect(x, y, 3, 1, '#d8d2c0');
  p.box(58, 79, 7, 6, '#5f8658', '#94bd86', '#38543a');
  p.rect(65, 80, 2, 1, '#5f8658');
}

function manners(p: Pix): void {
  p.text(58, 4, 'BE', '#f1ead6');
  p.text(58, 11, 'FAST', '#f1ead6');
  p.rect(9, 5, 1, 2, STEEL);
  p.rect(7, 7, 8, 12, '#df9b41');
  p.rect(7, 7, 8, 1, '#f6d286');
  p.rect(7, 15, 8, 1, '#f9d7a4');
  p.rect(14, 8, 1, 11, INK, 0.3);
  p.rect(35, 0, 1, 7, INK);
  p.rect(34, 7, 3, 3, '#ffe29a');
}

function doorstep(p: Pix): void {
  p.rect(28, 93, 24, 10, INK, 0.3);
  p.rect(28, 92, 24, 10, '#a48a5c');
  for (let y = 0; y < 10; y++) for (let x = y % 2; x < 24; x += 3) p.dot(28 + x, 92 + y, '#8a7248');
  for (const [x, c] of [[10, '#5487b8'], [14, '#5487b8'], [60, '#b5563f'], [64, '#b5563f']] as const) p.rect(x, 95, 3, 5, c);
}

export const washroom: Sprite = {
  w: 80,
  h: 112,
  draw(p) {
    shell(p);
    bathing(p);
    basin(p);
    pan(p);
    manners(p);
    doorstep(p);
  },
};
