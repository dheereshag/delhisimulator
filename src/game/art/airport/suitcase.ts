import { mix } from '../figure/solid.ts';
import { INK, label } from '../landmarks/kit.ts';
import type { Pix, Sprite } from '../pix.ts';
import { CELL } from './things.ts';

/** The floor on which it all happens, and where everything on it is. */
export const FLOOR = { w: 420, h: 250 } as const;
/** Painted beyond the edge on every side, for windows of another shape. */
export const BLEED = 24;
const [WIDE, HIGH] = [FLOOR.w + BLEED * 2, FLOOR.h + BLEED * 2];
export const INSIDE = { case: { x: 154, y: 104 }, cabin: { x: 330, y: 44 } } as const;
export const BODY = { x: 326, y: 124, w: 88, h: 118 } as const;

const LINING = '#8a5a66';
const SHELL = '#2b2d36';

function planks(p: Pix): void {
  p.rect(-BLEED, -BLEED, WIDE, HIGH, '#8d8178');
  for (let y = -BLEED; y < HIGH; y += 24) for (let x = -48 - (y + BLEED) % 48 / 2; x < WIDE; x += 48) {
    p.rect(x, y, 47, 23, (x + y) % 5 ? '#988b80' : '#a09388');
    p.rect(x, y, 47, 1, '#ada094');
  }
  p.specks(-BLEED, -BLEED, WIDE, HIGH, ['#7f746b', '#aa9d92'], 600, 9);
  p.rect(142, 24, 176, 178, '#7a4a3c');
  p.rect(146, 28, 168, 170, '#a86a4a');
  p.rect(149, 31, 162, 164, '#8f4f3c');
  for (let x = 142; x < 318; x += 4) for (const y of [20, 202]) p.rect(x, y, 2, 4, '#d9b88a');
}

function hall(p: Pix): void {
  p.rect(-BLEED, -BLEED, WIDE, HIGH, '#c9c6ba');
  for (let y = -32; y < HIGH; y += 32) for (let x = -32; x < WIDE; x += 32) {
    p.rect(x, y, 31, 31, (x / 32 + y / 32) % 2 ? '#d6d3c7' : '#dedbd0');
    p.rect(x + 3, y + 2, 12, 1, '#efece2');
  }
  p.rect(-BLEED, 226, WIDE, 3, '#e2b63c');
}

/** Ribs, a zip and a lining with a grid that nobody has ever kept to. */
function box(p: Pix, x: number, y: number, cols: number, rows: number, shell: string, lining: string): void {
  const [w, h] = [cols * CELL, rows * CELL];
  p.rect(x - 9, y - 7, w + 18, h + 16, INK);
  p.rect(x - 8, y - 6, w + 16, h + 14, shell);
  p.rect(x - 8, y - 6, w + 16, 1, mix(shell, '#ffffff', 0.4));
  for (let i = x - 6; i < x + w + 7; i += 3) for (const at of [y - 4, y + h + 4]) p.rect(i, at, 1, 2, '#c9a24a');
  p.rect(x - 1, y - 1, w + 2, h + 2, mix(lining, INK, 0.5));
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) p.rect(x + c * CELL, y + r * CELL, CELL - 1, CELL - 1, mix(lining, INK, (r + c) % 2 ? 0.08 : 0.16));
}

/** The other half, leaning against the bed, with her note in the net. */
function lid(p: Pix): void {
  const { x, y } = INSIDE.case;
  p.rect(x - 9, y - 72, 158, 64, INK);
  p.rect(x - 8, y - 71, 156, 62, SHELL);
  p.rect(x - 3, y - 66, 146, 52, LINING);
  for (let i = 0; i < 146; i += 6) for (let j = 26; j < 52; j += 6) p.dot(x - 3 + i + (j % 12 ? 3 : 0), y - 66 + j, '#c08d98');
  p.rect(x - 3, y - 41, 146, 1, '#c08d98');
  p.rect(x + 40, y - 62, 62, 34, '#f1ead6');
  p.rect(x + 40, y - 62, 62, 1, '#ffffff');
  label(p, x + 71, y - 58, 'PICKLE STANDS', '#a8322b');
  for (const [dy, w] of [[-49, 48], [-45, 52], [-41, 40], [-36, 18]] as const) p.rect(x + 45, y + dy, w, 1, '#8c8674');
}

function wardrobe(p: Pix): void {
  const { x, y, w, h } = BODY;
  p.rect(x, y, w, h, INK, 0.14);
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w - 1, y, -1, 1], [x, y + h - 1, 1, -1], [x + w - 1, y + h - 1, -1, -1]] as const) {
    for (let i = 0; i < 8; i++) {
      p.dot(cx + i * dx, cy, '#f7f1de');
      p.dot(cx, cy + i * dy, '#f7f1de');
    }
  }
  label(p, x + w / 2, y + 4, 'WORN', '#f7f1de');
}

export const roomFloor = (public_: boolean, checked: boolean): Sprite => ({
  w: WIDE, h: HIGH,
  draw: p => {
    p.offset(BLEED, BLEED);
    if (public_) hall(p);
    else planks(p);
    if (checked) {
      lid(p);
      box(p, INSIDE.case.x, INSIDE.case.y, 10, 6, SHELL, LINING);
    }
    const { x, y } = INSIDE.cabin;
    p.rect(x + 22, y - 14, 26, 9, '#235f52');
    p.rect(x + 25, y - 11, 20, 6, public_ ? '#d6d3c7' : '#988b80');
    box(p, x, y, 5, 4, '#1f6b57', '#4a7f74');
    label(p, x + 35, y + 70, 'CABIN', '#f2b33d');
    wardrobe(p);
  },
});

/** Shut, more or less. */
export const caseLid: Sprite = {
  w: 162, h: 106, outline: true,
  draw: p => {
    p.box(1, 1, 160, 104, '#363946', '#6a6f80', '#1c1e26');
    for (let i = 0; i < 8; i++) p.rect(14 + i * 18, 6, 6, 92, i % 2 ? '#3f4352' : '#2f323d');
    p.rect(62, 98, 38, 6, INK);
    p.rect(66, 99, 30, 3, '#8a8d9a');
    for (let i = 0; i < 10; i++) p.dot(118 + i, 24 + i * 0.7, '#8a8d9a');
  },
};
