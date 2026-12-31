import { Pix } from '../pix.ts';
import { write } from '../handwriting.ts';

/** A strip of wall beside the board on which some machines have something to show. */
export const STRIP = { x: 262, y: 92, w: 250, h: 58 } as const;

const strip = (): Pix => new Pix(STRIP.w, STRIP.h);

/** Three hills in one line, and somebody very small climbing them. */
export function road(heightAt: (at: number) => number, length: number, at: number, gear: string, ink: string): Pix {
  const p = strip();
  const y = (x: number): number => Math.round(STRIP.h - 8 - 34 * heightAt(x / (STRIP.w - 20) * length));
  for (let x = 0; x < STRIP.w - 20; x++) {
    const top = y(x);
    const past = x / (STRIP.w - 20) * length < at;
    for (let j = Math.min(top, y(x + 1)); j <= Math.max(top, y(x + 1)); j++) p.dot(8 + x, j, ink, past ? 1 : 0.5);
    if (x % 6 === 0) p.rect(8 + x, STRIP.h - 3, 3, 1, ink, 0.4);
  }
  const x = Math.min(STRIP.w - 21, Math.round(at / length * (STRIP.w - 20)));
  p.oval(8 + x - 3, y(x) - 3, 2, 2, '#ff8a4a');
  p.oval(8 + x + 3, y(x) - 3, 2, 2, '#ff8a4a');
  p.rect(7 + x, y(x) - 9, 3, 5, '#ff8a4a');
  p.rect(8 + x, y(x) - 12, 3, 3, '#ff8a4a');
  write(p, STRIP.w - 60, 2, gear, ink);
  return p;
}

/** His boat, and the one he rowed last time. */
export function boats(mine: number, ghost: number, goal: number, ink: string): Pix {
  const p = strip();
  const lane = (y: number, metres: number, color: string, alpha: number, words: string): void => {
    const x = 6 + Math.round(Math.min(1, metres / goal) * (STRIP.w - 40));
    for (let i = 0; i < STRIP.w - 8; i += 5) p.rect(4 + i, y + 6 + (i % 2), 3, 1, ink, 0.4);
    p.rect(x, y + 2, 26, 3, color, alpha);
    p.rect(x + 2, y + 5, 22, 1, color, alpha);
    p.rect(x + 11, y - 3, 3, 5, color, alpha);
    p.line(x + 9, y + 7, x + 15, y - 1, color, alpha);
    write(p, x + 30 > STRIP.w - 40 ? x - 34 : x + 31, y - 1, words, ink, 0.8);
  };
  lane(12, mine, '#ff8a4a', 1, 'you');
  lane(36, ghost, ink, 0.6, 'last time');
  return p;
}

/** A television that shows somebody running faster than anybody needs to. */
export function television(time: number): Pix {
  const p = strip();
  const [x, y, w, h] = [128, 2, 78, 46];
  p.rect(x - 3, y - 2, w + 6, h + 5, '#1d1719');
  p.rect(x, y, w, h, '#4f8f5a');
  p.rect(x, y, w, 16, '#8cc6e4');
  for (let i = 0; i < 9; i++) {
    const bush = ((i * 23 - Math.floor(time * 40)) % w + w) % w;
    p.rect(x + bush, y + 13, Math.min(9, w - bush), 4, '#3a6a48');
  }
  p.rect(x, y + 30, w, 9, '#c4714a');
  for (let i = 0; i < 5; i++) {
    const dash = ((i * 19 - Math.floor(time * 90)) % w + w) % w;
    p.rect(x + dash, y + 34, Math.min(7, w - dash), 1, '#f2ece4');
  }
  const step = Math.floor(time * 11) % 2;
  const at = x + 38 + Math.round(Math.sin(time) * 6);
  p.rect(at, y + 14, 4, 4, '#3a2520');
  p.rect(at, y + 18, 4, 8, '#ffcf3a');
  p.rect(at - 1 - step, y + 26, 2, 6, '#3a2520');
  p.rect(at + 3 + step, y + 26, 2, 6 - step * 2, '#3a2520');
  p.rect(x, y + h - 7, w, 7, '#b02a30');
  p.text(x + 3, y + h - 6, 'LIVE  STILL RUNNING', '#ffffff');
  return p;
}
