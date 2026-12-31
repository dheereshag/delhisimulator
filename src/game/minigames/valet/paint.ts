import { hedge, topiary } from '../../art/enclave/greens.ts';
import { paving } from '../../art/enclave/ground.ts';
import { Pix } from '../../art/pix.ts';
import { BAY, bayAt, EDGE, LOT } from './lot.ts';

/** The ground is drawn half as deep as it is, like the cars on it. */
export const FLAT = 0.5;
export const SHEET = { w: LOT.w, h: LOT.h * FLAT } as const;
const [TAR, LINE] = ['#4b4a55', '#e6dcc4'];

function bay(p: Pix, index: number): void {
  const [x, y, w, h] = bayAt(index);
  const [top, high] = [y * FLAT, h * FLAT];
  p.rect(x, top, 1, high, LINE, 0.9);
  p.rect(x + w, top, 1, high, LINE, 0.9);
  const back = index < BAY.aRow ? top : top + high - 1;
  p.rect(x, back, w, 1, LINE, 0.9);
  p.rect(x + 9, index < BAY.aRow ? top + 2 : top + high - 4, w - 17, 2, '#b9ae9a');
}

/** The hotel's side door, with a carpet that has seen better feet than anybody's. */
function porch(p: Pix): void {
  const { left } = EDGE;
  p.rect(0, 0, left - 16, SHEET.h, '#e8d6ae');
  p.rect(left - 18, 0, 2, SHEET.h, '#b99f6c');
  p.rect(left - 16, 118, 14, 64, '#8f2547');
  p.rect(left - 16, 118, 14, 2, '#d9a441');
  p.rect(left - 16, 180, 14, 2, '#d9a441');
  p.box(0, 122, left - 18, 56, '#3a2a30', '#6d4a3a', '#1d1719');
  p.rect(8, 128, 26, 46, '#e9b765', 0.55);
}

/** Tar, sixteen bays, and hedges high enough that nobody on the terrace has to see a car. */
export function paintLot(): Pix {
  const p = new Pix(SHEET.w, SHEET.h);
  const { left, right, top, bottom } = EDGE;
  paving(p, 0, 0, SHEET.w, SHEET.h);
  p.rect(left, top * FLAT, right - left, (bottom - top) * FLAT, TAR);
  p.specks(left, top * FLAT, right - left, (bottom - top) * FLAT, ['#54535f', '#403f4a'], 2600, 11);
  for (let x = left + 12; x < right - 16; x += 34) p.rect(x, 149, 16, 1, '#d9d2bf', 0.55);
  for (let i = 0; i < BAY.aRow * 2; i++) bay(p, i);
  hedge(p, left - 2, 30, right - left + 4, 24);
  hedge(p, left - 2, bottom * FLAT + 4, right - left + 4, 16);
  hedge(p, right + 4, 30, 14, 232);
  porch(p);
  for (const y of [92, 222]) topiary(p, 'ball', left - 8, y);
  return p;
}
