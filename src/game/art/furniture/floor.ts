import { INK } from '../gali/masonry.ts';
import type { Pix, Sprite, SpriteSet } from '../pix.ts';

// --- Bed ---

/** Cover, its lit side, its edge, and what is printed on it. */
const SHEETS = {
  elephants: { cloth: '#3f8f8a', light: '#66b8ae', dark: '#2a625f', print: (p: Pix) => {
    for (const [x, y] of [[3, 15], [9, 18], [4, 22], [10, 25]]) {
      p.rect(x, y, 3, 2, '#f2d49a');
      p.dot(x + 3, y + 1, '#f2d49a');
    }
  } },
  check: { cloth: '#d9553f', light: '#ef8a70', dark: '#8f3028', print: (p: Pix) => {
    for (let y = 13; y < 27; y += 2) p.rect(2, y, 14, 1, '#f6e9d2', 0.55);
    for (let x = 3; x < 16; x += 3) p.rect(x, 12, 1, 15, '#f6e9d2', 0.55);
  } },
  plain: { cloth: '#7c86a8', light: '#a3acc8', dark: '#4d5675', print: (p: Pix) => p.rect(2, 20, 14, 2, '#e6dcc4') },
} as const;
export type SheetId = keyof typeof SHEETS;

function cover(p: Pix, id: SheetId, sleeping: boolean): void {
  const { cloth, light, dark, print } = SHEETS[id];
  p.rect(2, 12, 14, 15, cloth);
  p.rect(2, 12, 14, 1, light);
  print(p);
  p.rect(15, 13, 1, 14, dark, 0.7);
  p.rect(2, 26, 14, 1, dark);
  if (sleeping) p.rect(5, 14, 8, 11, '#ffffff', 0.12);
}

/** A wooden bed with foam as deep as a promise. `old` is his string cot under a new sheet. */
export function bedOf(sheet: SheetId | null, old: Sprite | null): Sprite {
  return {
    w: 18, h: 32, frames: 2, outline: true,
    draw: (p, frame) => {
      if (old) {
        old.draw(p, frame);
        if (sheet) cover(p, sheet, frame === 1);
        return;
      }
      p.box(1, 1, 16, 5, '#8f5834', '#c88a56', '#5a3420');
      p.rect(3, 2, 12, 2, '#a56a40');
      p.rect(1, 6, 16, 21, '#efe8d8');
      p.rect(1, 6, 1, 21, '#ffffff');
      p.rect(16, 6, 1, 21, '#c4b9a2');
      p.box(4, 5, 10, 6, '#f8f4ea', '#ffffff', '#c4b9a2');
      cover(p, sheet ?? 'plain', frame === 1);
      p.box(1, 27, 16, 4, '#8f5834', '#c88a56', '#5a3420');
    },
  };
}

// --- The desk ---

export interface Desktop { desk: boolean; pc: boolean; lamp: boolean }

/** His old table, or one with a drawer. */
function table(p: Pix, desk: boolean): void {
  p.oval(19, 28, 17, 2, INK, 0.38);
  if (!desk) {
    for (const x of [3, 32]) p.box(x, 17, 3, 11, '#754431', '#bc8652', INK);
    p.box(3, 18, 32, 6, '#753e2b', '#af7549', INK);
    p.box(1, 12, 36, 8, '#bf8051', '#ffda94', '#482838');
    return;
  }
  p.box(3, 18, 32, 10, '#6b3a26', '#a5653f', INK);
  p.rect(13, 20, 11, 8, '#2a1c1a');
  for (const [x, y] of [[4, 19], [4, 23], [25, 19], [25, 23]]) {
    p.box(x, y, 9, 4, '#a5653f', '#d2935c', '#4a2a1e');
    p.rect(x + 3, y + 2, 3, 1, '#f0cf7a');
  }
  p.box(0, 12, 38, 7, '#b9743f', '#f2b572', '#5a3020');
  p.rect(2, 14, 34, 1, '#d08c50', 0.7);
}

function laptop(p: Pix): void {
  p.rect(9, 4, 18, 11, INK);
  p.rect(10, 5, 16, 9, '#18546a');
  p.rect(11, 6, 3, 7, '#438598');
  for (let i = 0; i < 3; i++) p.rect(15 + i, 7 + i * 2, 8 - i * 2, 1, i === 1 ? '#ffca6f' : '#b0ffee');
  p.box(8, 15, 20, 4, '#b4c1bd', '#f8edcf', INK);
  p.rect(11, 16, 14, 1, '#474356');
}

/** Raju has put lights inside it. There was no reason. */
function computer(p: Pix): void {
  p.box(5, 0, 21, 13, '#26262e', '#4a4a58', INK);
  p.rect(6, 1, 19, 10, '#123a52');
  p.rect(7, 2, 5, 8, '#1f6f86');
  for (const [y, w, c] of [[3, 9, '#b0ffee'], [5, 6, '#ffca6f'], [7, 10, '#b0ffee'], [9, 4, '#ff9ad0']] as const) p.rect(13, y, w, 1, c);
  p.rect(14, 13, 3, 2, '#1d1719');
  p.box(7, 15, 17, 3, '#33333c', '#6a6a78', INK);
  for (let x = 8; x < 23; x += 2) p.dot(x, 16, '#a9b0c0');
  p.oval(26, 16, 1, 1, '#c9ccd6');
  p.box(29, 4, 7, 13, '#26262e', '#4a4a58', INK);
  p.rect(30, 6, 5, 6, '#43206a');
  p.rect(31, 7, 3, 3, '#e05ad0');
  p.dot(32, 8, '#fff0ff');
  p.dot(31, 14, '#6ff0a0');
}

/** Four books and the mug that holds one pen. They go wherever the machine is not. */
function clutter(p: Pix, pc: boolean): void {
  if (!pc) for (const [i, color] of ['#6f3435', '#276968', '#ce8438'].entries()) p.box(28 + i % 2, 14 - i * 2, 8, 3, '#fff1cf', color, color);
  p.box(1, 10, 4, 5, '#ffdd89', '#fff1cf', '#ad512d');
  p.line(3, 9, 2, 6, '#fff1cf');
}

/** Stands behind the machine and looks over it. */
function lampOn(p: Pix, x: number): void {
  p.rect(x - 1, 12, 5, 2, '#a8332a');
  p.line(x + 1, 12, x - 1, 7, '#c9ccd0');
  p.line(x - 1, 7, x + 1, 3, '#c9ccd0');
  p.rect(x + 1, 1, 5, 3, '#cf4438');
  p.rect(x + 1, 1, 5, 1, '#f08a70');
  p.rect(x + 2, 4, 4, 1, '#fff2b8');
}

export function desktop({ desk, pc, lamp }: Desktop): Sprite {
  return {
    w: 38, h: 32,
    draw: (p) => {
      table(p, desk);
      if (lamp) lampOn(p, pc ? 1 : 3);
      if (pc) computer(p);
      else laptop(p);
      if (!lamp) clutter(p, pc);
    },
  };
}

/** Each by itself, for the shop and for falling out of a box. */
export const deskThings: SpriteSet = {
  pc: { w: 38, h: 19, draw: computer },
  lamp: { w: 12, h: 16, outline: true, draw: p => lampOn(p, 3) },
};
