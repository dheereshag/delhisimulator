import { write, writtenWidth } from '../../game/art/handwriting.ts';
import { Pix } from '../../game/art/pix.ts';
import { el } from '../dom.ts';
import { named } from '../name.ts';

/** Height of a line with its tails, and the gap to the next one. */
const LINE = 7;
const GAP = 3;

export interface Pen { color: string; /** Screen pixels to one of the pen’s. The street is drawn at three. */ size?: number; /** Widest a line may be, on the screen. */ width?: number }

function lines(words: string, width: number): string[] {
  const out: string[] = [];
  for (const word of words.split(' ')) {
    const longer = out.length ? `${out.at(-1)} ${word}` : word;
    if (out.length && writtenWidth(longer) <= width) out[out.length - 1] = longer;
    else out.push(word);
  }
  return out;
}

/** The same handwriting that is on every wall and slate in the game, for paper that opens over it. */
export function hand(text: string, { color, size = 3, width = 9999 }: Pen, className = ''): HTMLElement {
  const words = named(text);
  const rows = lines(words, Math.floor(width / size));
  const pix = new Pix(Math.max(1, ...rows.map(writtenWidth)), rows.length * (LINE + GAP) - GAP);
  rows.forEach((row, i) => write(pix, 0, i * (LINE + GAP), row, color));
  const canvas = el('canvas', 'gym-hand');
  [canvas.width, canvas.height] = [pix.w, pix.h];
  canvas.style.width = `${pix.w * size}px`;
  canvas.getContext('2d')!.putImageData(new ImageData(pix.data, pix.w, pix.h), 0, 0);
  canvas.setAttribute('aria-hidden', 'true');
  return el('span', `gym-written ${className}`, canvas, el('span', 'sr-only', text));
}
