import { INK } from '../gali/masonry.ts';
import type { Pix, Sprite, SpriteSet } from '../pix.ts';

export interface Cookery { stove: boolean; cooker: boolean; kettle: boolean }

/** The left ring stays where the old one was, because the flame is drawn there. */
function burners(p: Pix): void {
  p.box(2, 4, 18, 4, '#4a4e56', '#aab0b8', '#222326');
  p.rect(3, 4, 16, 1, '#d5dade');
  for (const x of [5, 14]) p.rect(x, 4, 5, 1, '#2a2c30');
  for (const x of [7, 16]) p.dot(x, 6, '#e8a13f');
}

/** The weight on top goes round just before it whistles. */
function cooker(p: Pix, x: number, y: number): void {
  p.box(x, y + 2, 7, 5, '#c3cad0', '#f2f5f6', '#80868d');
  p.rect(x, y + 1, 7, 1, '#8d939a');
  p.rect(x + 3, y - 1, 1, 2, '#33302f');
  p.rect(x + 6, y + 3, 3, 1, '#33302f');
}

function kettle(p: Pix, x: number, y: number): void {
  p.box(x, y + 2, 6, 5, '#d8dde0', '#ffffff', '#8a9298');
  p.rect(x + 1, y + 1, 4, 1, '#33302f');
  p.line(x + 6, y + 2, x + 6, y + 5, '#33302f');
  p.dot(x - 1, y + 3, '#d8dde0');
  p.dot(x + 2, y + 5, '#5fb8f0');
}

/** The steel things again, on top of whatever has been painted out. */
function slab(p: Pix): void {
  p.clear(0, 0, 34, 8);
  p.rect(1, 7, 30, 1, '#a1a5a8');
}

/** His slab and bricks, with everything that he has bought standing on it. */
export function kitchenOf(old: Sprite, { stove, cooker: hasCooker, kettle: hasKettle }: Cookery): Sprite {
  return {
    ...old,
    draw: (p) => {
      if (!stove && !hasCooker && !hasKettle) return old.draw(p, 0);
      old.draw(p, 0);
      slab(p);
      if (stove) burners(p);
      else {
        p.box(3, 5, 9, 3, '#3a3c41', '#5c5f66', '#222326');
        p.rect(5, 5, 5, 1, '#8d939a');
        p.dot(7, 7, '#d8a13f');
      }
      if (hasCooker) cooker(p, 13, stove ? 0 : 1);
      else p.box(14, stove ? 1 : 3, 5, stove ? 3 : 5, '#b9bfc6', '#e3e7ea', '#80868d');
      if (hasKettle) kettle(p, 23, 1);
      else p.box(26, 2, 4, 6, '#c9d9c8', '#eef4ea', '#8aa08a');
    },
  };
}

/** The same three, each by itself, for the shop and for falling out of a box. */
export const kitchenThings: SpriteSet = {
  stove: { w: 22, h: 8, outline: true, draw: p => { burners(p); p.rect(3, 7, 2, 1, INK); p.rect(17, 7, 2, 1, INK); } },
  cooker: { w: 12, h: 11, outline: true, draw: p => cooker(p, 1, 2) },
  kettle: { w: 10, h: 10, outline: true, draw: p => kettle(p, 2, 1) },
};
