import { board, INK, label } from '../../art/landmarks/kit.ts';
import { Pix } from '../../art/pix.ts';

const GREEN = { base: '#5f8f78', light: '#86b49c', dark: '#3f6a58' } as const;
const CREAM = { base: '#ddd3b0', dark: '#bdb18a' } as const;
export const WOOD = { base: '#8a5a3a', light: '#b07a50', dark: '#5f3a24' } as const;

/** The wall of the Permit House from close by, down to a desk that begins at `edge`. */
export function office(w: number, h: number, edge: number): Pix {
  const p = new Pix(w, h);
  const rail = Math.round(edge * 0.42);
  p.rect(0, 0, w, rail, CREAM.base);
  p.specks(0, 0, w, rail, ['#efe7ca', CREAM.dark], Math.round(w * rail / 60), 4, 0.5);
  for (const [x, long] of [[w * 0.12, 40], [w * 0.55, 26], [w * 0.86, 52]]) p.rect(x, 0, 9, long, CREAM.dark, 0.5);
  if (rail > 54) notices(p, w);
  p.rect(0, rail, w, edge - rail, GREEN.base);
  p.rect(0, rail, w, 3, GREEN.dark);
  p.rect(0, rail + 3, w, 1, GREEN.light);
  p.rect(0, edge, w, h - edge, WOOD.base);
  p.rect(0, edge, w, 2, WOOD.light);
  for (let y = edge + 9; y < h; y += 11) for (let x = (y * 7) % 40; x < w; x += 70) p.rect(x, y, 34 + (x * 3) % 20, 1, WOOD.dark, 0.35);
  for (let i = 0; i < 6; i++) p.rect(0, edge + 2 + i, w, 1, INK, 0.2 - i * 0.03);
  return p;
}

/** A clock that is right, and a sentence that is not. */
function notices(p: Pix, w: number): void {
  const x = Math.round(w * 0.3);
  p.oval(x, 26, 15, 15, INK);
  p.oval(x, 26, 13, 13, '#f7f0d8');
  for (const [dx, dy] of [[0, -11], [10, 0], [0, 10], [-11, 0]]) p.rect(x + dx, 26 + dy, 2, 2, INK);
  p.line(x, 26, x + 6, 21, INK);
  p.line(x, 26, x - 2, 17, '#a8322b');
  board(p, Math.round(w * 0.62), 14, 74, 24, '#f7f0d8', '', INK);
  label(p, Math.round(w * 0.62) + 37, 18, 'YOUR TIME', '#a8322b');
  label(p, Math.round(w * 0.62) + 37, 27, 'IS PRECIOUS', '#2b2b38');
}

/** Stacks of what everybody else is waiting for. */
export function stack(p: Pix, x: number, floor: number, count: number, wide = 44): void {
  for (let i = 0; i < count; i++) {
    const [left, color] = [x + (i * 5) % 6, ['#c9a76a', '#d8bd88', '#b58f52', '#cf8f7a'][i % 4]];
    p.rect(left, floor - (i + 1) * 5, wide - (i * 7) % 8, 5, INK);
    p.rect(left + 1, floor - (i + 1) * 5 + 1, wide - 2 - (i * 7) % 8, 3, color);
    p.rect(left + 9 + (i * 11) % 17, floor - (i + 1) * 5 + 1, 2, 3, '#a8322b');
  }
}

export const keycap = (letter: string, bright: boolean): Pix => {
  const wide = letter.length * 4 + 11;
  const p = new Pix(wide, 15);
  p.rect(0, 0, wide, 15, INK);
  p.rect(1, 1, wide - 2, 11, bright ? '#ffd24a' : '#efe7d4');
  p.rect(1, 12, wide - 2, 2, bright ? '#b5842a' : '#b9ab90');
  p.text(6, 4, letter, INK);
  return p;
};
