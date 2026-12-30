import { mix } from '../figure/solid.ts';
import { INK } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';

const [STEEL, LIT, WATER] = ['#8f9aa0', '#f2f6f8', '#8fc4d8'];
const shade = (color: string, amount: number): string => mix(color, amount < 0 ? INK : '#ffffff', Math.abs(amount));

/** His own: nobody else’s hair, and the whole mirror. Laid out like the one he shared, so that his hands know the way. */
export function bathroom(p: Pix, x: number, y: number, tile: string, trim: string): void {
  p.rect(x, y - 21, 80, 21, shade(trim, 0.55));
  p.rect(x, y - 21, 80, 2, shade(trim, -0.1));
  walls(p, x, y, tile);
  ground(p, x, y, tile);
  shower(p, x, y);
  basin(p, x, y, trim);
  seat(p, x, y);
  front(p, x, y, trim);
}

function walls(p: Pix, x: number, y: number, tile: string): void {
  p.rect(x, y, 80, 32, tile);
  for (let j = 0; j < 32; j += 8) p.rect(x, y + j, 80, 1, shade(tile, -0.16));
  for (let i = 0; i < 80; i += 8) p.rect(x + i, y, 1, 32, shade(tile, -0.16));
  p.rect(x, y + 16, 80, 3, '#4f8a94');
  for (let i = 2; i < 80; i += 8) p.rect(x + i, y + 17, 4, 1, '#a9d6d6');
  p.rect(x, y + 31, 80, 1, INK, 0.4);
}

function ground(p: Pix, x: number, y: number, tile: string): void {
  const [a, b] = [shade(tile, -0.12), shade(tile, -0.3)];
  for (let j = 0; j < 80; j += 8) for (let i = 0; i < 80; i += 8) p.rect(x + i, y + 32 + j, 8, 8, (i + j) / 8 % 2 ? a : b);
  for (let i = 0; i < 4; i++) p.rect(x, y + 32 + i, 80, 1, INK, 0.2 - i * 0.04);
}

/** A tray, a head that is high enough, and a glass wall that shows every drop. */
function shower(p: Pix, x: number, y: number): void {
  p.box(x + 4, y + 33, 31, 28, '#dfe8e8', '#ffffff', '#9fb0b0');
  p.rect(x + 17, y + 46, 4, 4, STEEL);
  p.rect(x + 18, y + 3, 2, 24, STEEL);
  p.rect(x + 18, y + 3, 8, 2, LIT);
  p.box(x + 23, y + 5, 6, 3, STEEL, LIT, '#5e686c');
  p.box(x + 15, y + 24, 8, 3, STEEL, LIT, '#5e686c');
  for (const dx of [24, 26, 28]) p.rect(x + dx, y + 9, 1, 3, WATER, 0.8);
  p.rect(x + 35, y + 12, 2, 50, '#bfe0e6', 0.6);
  p.rect(x + 35, y + 12, 1, 50, '#ffffff', 0.6);
  p.box(x + 6, y + 20, 7, 2, '#ffffff', '#ffffff', '#9fb0b0');
  p.rect(x + 7, y + 16, 2, 4, '#d86a8a');
  p.rect(x + 10, y + 15, 2, 5, '#5f9ab0');
}

/** The glass of the mirror is exactly where it was in the washroom, because his face is painted into it. */
function basin(p: Pix, x: number, y: number, trim: string): void {
  p.box(x + 38, y + 4, 19, 19, shade(trim, 0.2), shade(trim, 0.5), shade(trim, -0.3));
  p.rect(x + 40, y + 6, 15, 15, '#9cc0c6');
  p.line(x + 41, y + 18, x + 52, y + 7, '#dff0f0');
  p.line(x + 41, y + 15, x + 49, y + 7, '#dff0f0');
  p.rect(x + 38, y + 40, 34, 3, INK, 0.25);
  p.box(x + 37, y + 29, 35, 8, '#f0eee6', '#ffffff', '#b8b4a6');
  p.box(x + 39, y + 37, 31, 5, shade(trim, 0.1), shade(trim, 0.3), shade(trim, -0.3));
  p.oval(x + 50, y + 33, 7, 2, '#cfd8d6');
  p.rect(x + 49, y + 25, 2, 6, STEEL);
  p.rect(x + 49, y + 25, 1, 6, LIT);
  p.box(x + 62, y + 24, 5, 6, '#7fb0b8', '#c6e4e6', '#4f7a82');
  for (const [dx, c] of [[63, '#c43c33'], [65, '#3f7d96']] as const) p.rect(x + dx, y + 20, 1, 5, c);
}

function seat(p: Pix, x: number, y: number): void {
  p.rect(x + 59, y + 64, 17, 18, INK, 0.2);
  p.box(x + 60, y + 48, 14, 9, '#f4f2ea', '#ffffff', '#bfbbac');
  p.rect(x + 66, y + 50, 3, 2, STEEL);
  p.oval(x + 66, y + 65, 7, 9, '#f4f2ea');
  p.oval(x + 66, y + 65, 5, 6, '#d8dcd8');
  p.oval(x + 66, y + 66, 3, 4, '#a9c4cc');
}

/** Front wall with the door in the middle, low enough to look over. */
function front(p: Pix, x: number, y: number, trim: string): void {
  for (const [dx, w] of [[0, 25], [55, 25]] as const) {
    p.rect(x + dx, y + 92, w, 3, shade(trim, 0.6));
    p.rect(x + dx, y + 95, w, 19, shade(trim, 0.42));
    p.rect(x + dx, y + 110, w, 4, shade(trim, -0.1));
  }
  p.box(x + 30, y + 98, 20, 9, '#5f9a94', '#94c8c0', '#3f6f6a');
  for (let i = 0; i < 20; i += 3) p.rect(x + 30 + i, y + 100, 1, 5, '#7fb8b0');
}
