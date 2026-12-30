import { Pix } from '../pix.ts';
import { write, writtenWidth } from '../handwriting.ts';
import type { Board } from './sets.ts';

/** Digits as large as they are important. */
export function figures(p: Pix, x: number, y: number, words: string, size: number, color: string): number {
  const small = new Pix(words.length * 4, 5);
  small.text(0, 0, words, color);
  for (let i = 0; i < small.w * 5; i++) if (small.data[i * 4 + 3]) p.rect(x + (i % small.w) * size, y + Math.floor(i / small.w) * size, size, size, color);
  return words.length * 4 * size;
}

/** Pixels a stroke leans over, by how the lift was. Whoever holds the chalk writes down what he saw. */
const leanOf = (clean: number): number => clean >= 0.72 ? 0 : clean >= 0.45 ? 2 : 4;

/** Four strokes and one across, the way everybody has always counted. A crooked lift is a crooked stroke. */
export function tally(p: Pix, x: number, y: number, strokes: readonly number[], color: string, wide: number): void {
  for (const [i, clean] of strokes.entries()) {
    const lean = leanOf(clean);
    const [group, k] = [Math.floor(i / 5), i % 5];
    const left = x + (group * 17) % (wide - 14);
    const top = y + Math.floor(group * 17 / (wide - 14)) * 13;
    if (k < 4) p.line(left + k * 3 + (lean >> 1), top + (k % 2) + lean, left + k * 3 - (lean >> 1), top + 9, color);
    else p.line(left - 2, top + 8 - lean, left + 11, top + 1 + lean, color);
  }
}

export interface Score {
  /** The large number and what it is. */
  big: string;
  unit: string;
  /** A number once there are too many for strokes, and how clean each stroke was. */
  count: number;
  strokes: readonly number[];
  goal: number;
  /** His best, and anything else worth chalk. */
  below: string;
}

/** What is written on the board while he works. */
export function paintScore(board: Board, { big, unit, count, strokes, goal, below }: Score): Pix {
  const p = new Pix(board.w, board.h);
  const size = big.length > 3 ? 3 : 5;
  const end = figures(p, 5, 8 + (5 - size) * 3, big, size, board.ink);
  write(p, 5 + end, 8 + size * 5 - 5, unit, board.ink);
  if (goal <= 12) {
    tally(p, 6, 41, Array.from({ length: goal }, () => 1), board.faint, board.w - 8);
    tally(p, 6, 41, strokes, board.ink, board.w - 8);
  } else {
    const wide = figures(p, 6, 41, String(count), 2, board.ink);
    write(p, 8 + wide, 45, `of ${goal}`, board.faint);
  }
  below.split('\n').forEach((words, i) => write(p, 6, 61 + i * 10, words, board.faint));
  return p;
}

/** Something somebody says, on a scrap of paper. */
export function note(words: string): Pix {
  const lines = wrap(words, 118);
  const wide = Math.max(...lines.map(writtenWidth)) + 12;
  const p = new Pix(wide, lines.length * 10 + 11);
  const tall = lines.length * 10 + 5;
  p.rect(1, 0, wide - 2, tall, '#1d1719');
  p.rect(0, 1, wide, tall - 2, '#1d1719');
  p.rect(1, 1, wide - 2, tall - 2, '#fbf3e1');
  for (let i = 0; i < 5; i++) {
    p.rect(wide - 22, tall - 1 + i, 7 - i, 1, '#1d1719');
    if (i < 4) p.rect(wide - 21, tall - 1 + i, 5 - i, 1, '#fbf3e1');
  }
  lines.forEach((line, i) => write(p, 6, 5 + i * 10, line, '#2a1f24'));
  return p;
}

function wrap(words: string, wide: number): string[] {
  const lines: string[] = [''];
  for (const word of words.split(' ')) {
    const longer = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (writtenWidth(longer) > wide && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}
