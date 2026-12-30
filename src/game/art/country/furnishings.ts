import type { Rect } from '../../map.ts';
import { INK } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';

const WOOD = ['#8d6244', '#c79a6c', '#5f3f2a'] as const;
const PINE = ['#a5733f', '#d9ae78', '#6b4a2c'] as const;

/** What he would walk into, in the stage's own pixels. */
export const SOLID: readonly Rect[] = [[196, 194, 44, 16], [452, 204, 46, 12], [246, 142, 12, 12]];

function curtains(p: Pix): void {
  p.rect(200, 82, 48, 2, WOOD[2]);
  for (const x of [201, 239]) {
    p.rect(x, 84, 8, 34, '#c9603f');
    for (const fold of [2, 5]) p.rect(x + fold, 84, 1, 34, '#9c4530');
    p.rect(x, 114, 8, 2, '#f0c04a');
  }
}

/** Dinner for one, laid for two. */
function table(p: Pix): void {
  p.oval(218, 216, 32, 6, INK, 0.25);
  for (const x of [184, 242]) {
    p.box(x, 186, 11, 3, ...WOOD);
    p.rect(x + 1, 189, 2, 12, WOOD[0]);
    p.rect(x + 8, 189, 2, 12, WOOD[0]);
    p.box(x, 199, 11, 5, '#c9a060', '#e6c88a', '#8a6a3a');
    p.rect(x + 1, 204, 2, 9, WOOD[2]);
    p.rect(x + 8, 204, 2, 9, WOOD[2]);
  }
  for (const x of [199, 234]) p.rect(x, 208, 3, 9, PINE[2]);
  p.box(196, 194, 44, 14, ...PINE);
  p.rect(196, 204, 44, 4, PINE[2]);
  p.rect(211, 194, 14, 10, '#e8e0cc');
  for (const x of [203, 233]) {
    p.oval(x, 199, 5, 3, '#c4ccd2');
    p.oval(x, 199, 3, 1, '#ffffff');
  }
  p.box(215, 189, 6, 9, '#7fb0a0', '#c0e0d0', '#4a7a6c');
  for (const [x, y, c] of [[215, 185, '#ffd24a'], [218, 182, '#f0a83a'], [221, 186, '#ffd24a']] as const) {
    p.line(218, 189, x, y, '#5c8040');
    p.oval(x, y, 1, 1, c);
  }
}

/** Everything he owned when he came, which still fits. */
function trunk(p: Pix): void {
  p.oval(475, 219, 27, 4, INK, 0.25);
  p.box(452, 200, 46, 17, '#4f7f86', '#86b2b4', '#2f5157');
  p.rect(452, 206, 46, 1, '#2f5157');
  for (const x of [459, 488]) p.rect(x, 200, 3, 17, '#c9a03a');
  p.box(473, 204, 5, 6, '#c9a03a', '#ffe08a', '#8a6a1f');
  p.box(456, 192, 22, 8, '#b85a4a', '#d98672', '#7c342c');
  for (const x of [460, 466, 472]) p.rect(x, 193, 2, 7, '#f0d9a0');
}

function bedside(p: Pix): void {
  p.oval(252, 157, 8, 2, INK, 0.25);
  p.box(246, 146, 12, 10, ...WOOD);
  p.rect(248, 150, 8, 1, WOOD[2]);
  p.box(247, 143, 8, 3, '#8e2f3a', '#c4606a', '#5c1c26');
  p.box(250, 135, 5, 8, '#d9a441', '#fff2c0', '#8a6a1f');
}

/** Mud stays by the door. That is the whole of the house rules. */
function doorway(p: Pix): void {
  p.box(320, 224, 40, 10, '#b98a52', '#d9b27a', '#7d5a30');
  for (let x = 323; x < 358; x += 4) p.rect(x, 226, 2, 6, '#9c7040');
  for (const x of [366, 373]) {
    p.box(x, 220, 5, 10, '#3f6b4a', '#6d9a72', '#24422e');
    p.rect(x - 1, 228, 7, 3, '#24422e');
    p.rect(x, 227, 3, 1, '#a58a5e');
  }
  p.line(306, 208, 311, 230, '#c9a060');
  for (let i = 0; i < 7; i++) p.line(311, 224, 307 + i, 233, i % 2 ? '#d9b45a' : '#a8843a');
}

/** Corners are darker, and floors know where people walk. */
function wear(p: Pix): void {
  for (let i = 0; i < 5; i++) {
    p.rect(168, 138, 3 + i * 3, 98, INK, 0.05);
    p.rect(509 - i * 3, 138, 3 + i * 3, 98, INK, 0.05);
    p.rect(168, 138, 344, 3 + i * 2, INK, 0.05);
  }
  p.oval(340, 214, 26, 20, '#e0b27c', 0.12);
}

/** The room before anything has happened in it, and before anybody else has cooked in it. */
export function furnish(p: Pix): void {
  wear(p);
  curtains(p);
  bedside(p);
  table(p);
  trunk(p);
  doorway(p);
}
