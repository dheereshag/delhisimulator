import { STAGES } from '../../places.ts';
import { mix } from '../figure/solid.ts';
import { INK, label } from '../landmarks/kit.ts';
import { Pix, type Sprite } from '../pix.ts';

const [LEFT, TOP, W, H] = STAGES.cabin.rect;
export const CABIN = { w: W, h: H, left: 226, right: 414 } as const;
export const inPlane = <T extends { x: number; y: number }>(at: T): T => ({ ...at, x: LEFT + at.x, y: TOP + at.y });

/** Feet of every row, the ones in front last, because everybody looks towards us. */
export const ROWS = [58, 100, 142, 184, 226, 268] as const;
export const COLUMNS = { A: 251, B: 273, C: 295, D: 345, E: 367, F: 389 } as const;
export type Column = keyof typeof COLUMNS;
/** Row 14 of a plane in which everything happens in row 14. */
export const HIS_ROW = 142;
export const AISLE = 320;

const SHELL = ['#f0eee6', '#ffffff', '#b8bcc0'] as const;
const CARPET = ['#33485a', '#3d5468'] as const;

/** One wing with an engine, the front edge towards us. */
function wing(p: Pix, side: -1 | 1): void {
  const root = side < 0 ? CABIN.left : CABIN.right;
  for (let i = 0; i < 226; i++) {
    const x = side < 0 ? root - 1 - i : root + i;
    const front = 226 - i * 0.42;
    const back = 116 + i * 0.03;
    p.rect(x, back, 1, front - back, '#cfd4d6');
    p.rect(x, front - 5, 1, 5, '#f4f6f6');
    p.rect(x, back, 1, 4, '#9aa3a8');
    if (i % 44 === 43) p.rect(x, back + 3, 1, front - back - 9, '#b0b8bc');
    p.rect(x, back + 24, 1, 1, '#a9b1b5');
  }
  const engine = side < 0 ? root - 104 : root + 68;
  p.rect(engine, 172, 36, 44, '#e4e7e6');
  p.rect(engine + 2, 170, 32, 50, '#f4f6f4');
  p.rect(engine + (side < 0 ? 28 : 2), 172, 6, 46, '#b9c0c2');
  p.oval(engine + 18, 219, 16, 5, '#3a4048');
  p.oval(engine + 18, 219, 5, 2, '#8d959a');
  p.rect(engine + 4, 186, 28, 6, '#1f6b57');
}

function shell(p: Pix): void {
  const { left, right } = CABIN;
  for (let y = 0; y < H; y++) {
    p.rect(left - 8, y, 8, 1, mix(SHELL[2], SHELL[0], 0.6));
    p.rect(left - 8, y, 2, 1, SHELL[1]);
    p.rect(left - 1, y, 3, 1, '#8d959a');
    p.rect(right, y, 8, 1, mix(SHELL[2], SHELL[0], 0.3));
    p.rect(right + 6, y, 2, 1, SHELL[2]);
    p.rect(right - 2, y, 3, 1, '#8d959a');
  }
  p.rect(left + 2, 0, right - left - 4, H, CARPET[0]);
  for (let y = 0; y < H; y += 6) for (let x = left + 4 + (y / 6 % 2) * 4; x < right - 4; x += 8) p.rect(x, y, 3, 2, CARPET[1]);
  p.rect(AISLE - 12, 0, 24, H, '#2a3c4c');
  for (let y = 4; y < H; y += 14) for (const x of [AISLE - 12, AISLE + 11]) p.rect(x, y, 1, 3, '#ffe2a0');
  for (const y of ROWS) for (const x of [left - 7, right + 1]) {
    p.rect(x, y - 24, 6, 11, '#5d6a74');
    p.rect(x + 1, y - 23, 4, 9, '#bfe0f0');
    p.rect(x + 1, y - 23, 4, 3, '#ffffff');
  }
}

/** The plane without its roof, wings included. Everything beside it is sky. */
export function paintCabin(): Pix {
  const p = new Pix(W, H);
  wing(p, -1);
  wing(p, 1);
  shell(p);
  for (const [i, y] of ROWS.entries()) label(p, AISLE + 0.5, y - 20, String(16 - i), '#7f95a5');
  return p;
}

function seat(p: Pix): void {
  p.rect(1, 0, 19, 24, '#1f4a5c');
  p.rect(1, 0, 19, 1, '#5f93a5');
  p.rect(2, 1, 17, 6, '#e9e6dc');
  p.rect(2, 6, 17, 1, '#b9b5a6');
  p.rect(5, 3, 11, 1, '#1f6b57');
  p.rect(1, 20, 19, 5, '#2b6076');
  p.rect(1, 20, 19, 1, '#5f93a5');
  p.rect(0, 14, 2, 8, '#454c54');
  p.rect(19, 14, 2, 8, '#454c54');
  p.rect(0, 13, 2, 1, '#8d959a');
  p.rect(19, 13, 2, 1, '#8d959a');
}

const table: Sprite = {
  w: 20, h: 8,
  draw: p => {
    p.rect(0, 0, 20, 6, '#dcdad2');
    p.rect(0, 0, 20, 1, '#ffffff');
    p.rect(0, 5, 20, 2, '#a5a294');
  },
};

/** Tea with a colour that no tea has on the ground. */
const cup = (full: boolean): Sprite => ({
  w: 24, h: 24, outline: true,
  draw: p => {
    p.rect(4, 6, 14, 15, '#f6f3e8');
    p.rect(4, 6, 3, 15, '#ffffff');
    p.rect(15, 6, 3, 15, '#c9c5b6');
    p.rect(5, 20, 12, 2, '#c9c5b6');
    p.rect(18, 9, 4, 2, '#e2ded0');
    p.rect(20, 10, 2, 6, '#e2ded0');
    p.rect(18, 15, 4, 2, '#e2ded0');
    p.rect(6, 7, 10, 3, full ? '#b06a34' : '#c9c5b6');
    if (full) p.rect(7, 7, 6, 1, '#d8955a');
    p.rect(7, 14, 8, 2, '#1f6b57');
  },
});

/** The trolley that always arrives when somebody has to get out. */
const cart: Sprite = {
  w: 22, h: 30, outline: true,
  draw: p => {
    p.rect(1, 8, 20, 20, '#aeb6ba');
    p.rect(1, 8, 20, 2, '#dfe5e6');
    p.rect(3, 13, 16, 6, '#8d959a');
    p.rect(3, 21, 16, 5, '#8d959a');
    p.rect(3, 2, 4, 6, '#c43c33');
    p.rect(9, 3, 4, 5, '#f6f3e8');
    p.rect(15, 1, 3, 7, '#4a7a5a');
  },
};

const bin: Sprite = {
  w: 74, h: 20,
  draw: p => {
    p.rect(0, 0, 74, 20, INK);
    p.rect(1, 1, 72, 18, '#dcdad2');
    p.rect(3, 4, 68, 13, '#3a444c');
    for (const [x, w, color] of [[5, 16, '#7a4a34'], [23, 9, '#4a5a6a'], [54, 15, '#c43c33']] as const) p.box(x, 7, w, 10, color, mix(color, '#ffffff', 0.4), INK);
  },
};

export const cabinSprites: Record<string, Sprite> = {
  seat: { w: 21, h: 25, draw: seat }, table, cart, bin, 'cup-full': cup(true), 'cup-empty': cup(false),
};
