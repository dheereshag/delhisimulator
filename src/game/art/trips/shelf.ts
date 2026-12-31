import type { TripId } from '../../life/outings/places.ts';
import { Pix } from '../pix.ts';

export const SHELF = { w: 36, h: 13 } as const;

/** Five small things and the places they come from, on a plank. */
const THINGS: Readonly<Record<TripId, (p: Pix, x: number) => void>> = {
  chandni: (p, x) => {
    p.rect(x + 2, 3, 1, 1, '#8a6a1f');
    p.rect(x + 1, 4, 3, 3, '#e8c24a');
    p.rect(x, 7, 5, 2, '#c8982f');
    p.dot(x + 1, 5, '#fff2b0');
  },
  indiagate: (p, x) => {
    p.oval(x + 2, 5, 2, 2, '#a8d8f0');
    p.rect(x + 1, 5, 3, 2, '#d8a870');
    p.dot(x + 1, 3, '#ffffff');
    p.rect(x, 8, 5, 1, '#6a4a30');
  },
  cp: (p, x) => {
    p.rect(x + 1, 2, 4, 7, '#8a2f3a');
    p.rect(x + 1, 2, 1, 7, '#5a1f28');
    p.dot(x + 3, 4, '#f0c04a');
  },
  hauzkhas: (p, x) => {
    p.rect(x, 3, 6, 6, '#7a5a3a');
    p.rect(x + 1, 4, 4, 4, '#fbf6ea');
    p.line(x + 1, 6, x + 4, 5, '#5f8a94');
  },
  dillihaat: (p, x) => {
    p.rect(x + 1, 3, 3, 1, '#d08a60');
    p.rect(x + 2, 4, 2, 1, '#a85a38');
    p.oval(x + 2, 7, 2, 1, '#b8663f');
    p.dot(x + 1, 6, '#e0a07a');
  },
};

export function paintShelf(owned: readonly TripId[]): Pix {
  const p = new Pix(SHELF.w, SHELF.h);
  (Object.keys(THINGS) as TripId[]).forEach((id, i) => { if (owned.includes(id)) THINGS[id](p, 2 + i * 7); });
  p.rect(0, 9, SHELF.w, 2, '#8a5a3a');
  p.rect(0, 9, SHELF.w, 1, '#b8845a');
  for (const x of [4, 31]) p.rect(x, 11, 2, 2, '#5f3a24');
  return p;
}
