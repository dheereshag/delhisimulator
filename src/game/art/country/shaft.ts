import { chance } from '../gali/masonry.ts';
import type { Pix, Sprite, SpriteSet } from '../pix.ts';
import { BRASS, headPot, pail } from './wells.ts';

/** The well cut open, as he sees it from the rope. */
export const SHAFT = { w: 92, h: 186, left: 20, right: 72, top: 14, bottom: 178, full: 104, dry: 162 } as const;
const { w: W, h: H, left: L, right: R, top: T, bottom: B } = SHAFT;
const MIDDLE = (L + R) / 2;
const HALF = (R - L) / 2;

/** Topsoil, sand, clay and gravel, in the order in which somebody once dug through them. */
const EARTHS = [[14, '#7d5a3c', '#9c7650'], [48, '#a88656', '#c4a272'], [92, '#96603c', '#b27a50'], [138, '#6f5a4a', '#8c7664']] as const;

function earth(p: Pix): void {
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const depth = y + Math.sin(x / 9) * 3;
    const [, base, light] = [...EARTHS].reverse().find(([from]) => depth >= from) ?? EARTHS[0];
    p.dot(x, y, chance(x, y, 5) > 0.86 ? light : base);
  }
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 2 + chance(i, 1) * 9 : R + 8 + chance(i, 1) * 9;
    p.oval(side, 24 + chance(i, 2) * (H - 34), 1 + (i % 3 ? 0 : 1), 1, i % 4 ? '#b9a78c' : '#5f4a3a');
  }
  for (const [x, long] of [[5, 26], [11, 17], [80, 30], [86, 19]] as const) for (let y = 0; y < long; y++) p.dot(x + Math.sin(y / 4 + x) * 2, 12 + y, '#5b3f2c');
}

/** Grass on top, and the sky that everything down there is lit by. */
function surface(p: Pix): void {
  p.rect(1, 1, W - 2, 9, '#cfe0dc');
  p.rect(1, 1, W - 2, 4, '#b4d2d8');
  p.rect(1, 10, W - 2, 3, '#7c9a4c');
  for (let x = 2; x < W - 2; x += 3) p.rect(x, 8 + chance(x, 4) * 2, 1, 3, x % 2 ? '#6b8a40' : '#a3bb62');
}

/** The cut stones on both sides. */
function lining(p: Pix): void {
  for (const x of [L - 7, R]) for (let y = 4; y < B; y += 8) {
    const tone = chance(x, y, 9) > 0.5 ? '#b8ab94' : '#a3977f';
    p.rect(x, y, 7, 8, '#4f473c');
    p.rect(x, y, 6, 7, tone);
    p.rect(x, y, 6, 1, '#d8ccb2');
    p.rect(x + 5, y + 1, 1, 6, '#7f7464');
  }
}

/** Rings of stone going round behind the rope, darker with every ring. */
function backWall(p: Pix): void {
  for (let y = T - 6; y < B; y++) for (let x = L; x < R; x++) {
    const turn = Math.asin((x + 0.5 - MIDDLE) / HALF);
    const course = Math.floor((y + Math.cos(turn) * 3) / 8);
    const inCourse = (y + Math.cos(turn) * 3) % 8;
    const along = (turn + 2) * 4 + course * 0.5;
    const seam = inCourse < 1 || along % 1 < 0.1;
    const stone = chance(Math.floor(along), course, 2);
    p.dot(x, y, seam ? '#4c463c' : stone > 0.7 ? '#b3a78f' : stone > 0.35 ? '#9d917b' : '#8a7f6b');
    p.dot(x, y, '#10181e', Math.min(0.8, Math.abs(turn) ** 2 * 0.22 + (y - T) / (B - T) * 0.78));
    if (!seam && x < MIDDLE - 4 && y < 60) p.dot(x, y, '#ffe9b8', 0.2 * (1 - (y - T) / 50));
  }
}

/** Moss where the water stands after the rains, and a line for every year it did not come. */
function growth(p: Pix): void {
  for (let i = 0; i < 60; i++) {
    const [x, y] = [L + chance(i, 11) * (R - L), 92 + chance(i, 12) * 26];
    p.rect(x, y, 2 + chance(i, 13) * 3, 1, i % 3 ? '#4f6d3c' : '#7c9a4c', 0.75);
  }
  for (const [x, y, way] of [[L, 40, 1], [R - 1, 56, -1], [L, 90, 1]] as const) for (let i = 0; i < 9; i++) {
    p.line(x, y, x + way * (4 + i % 4 * 2), y - 5 + i * 1.4, i % 2 ? '#5f8f42' : '#8cb95a');
  }
  for (const y of [118, 132, 148]) for (let x = L; x < R; x += 2) if (chance(x, y) > 0.35) p.rect(x, y + Math.round(Math.cos((x - MIDDLE) / HALF * 1.4) * 3), 1, 1, '#c4b99c', 0.4);
}

const shaft: Sprite = {
  w: W, h: H,
  draw: p => {
    p.rect(0, 0, W, H, '#1d1719');
    earth(p);
    surface(p);
    backWall(p);
    growth(p);
    lining(p);
    for (const [x, y] of [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]] as const) p.clear(x, y, 1, 1);
  },
};

/** Frames: empty, on its side, and full. */
const bucket: Sprite = {
  w: 17, h: 19, frames: 3, outline: true,
  draw: (p, frame) => {
    if (frame === 1) {
      p.oval(8, 12, 6, 4, '#8f9ca4');
      p.oval(4, 12, 2, 4, '#33454f');
      p.rect(6, 8, 7, 1, '#dfe9ee');
      return p.line(8, 1, 5, 8, '#5b676f');
    }
    p.line(8, 1, 3, 7, '#5b676f');
    p.line(8, 1, 13, 7, '#5b676f');
    pail(p, 2, 7, 13, 11);
    if (frame === 2) { p.rect(3, 7, 11, 2, '#7fc4d8'); p.rect(4, 7, 5, 1, '#e8fbff'); }
  },
};

/** His own brass pot. Frames: how full it is. */
const ownPot: Sprite = {
  w: 17, h: 17, frames: 3, outline: true,
  draw: (p, frame) => {
    headPot(p, 8, 16, BRASS, 5);
    p.clear(4, 15, 9, 2);
    if (frame) p.rect(6, 4, 5, 1, frame === 2 ? '#bdeaf4' : '#5fa4b8');
  },
};

/** A bucket on the end of the pole. Frames: empty, some, full. */
const poleBucket: Sprite = {
  w: 13, h: 18, frames: 3, outline: true,
  draw: (p, frame) => {
    p.line(6, 0, 3, 8, '#d9c08a');
    p.line(6, 0, 9, 8, '#a8895a');
    pail(p, 1, 8, 11, 9);
    if (frame) p.rect(2, 8, 9, frame, frame === 2 ? '#7fc4d8' : '#4f8c9e');
    if (frame === 2) p.rect(3, 8, 4, 1, '#e8fbff');
  },
};

const pole = (w: number): Sprite => ({ w, h: 5, outline: true, draw: p => { p.rect(1, 2, w - 2, 2, '#a87a4a'); p.rect(1, 2, w - 2, 1, '#e0b47c'); } });

const cloud: Sprite = { w: 6, h: 6, draw: p => { p.oval(2, 2, 2, 2, '#dff4f8'); p.rect(1, 1, 2, 1, '#ffffff'); } };

/** Everything that moves while water is being drawn or carried. */
export const waterThings: SpriteSet = { shaft, bucket, 'own-pot': ownPot, 'pole-bucket': poleBucket, 'pole-wide': pole(38), 'pole-side': pole(24), drop: cloud };
