import { LANE_NINE } from '../minigames/cricket/players.ts';
import type { Kit } from './cricket/figure.ts';
import { bubble } from './landmarks/bubble.ts';
import { sprite as folk, type Folk } from './landmarks/folk.ts';
import type { Pix, Sprite } from './pix.ts';

/** Shown on the slate until somebody has scored. */
const NOBODY = '0';

/** The same people as in the match, at the size of the street. */
const small = ({ shirt, pants, skin, longHair, glasses, beard, cap, wear, tall = 1 }: Kit): Folk =>
  ({ top: shirt, low: pants, skin, longHair, glasses, beard, cap, kid: tall < 0.8, wear: wear === 'shorts' ? 'shorts' : 'trousers' });

/** Handle first. `tip` is where the other end is. */
function bat(p: Pix, [x, y]: readonly [number, number], tip: readonly [number, number]): void {
  const [mx, my] = [x + (tip[0] - x) * 0.35, y + (tip[1] - y) * 0.35];
  p.line(x, y, mx, my, '#3a3335');
  for (const [dx, color] of [[0, '#e6c48a'], [1, '#c99a5e']] as const) p.line(mx + dx, my, tip[0] + dx, tip[1], color);
}

/** Resting on the ground, lifted, and after the shot. He faces left. */
const bats: Sprite = {
  w: 18, h: 20, frames: 3, outline: true,
  draw: (p, frame) => bat(p, frame === 1 ? [8, 9] : [7, 8], ([[4, 18], [14, 1], [1, 6]] as const)[frame]),
};

const ball: Sprite = {
  w: 4, h: 4,
  draw: (p) => {
    p.rect(1, 0, 2, 4, '#8f1f1a');
    p.rect(0, 1, 4, 2, '#8f1f1a');
    p.rect(1, 1, 2, 2, '#e2362c');
    p.dot(1, 1, '#ff9a7a');
  },
};

/** A school slate on a nail, with the most he ever made in two overs. */
export function slate(best: number): Sprite {
  const text = best ? String(best) : NOBODY;
  return {
    w: 26, h: 21, outline: true,
    draw: (p) => {
      p.line(6, 5, 13, 1, '#6b4a34');
      p.line(13, 1, 20, 5, '#6b4a34');
      p.box(1, 5, 24, 15, '#2b3a35', '#a26a42', '#6b4327');
      p.text(5, 7, 'BEST', '#a9b8b0');
      p.text(13 - text.length * 2, 13, text, '#ffe27a');
    },
  };
}

/** What they shout while they play. Drawn beforehand, like all small talk on the street. */
export const CALLS = {
  hit: ['Run! Run!', 'Shot!', 'Catch it!', 'Mine! Yours!'],
  miss: ['Good ball.', 'Bat straight!', 'So close.', 'That was wide.'],
  pitch: ['Off the pitch, please!', 'We are playing here!'],
  ball: ['Ball, please!', 'Throw it here!'],
} as const;
export type CallId = keyof typeof CALLS;

const players = Object.fromEntries(LANE_NINE.slice(1).map(({ name, kit }) => [name, folk(small(kit))]));
const calls = Object.fromEntries(Object.values(CALLS).flat().map(words => [words, bubble(words)]));

/** Everybody and everything in the evening game. */
export const evening: Record<string, Sprite> = { ...players, ...calls, bats, ball };
