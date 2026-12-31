import type { Pix, Sprite } from '../pix.ts';

const LINE = 24;
const INK = '#3a2430';

/** The tiny font has no punctuation, and people have opinions. */
const MARKS: Record<string, ReadonlyArray<readonly [x: number, y: number, h: number]>> = {
  '.': [[0, 4, 1]], ',': [[0, 4, 2]], '!': [[0, 0, 3], [0, 4, 1]], '’': [[0, 0, 2]], '-': [[0, 2, 1], [1, 2, 1]],
  '?': [[0, 0, 1], [1, 0, 1], [2, 1, 1], [1, 2, 1], [1, 4, 1]],
};

function write(p: Pix, x: number, y: number, words: string): void {
  p.text(x, y, words, INK);
  for (const [i, char] of [...words].entries()) for (const [dx, dy, h] of MARKS[char] ?? []) p.rect(x + i * 4 + dx, y + dy, 1, h, INK);
}

export function wrap(words: string): string[] {
  const lines = [''];
  for (const word of words.toUpperCase().split(' ')) {
    if (lines[0] && (lines.at(-1)! + ' ' + word).length > LINE) lines.push(word);
    else lines[lines.length - 1] = (lines.at(-1)! + ' ' + word).trim();
  }
  return lines;
}

/** Something overheard, drawn as small as it was said. */
export function bubble(words: string): Sprite {
  const lines = wrap(words);
  const w = Math.max(...lines.map(({ length }) => length)) * 4 + 7;
  const h = lines.length * 7 + 5;
  return {
    w, h: h + 4,
    draw: (p) => {
      p.rect(1, 0, w - 2, h, INK);
      p.rect(0, 1, w, h - 2, INK);
      p.rect(1, 1, w - 2, h - 2, '#fff6e2');
      const middle = Math.round(w / 2);
      for (let i = 0; i < 3; i++) p.rect(middle - 3 + i, h - 1 + i, 7 - i * 2, 1, INK);
      for (let i = 0; i < 2; i++) p.rect(middle - 2 + i, h - 1 + i, 5 - i * 2, 1, '#fff6e2');
      for (const [i, line] of lines.entries()) write(p, 4, 3 + i * 7, line);
    },
  };
}
