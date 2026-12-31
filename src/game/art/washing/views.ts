import type { WashId } from '../../hygiene.ts';
import type { Figure } from '../../life/body.ts';
import { portrait } from '../figure/portrait.ts';
import { mix } from '../figure/solid.ts';
import { chance, WASH } from '../gali/masonry.ts';
import { bathing } from '../hero.ts';
import { GLASS, H, mirrorView, reflect, W } from '../mirror.ts';
import { render, type Pix, type Sprite } from '../pix.ts';
import { along, behindCurtain, LASTS, PUFFS, SPIT, stanceAt, waterOn, type Bath } from './acts.ts';

const [WATER, LIGHT, STEEL, INK] = ['#8fc4d8', '#e4f6fc', '#aeb8be', '#1d1719'];
/** The top of his head in the picture, and the edge of the curtain just under his shoulders. */
const [CROWN, EDGE] = [GLASS.y + 18, GLASS.y + 50];
const MIDDLE = GLASS.x + GLASS.w / 2;
const right = GLASS.x + GLASS.w;

/** Nothing is painted outside the glass. */
function inside(p: Pix, x: number, y: number, color: string, alpha = 1): void {
  if (x >= GLASS.x && x < right && y >= GLASS.y && y < GLASS.y + GLASS.h) p.dot(x, y, color, alpha);
}

function star(p: Pix, x: number, y: number, size: number): void {
  for (let i = -size; i <= size; i++) {
    inside(p, x + i, y, '#ffffff', 1 - Math.abs(i) / (size + 1));
    inside(p, x, y + i, '#ffffff', 1 - Math.abs(i) / (size + 1));
  }
}

/** Three of them, one after the other, in the last moments. */
function sparkle(p: Pix, since: number, spots: readonly (readonly [number, number])[]): void {
  for (const [i, [x, y]] of spots.entries()) {
    const size = Math.round(4 * Math.sin(Math.PI * along(since, i * 0.14, i * 0.14 + 0.34)));
    if (size > 0) star(p, x, y, size);
  }
}
const ROUND_HIM = [[MIDDLE + 4, CROWN + 22], [MIDDLE - 18, CROWN + 6], [MIDDLE + 19, CROWN - 2]] as const;

// --- The mirror ---

function spitting(p: Pix, t: number): void {
  const fall = along(t, SPIT.from + 0.1, SPIT.to);
  if (fall <= 0 || fall >= 1) return;
  for (let i = 0; i < 5; i++) inside(p, MIDDLE + (i % 2), Math.round(CROWN + 32 + fall * 22 - i * 2), i % 2 ? '#ffffff' : WATER);
}

/** From the bottle to his neck, and then everywhere. */
function mist(p: Pix, t: number): void {
  for (const from of PUFFS) {
    const age = (t - from) / 0.9;
    if (age < 0 || age > 1) continue;
    for (let i = 0; i < 46; i++) {
      const [far, wide] = [chance(i, 1, from), chance(i, 2, from) - 0.5];
      const reach = 4 + far * 20 * Math.min(1, age * 3) + age * 6;
      inside(p, Math.round(MIDDLE - 13 + reach), Math.round(CROWN + 20 + wide * (4 + reach * 0.8) - age * 6), i % 3 ? '#ffe3ec' : '#ffffff', (1 - age) * 0.85);
    }
  }
}

// --- The bath ---

function sharedWall(p: Pix): void {
  p.rect(GLASS.x, GLASS.y, GLASS.w, GLASS.h, WASH.sea.base);
  p.specks(GLASS.x, GLASS.y, GLASS.w, GLASS.h, [WASH.sea.light, WASH.sea.dark], 140, 7, 0.4);
  for (let i = 0; i < 6; i++) {
    const [x, tone] = [GLASS.x + i * 11, ['#c9d2c4', '#d8cdb2', '#9fbfb8', '#d0b8a8'][Math.floor(chance(i, 3) * 4)]];
    p.box(x, EDGE - 16, 10, 12, tone, '#eef0e4', '#7f8a80');
  }
  p.rect(GLASS.x + 4, GLASS.y, 3, GLASS.h, STEEL);
  p.rect(GLASS.x + 4, GLASS.y, 1, GLASS.h, LIGHT);
}

function ownWall(p: Pix, tile: string): void {
  const line = mix(tile, INK, 0.16);
  p.rect(GLASS.x, GLASS.y, GLASS.w, GLASS.h, tile);
  for (let y = GLASS.y + 9; y < EDGE; y += 11) p.rect(GLASS.x, y, GLASS.w, 1, line);
  for (let x = GLASS.x + 9; x < right; x += 11) p.rect(x, GLASS.y, 1, GLASS.h, line);
  p.rect(GLASS.x, EDGE - 13, GLASS.w, 5, '#4f8a94');
  for (let x = GLASS.x + 2; x < right; x += 11) p.rect(x, EDGE - 12, 6, 2, '#a9d6d6');
}

function showerHead(p: Pix): void {
  p.rect(right - 9, GLASS.y, 2, EDGE - GLASS.y, STEEL);
  p.rect(right - 9, GLASS.y, 1, EDGE - GLASS.y, LIGHT);
  p.rect(MIDDLE, GLASS.y + 2, right - 9 - MIDDLE, 2, STEEL);
  p.box(MIDDLE - 9, GLASS.y + 4, 19, 4, STEEL, LIGHT, '#5e686c');
}

/** One lump out of a mug, which spreads as it lands on him. */
function poured(p: Pix, t: number, amount: number): void {
  for (let y = CROWN - 9; y < CROWN + 9; y++) {
    const [fall, half] = [(y - CROWN + 9) / 18, y < CROWN - 2 ? 2 : Math.min(11, 3 + (y - CROWN + 2) * 1.5)];
    const middle = MIDDLE - 5 * Math.max(0, 1 - fall * 2.4);
    for (let x = -Math.round(half); x <= half; x++) {
      if (y > CROWN + 1 && chance(x, 3) < 0.45) continue;
      const bright = chance(x, Math.floor(y / 2 - t * 22), 5);
      if (bright < amount * 0.96) inside(p, Math.round(middle + x), y, bright < 0.3 ? LIGHT : WATER, y > CROWN ? 0.7 : 0.95);
    }
  }
}

/** Thin lines, side by side, which break on his head. */
function falling(p: Pix, t: number, amount: number): void {
  for (let x = -10; x <= 10; x += 2) {
    for (let y = GLASS.y + 8; y < CROWN + 5; y++) if (chance(x, Math.floor(y / 3 - t * 9), 5) < amount * 0.8) inside(p, MIDDLE + x, y, (x + y) % 4 ? WATER : LIGHT, 0.9);
  }
}

/** What runs off him, on both sides. */
function runoff(p: Pix, t: number, amount: number): void {
  for (let i = 0; i < 44 * amount; i++) {
    const [side, speed] = [chance(i, 8) < 0.5 ? -1 : 1, 0.7 + chance(i, 9) * 0.8];
    const fall = (t * speed * 1.7 + chance(i, 10)) % 1;
    const [x, y] = [Math.round(MIDDLE + side * (10 + chance(i, 11) * 4 + fall * 8)), Math.round(CROWN + 2 + fall * 30)];
    inside(p, x, y, LIGHT, 0.95);
    inside(p, x, y + 1, WATER, 0.95);
  }
}

function water(p: Pix, bath: Bath, t: number, amount: number): void {
  if (amount <= 0.05) return;
  if (bath === 'head') falling(p, t, amount); else poured(p, t, amount);
  runoff(p, t, amount);
}

function steam(p: Pix, t: number, thick: number): void {
  for (let i = 0; i < 7; i++) {
    const rise = (t * (0.16 + chance(i, 4) * 0.12) + chance(i, 5)) % 1;
    const [x, y, r] = [GLASS.x + chance(i, 6) * GLASS.w + Math.sin(t + i) * 3, EDGE - rise * 46, 5 + rise * 6];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy < r * r) inside(p, Math.round(x + dx), Math.round(y + dy), '#ffffff', thick * 0.3 * (1 - rise) * (1 - Math.hypot(dx, dy) / r));
    }
  }
}

/** What he hums is nobody's business, but it goes up on the left. */
function notes(p: Pix, t: number): void {
  for (let i = 0; i < 3; i++) {
    const rise = along(t, 0.7 + i * 1.1, 2.1 + i * 1.1);
    if (rise <= 0 || rise >= 1) continue;
    const [x, y] = [GLASS.x + 12 + Math.round(Math.sin(rise * 7 + i) * 2), Math.round(CROWN + 14 - rise * 24)];
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [2, 0], [2, -1], [2, -2], [2, -3], [2, -4], [3, -4], [4, -3]]) inside(p, x + dx, y + dy, i % 2 ? '#fff1a8' : '#ffffff', 1 - rise * 0.6);
  }
}

const CLOTH: Record<Bath, { base: string; print: string; rail: string }> = {
  bucket: { base: '#c2674f', print: '#f0c98a', rail: '#d8cdb2' },
  head: { base: '#e6eef0', print: '#4f9aa8', rail: STEEL },
};

/** Folds, a print and rings, in a picture of any size. */
export function curtain(p: Pix, bath: Bath, x: number, y: number, w: number, h: number, sway = 0): void {
  const { base, print, rail } = CLOTH[bath];
  for (let i = 0; i < w; i++) {
    const fold = Math.sin((i + sway) * 0.9) + 0.4 * Math.sin((i + sway) * 0.37);
    p.rect(x + i, y + 1, 1, h - 1, mix(base, fold > 0 ? '#ffffff' : INK, Math.abs(fold) * (fold > 0 ? 0.14 : 0.2)));
  }
  for (let j = 5; j < h - 2; j += 7) for (let i = (j % 2) * 4 + 2; i < w - 2; i += 8) {
    p.rect(x + i, y + j, 2, 2, print);
    if (h > 24) for (const [dx, dy] of [[-1, 0], [2, 1], [1, -1], [0, 2]]) p.dot(x + i + dx, y + j + dy, print, 0.8);
  }
  p.rect(x, y, w, h > 24 ? 2 : 1, rail);
}

function bathView(figure: Figure, id: 'shower' | 'shampoo', bath: Bath, tile: string, t: number): Sprite {
  const wet = waterOn(id, bath, t);
  return {
    w: W, h: H,
    draw: p => {
      p.rect(1, 0, W - 2, H, '#3a3436');
      p.rect(0, 1, W, H - 2, '#3a3436');
      p.rect(1, 1, W - 2, H - 2, '#cfc6b2');
      p.rect(GLASS.x - 1, GLASS.y - 1, GLASS.w + 2, H - GLASS.y - 4, '#3a3436');
      if (bath === 'bucket') sharedWall(p); else ownWall(p, tile);
      reflect(p, render(portrait(bathing(figure), stanceAt(id, bath, t), true, true)));
      if (bath === 'head') showerHead(p);
      water(p, bath, t, wet);
      curtain(p, bath, GLASS.x, EDGE, GLASS.w, H - EDGE - 5, Math.round(Math.sin(t * 2) * 1.5));
      steam(p, t, 0.4 + 0.6 * along(t, 0, 2.5));
      notes(p, t);
      sparkle(p, t - LASTS[id] + 0.55, ROUND_HIM);
    },
  };
}

/** What hangs over his head at second `t` of it. */
export function washView(figure: Figure, id: WashId, bath: Bath, tile: string, t: number): Sprite {
  if (behindCurtain(id)) return bathView(figure, id as 'shower' | 'shampoo', bath, tile, t);
  return mirrorView(figure, bath === 'bucket' ? 'home' : 'own', stanceAt(id, bath, t), p => {
    if (id === 'brush') spitting(p, t); else mist(p, t);
    sparkle(p, t - LASTS[id] + 0.6, ROUND_HIM);
  });
}

/** The same curtain on the floor plan. */
export const CURTAIN = { w: 31, h: 20 } as const;
export const smallCurtain = (bath: Bath): Sprite => ({ ...CURTAIN, draw: p => curtain(p, bath, 0, 0, CURTAIN.w, CURTAIN.h) });
/** A sparkle on the floor plan, growing and going. */
export const twinkle: Sprite = {
  w: 7, h: 7, frames: 3,
  draw: (p, frame) => {
    const size = [1, 3, 2][frame];
    p.rect(3 - size, 3, size * 2 + 1, 1, '#ffffff');
    p.rect(3, 3 - size, 1, size * 2 + 1, '#ffffff');
    if (frame) p.rect(2, 2, 3, 3, '#fff6c8');
  },
};
