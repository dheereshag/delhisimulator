import { mix } from '../figure/solid.ts';
import { INK } from '../landmarks/kit.ts';
import type { Pix, Sprite, SpriteSet } from '../pix.ts';

export const COUNTER = 106;
const RAIL = 6;

/** Planks worn smooth by glasses, with a tin edge where people lean. */
export const counterTop = (w: number): Sprite => ({
  w, h: COUNTER,
  draw: (p) => {
    const wood = ['#a9683c', '#b37244', '#a26238', '#ac6c40', '#9a5c34'];
    for (let y = RAIL; y < COUNTER; y++) {
      const row = Math.floor((y - RAIL) / 20);
      p.rect(0, y, w, 1, wood[row % wood.length]);
    }
    for (let y = RAIL; y < COUNTER; y += 20) {
      p.rect(0, y, w, 1, '#cf9058');
      p.rect(0, y + 19, w, 1, '#6d3f24');
    }
    grain(p, w);
    rings(p, w);
    p.rect(0, 0, w, RAIL, '#b9c3c9');
    p.rect(0, 0, w, 1, '#f0f5f7');
    p.rect(0, RAIL - 1, w, 1, '#69757f');
    for (let x = 12; x < w; x += 34) p.rect(x, 2, 2, 2, '#7d8a93');
    for (let i = 0; i < 9; i++) p.rect(0, RAIL + i, w, 1, INK, 0.2 - i * 0.022);
  },
});

function grain(p: Pix, w: number): void {
  for (let i = 0; i < w * 0.7; i++) {
    const [x, y] = [(i * 97) % w, RAIL + 2 + (i * 41) % (COUNTER - RAIL - 4)];
    p.rect(x, y, 5 + (i * 7) % 16, 1, i % 3 ? '#8d532e' : '#c4864f', 0.35);
  }
}

/** Every glass that ever stood here. */
function rings(p: Pix, w: number): void {
  for (let i = 0; i < w / 46; i++) {
    const [cx, cy] = [20 + (i * 83) % w, 22 + (i * 29) % 34];
    for (let a = 0; a < 40; a++) p.dot(cx + Math.cos(a / 6.3) * 9, cy + Math.sin(a / 6.3) * 4, '#6d3f24', 0.45);
  }
}

const FRINGE = 25;
/** The awning over his head, seen from underneath. */
export const fringe = (w: number, color = '#c43c33', stripe = '#f6e8cc'): Sprite => ({
  w, h: FRINGE,
  draw: (p) => {
    for (let i = 0; i * 20 < w; i++) {
      const cloth = i % 2 ? stripe : color;
      p.rect(i * 20, 0, 20, 16, mix(cloth, '#2a1a20', 0.28));
      p.rect(i * 20, 13, 20, 5, cloth);
      for (let y = 0; y < 5; y++) p.rect(i * 20 + y, 18 + y, 20 - y * 2, 1, y === 4 ? INK : cloth);
      p.rect(i * 20, 16, 20, 1, '#ffffff', 0.25);
    }
    p.rect(0, 11, w, 2, '#4a2a26');
  },
});

export const BUBBLE = { cell: 17, h: 31, tail: 5 } as const;
export const bubbleWidth = (cells: number): number => cells * BUBBLE.cell + 7;

/** A speech bubble with room for so many wishes. */
export const bubble = (cells: number): Sprite => {
  const w = bubbleWidth(cells);
  const h = BUBBLE.h;
  return { w, h: h + BUBBLE.tail, outline: true, draw: (p) => {
    p.rect(2, 1, w - 4, h - 2, '#fffaf0');
    p.rect(1, 2, w - 2, h - 4, '#fffaf0');
    p.rect(2, h - 3, w - 4, 2, '#e4d6c0');
    for (let i = 0; i < BUBBLE.tail - 1; i++) p.rect(Math.floor(w / 2) - 3 + i, h - 1 + i, 7 - i * 2 > 0 ? 7 - i * 2 : 1, 1, i ? '#fffaf0' : '#f2e6d2');
  } };
};

const SHORT = 62;
/** Twelve glasses walk past on this. */
export const trayTop = (w: number): Sprite => ({
  w, h: 26, outline: true,
  draw: (p) => {
    p.rect(1, 6, w - 2, 14, '#a9b3ba');
    p.rect(1, 6, w - 2, 2, '#e9eff2');
    p.rect(1, 19, w - 2, 5, '#69757f');
    for (let i = 0; i < w / SHORT; i++) p.line(8 + i * SHORT, 17, 30 + i * SHORT, 9, '#d8e0e5');
  },
});

const drop = (p: Pix, r: number, color: string): void => p.oval(3, 3, r, r, color);
/** Everything that flies about: steam, drops, crumbs, sparks. */
export const bits = {
  steam: { w: 11, h: 11, frames: 3, draw: (p, frame) => {
    p.oval(5, 5, 3 + frame, 3 + frame, '#fff6ea', 0.28);
    p.oval(4, 4, 1 + frame, 1 + frame, '#ffffff', 0.35);
  } },
  drop: { w: 7, h: 7, frames: 3, draw: (p, frame) => drop(p, frame, frame ? '#c4833f' : '#eccb96') },
  crumb: { w: 3, h: 3, frames: 4, draw: (p, frame) => p.rect(0, 0, 2, 2, ['#f4dcaa', '#d8a860', '#ffffff', '#8a4a2a'][frame]) },
  spark: { w: 7, h: 7, frames: 2, draw: (p, frame) => {
    p.rect(3, frame, 1, 7 - frame * 2, '#ffe48a');
    p.rect(frame, 3, 7 - frame * 2, 1, '#ffe48a');
    p.dot(3, 3, '#ffffff');
  } },
  heart: { w: 9, h: 8, outline: true, draw: p => {
    for (const x of [2, 5]) p.rect(x, 1, 2, 1, '#e8506a');
    p.rect(1, 2, 7, 2, '#e8506a');
    p.rect(2, 4, 5, 1, '#e8506a');
    p.rect(3, 5, 3, 1, '#c43c55');
    p.dot(4, 6, '#c43c55');
  } },
  puddle: { w: 46, h: 13, draw: p => {
    p.oval(22, 6, 20, 5, '#8a5228', 0.55);
    p.oval(20, 5, 14, 3, '#c4833f', 0.8);
    p.rect(12, 4, 8, 1, '#f0cf98');
  } },
} satisfies SpriteSet;

/** The glass he is working on. */
export const pointer: Sprite = { w: 34, h: 10, draw: p => {
  p.oval(16, 4, 16, 4, '#ffe48a', 0.38);
  p.oval(16, 4, 12, 3, '#fff6cc', 0.4);
} };

/** Two frames: a place for a star, and a star. */
export const star: Sprite = { w: 37, h: 35, frames: 2, outline: true, draw: (p, frame) => {
  const [base, light, dark] = frame ? ['#f0b83a', '#ffe48a', '#b9791c'] : ['#5a4f58', '#6d616b', '#443a42'];
  const [R, r, half] = [17.5, 7.6, Math.PI / 5];
  for (let y = 1; y < 34; y++) for (let x = 1; x < 36; x++) {
    const turns = Math.atan2(x - 18, 19 - y) / (half * 2);
    const off = Math.abs(turns - Math.round(turns)) * half * 2;
    const reach = R * r * Math.sin(half) / (r * Math.sin(half - off) + R * Math.sin(off));
    if (Math.hypot(x - 18, y - 19) <= reach) p.dot(x, y, x + y < 32 ? light : x > 22 ? dark : base);
  }
} };
