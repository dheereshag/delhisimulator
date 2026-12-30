import { ring } from '../../district.ts';
import { PLACES } from '../../places.ts';
import { INK } from '../landmarks/kit.ts';
import { title, label } from '../landmarks/kit.ts';
import type { Pix, Sprite } from '../pix.ts';
import { bed, hedge } from './greens.ts';
import { lawn, paving } from './ground.ts';

const [, top, , h] = PLACES.enclave.rect;
/** Starts inside the footpath of the ring road, so that no kerb runs across the mouth of it. */
export const APPROACH = { x: 1860, y: top, w: 348, h } as const;
const MIDDLE = PLACES.enclave.door.y - top;
const HALF = 41;
const [TARMAC, FOOTPATH] = [778, 797];

/** The same road, getting smoother as the rents go up. */
function road(p: Pix): void {
  const { w } = APPROACH;
  paving(p, 0, MIDDLE - HALF - 11, w, (HALF + 11) * 2);
  p.rect(0, MIDDLE - HALF - 3, w, HALF * 2 + 6, '#efe2c4');
  for (let x = 0; x < w; x++) p.rect(x, MIDDLE - HALF, 1, HALF * 2, x < 60 ? '#514f59' : x < 150 ? '#4e4c57' : '#4b4a55');
  p.specks(0, MIDDLE - HALF, 190, HALF * 2, ['#63606b', '#454450'], 420, 4);
  for (let x = 34; x < w; x += 30) p.rect(x, MIDDLE - 1, 15, 2, '#f6d68e', x < 150 ? 0.7 : 1);
}

function outsideRing(p: Pix): void {
  for (let y = 0; y < p.h; y++) {
    const edge = Math.abs(y - MIDDLE) <= HALF ? TARMAC : FOOTPATH;
    const x = ring.x + Math.sqrt(edge ** 2 - (APPROACH.y + y - ring.y) ** 2) - APPROACH.x;
    if (x > 0) p.clear(0, y, Math.min(APPROACH.w, Math.round(x)), 1);
  }
}

export const approach: Sprite = {
  w: APPROACH.w, h: APPROACH.h,
  draw: p => {
    lawn(p, 0, 0, APPROACH.w, APPROACH.h);
    hedge(p, 62, 7, APPROACH.w - 62, 6);
    hedge(p, 72, APPROACH.h - 4, APPROACH.w - 72, 6);
    road(p);
    outsideRing(p);
  },
};

/** Tells people where they are, in case they were about to be themselves. */
export const nameWall: Sprite = {
  w: 92, h: 40, outline: true,
  draw: p => {
    p.box(2, 8, 88, 27, '#e9dfc9', '#fffaf0', '#a89b84');
    p.rect(2, 8, 88, 3, '#ffffff', 0.5);
    title(p, 47, 13, 'ORCHID', '#33584a');
    label(p, 46, 26, 'E N C L A V E', '#8a7448');
    bed(p, 0, 32, 92, 7, ['#e26aa8', '#ffffff', '#c9a2ea']);
    p.rect(2, 7, 88, 1, INK, 0.3);
  },
};
