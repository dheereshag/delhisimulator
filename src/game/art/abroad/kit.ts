import { chance } from '../gali/masonry.ts';
import { shineAt, type Sheets } from '../gali/openings.ts';
import { INK, label, leaves, title, type Piece } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { fade, type Backdrop as Hung, type Job, type Tones } from '../trips/kit.ts';

/** What the trees and the ground look like. Early summer comes with rain wherever it can. */
export type Season = 'autumn' | 'winter' | 'spring' | 'rainy' | 'summer';

/** One place abroad, dressed for the time of the year. */
export interface Backdrop extends Hung { w: number }

// --- Far away ---

export interface Tower { x: number; w: number; h: number; wall: string; glass: string; crown?: 'mast' | 'step' | 'slope' }

/** Glass and concrete as seen from a long way below. */
export function towers(list: readonly Tower[], base: number, share = 0.5): Job {
  return ({ day: p, lit }) => {
    for (const { x, w, h, wall, glass, crown } of list) {
      const top = base - h;
      p.rect(x, top, w, h, wall);
      p.rect(x, top, 2, h, '#ffffff', 0.35);
      p.rect(x + w - 4, top, 4, h, INK, 0.2);
      lit.clear(x, top, w, h);
      crownOf(p, lit, crown, x, top, w, wall);
      for (let y = 5; y < h; y += 6) {
        p.rect(x + 3, top + y, w - 8, 3, glass);
        for (let i = 0; i < w - 10; i += 4) if (chance(x + i, y) < share) lit.rect(x + 3 + i, top + y, 3, 3, chance(i, y, x) > 0.45 ? '#ffe0a0' : '#cfe6ff', 0.8);
      }
    }
  };
}

function crownOf(p: Pix, lit: Pix, crown: Tower['crown'], x: number, top: number, w: number, wall: string): void {
  if (crown === 'mast') {
    p.rect(x + (w >> 1), top - 22, 1, 22, '#5b5f68');
    lit.oval(x + (w >> 1), top - 22, 2, 2, '#ff5a4a', 0.4);
    lit.rect(x + (w >> 1), top - 23, 1, 2, '#ffb0a0');
  } else if (crown === 'step') p.box(x + 4, top - 7, w - 10, 7, wall, '#ffffff', INK);
  else if (crown === 'slope') for (let i = 0; i < w; i++) p.rect(x + i, top - Math.round(i * 0.4), 1, Math.round(i * 0.4), wall);
}

/** Nothing in the distance shines through what stands in front of it. */
export const lightsOut = (y: number): Job => ({ lit }) => lit.clear(0, y, lit.w, lit.h - y);

/** A row of hills or mountains; `line` gives the height of the ridge at every x. */
export function ridge(p: Pix, w: number, base: number, line: (x: number) => number, [mid, light, dark]: Tones, snow?: (x: number, y: number) => boolean): void {
  for (let x = 0; x < w; x++) {
    const h = Math.round(line(x));
    for (let j = 0; j < h; j++) {
      const y = base - h + j;
      // The faces lean, so that a mountain has sides and not stripes
      const at = x - j * 0.45;
      const slope = line(at + 3) - line(at - 3);
      const sunny = slope > 0.4;
      const color = snow?.(x, y) ? (sunny ? '#ffffff' : '#c3d3e6') : sunny ? light : slope < -0.4 ? dark : mid;
      p.dot(x, y, color);
    }
  }
}

/** Peaks that are pointed, and never the same. */
export const peaks = (tall: number, wide: number, seed: number) => (x: number): number => {
  const at = x / wide + seed;
  const jag = (n: number, share: number): number => Math.abs((at * n) % 2 - 1) * share;
  return tall * (0.32 + jag(1, 0.45) + jag(2.7, 0.16) + jag(6.3, 0.07));
};

// --- Signs ---

/** A board that shines at night. The bigger letters are for names that should be read from across the road. */
export function neon({ day: p, lit }: Sheets, x: number, y: number, w: number, text: string, board: string, ink: string, big = false): void {
  const h = big ? 16 : 11;
  for (const q of [p, lit]) {
    q.box(x, y, w, h, board, '#ffffff', INK);
    if (big) title(q, x + w / 2, y + 3, text, ink);
    else label(q, x + w / 2, y + 3, text, ink);
  }
  halo(lit, x, y, w, h, board);
}

/** Light that leaves a rectangle in all directions. */
export function halo(lit: Pix, x: number, y: number, w: number, h: number, color: string): void {
  for (const [far, strength] of [[1, 0.3], [3, 0.14], [6, 0.08]] as const) {
    lit.rect(x - far, y - far, w + far * 2, far, color, strength);
    lit.rect(x - far, y + h, w + far * 2, far, color, strength);
    lit.rect(x - far, y, far, h, color, strength);
    lit.rect(x + w, y, far, h, color, strength);
  }
}

/** Letters one below the other, for walls that are taller than they are wide. */
export function hanging({ day: p, lit }: Sheets, x: number, y: number, text: string, board: string, ink: string): void {
  const h = text.length * 7 + 4;
  for (const q of [p, lit]) {
    q.box(x, y, 9, h, board, '#ffffff', INK);
    [...text].forEach((letter, i) => q.text(x + 3, y + 3 + i * 7, letter, ink));
  }
  halo(lit, x, y, 9, h, board);
}

// --- Houses ---

export interface House {
  x: number; w: number; top: number; base: number;
  wall: Tones;
  /** Columns, rows and size of the windows. */
  panes: readonly [columns: number, rows: number, w: number, h: number];
  glass?: string; frame?: string; lamps?: readonly string[];
  /** How many of them are lit in the evening. */
  share?: number;
  /** Where the ground floor begins, which is drawn by somebody else. */
  shop?: number;
}

/** A flat front with rows of windows in it. */
export function house(s: Sheets, { x, w, top, base, wall: [mid, light, dark], panes: [columns, rows, pw, ph], glass = '#46606e', frame = light, lamps = ['#ffd98a', '#ffcb72', '#dcecff'], share = 0.55, shop = 38 }: House): void {
  const { day: p } = s;
  p.rect(x, top, w, base - top, mid);
  p.specks(x, top, w, base - top, [light, dark], Math.round(w * (base - top) / 60), x + 3, 0.35);
  p.rect(x, top, 2, base - top, light);
  p.rect(x + w - 3, top, 3, base - top, dark);
  p.box(x - 1, top - 3, w + 2, 4, light, '#ffffff', dark);
  const [gapX, gapY] = [w / columns, (base - shop - top) / rows];
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const [px, py] = [Math.round(x + gapX * (i + 0.5) - pw / 2), Math.round(top + gapY * (j + 0.5) - ph / 2 + 1)];
    p.rect(px - 1, py - 1, pw + 2, ph + 2, frame);
    p.rect(px, py, pw, ph, glass);
    p.line(px + 1, py + ph - 2, px + pw - 2, py + 1, '#ffffff', 0.18);
    if (chance(i, j, x) < share) shineAt(s, px, py, pw, ph, lamps[Math.floor(chance(j, i, x) * lamps.length)]);
    p.rect(px - 1, py + ph + 1, pw + 2, 1, dark);
  }
}

/** A lit room behind glass: the goods are drawn twice, once for the day and once for the night. */
export function glassFront({ day: p, lit }: Sheets, x: number, base: number, w: number, h: number, inside: string, lamp: string, goods: (p: Pix) => void, strength = 0.12): void {
  for (const q of [p, lit]) {
    q.rect(x, base - h, w, h, inside);
    goods(q);
  }
  lit.rect(x, base - h, w, h, lamp, strength);
  lit.clear(x, base - 5, w, 5);
  halo(lit, x, base - h, w, h - 5, lamp);
  for (let i = 0; i < 26; i++) lit.rect(x - 4 - i / 3, base + i, w + 8 + i * 0.67, 1, lamp, 0.34 * (1 - i / 26));
}

/** Panes of light on the ground, and dark along the foot of the walls. */
export const pool = (lit: Pix, x: number, y: number, rx: number, ry: number, color: string, strength = 0.15): void => {
  lit.oval(x, y, rx, ry, color, strength);
  lit.oval(x, y, rx >> 1, ry >> 1, color, strength);
};

/** Cloth in strips over a door, which one lifts with the back of the hand. */
export function strips(p: Pix, x: number, y: number, w: number, h: number, color: string, mark: string): void {
  const count = Math.max(2, Math.round(w / 9));
  for (let i = 0; i < count; i++) {
    const [left, wide] = [Math.round(x + i * w / count), Math.round(w / count) - 1];
    p.rect(left, y, wide, h - i % 2, color);
    p.rect(left, y, 1, h - i % 2, '#ffffff', 0.25);
    p.oval(left + (wide >> 1), y + (h >> 1), 1, 1, mark);
  }
  p.rect(x - 2, y - 1, w + 4, 1, '#5a3a22');
}

/** Dark wooden bars in front of a warm room. */
export function lattice(s: Sheets, x: number, y: number, w: number, h: number, wood: string, lamp = '#ffc873'): void {
  const { day: p, lit } = s;
  p.rect(x, y, w, h, '#e8d8b0');
  shineAt(s, x, y, w, h, lamp);
  for (const q of [p, lit]) {
    for (let i = 0; i < w; i += 3) q.rect(x + i, y, 1, h, wood);
    for (const dy of [0, h >> 1, h - 1]) q.rect(x, y + dy, w, 1, wood);
  }
}

/** Grey tiles in rows, turned up at the ends. */
export function tileRoof(p: Pix, x: number, y: number, w: number, h: number, [mid, light, dark]: Tones, snow = false): void {
  for (let j = 0; j < h; j++) {
    const out = Math.round(j * 0.9);
    p.rect(x - out, y + j, w + out * 2, 1, j % 3 === 2 ? dark : mid);
    for (let i = -out + (j > h / 2 ? 2 : 0); i < w + out; i += 4) p.dot(x + i, y + j, light, 0.7);
    if (snow && j < h - 2) p.rect(x - out + (j * 7) % 3, y + j, w + out * 2 - (j * 5) % 4, 1, j % 3 ? '#f4f8fc' : '#d5e0ec');
  }
  const out = Math.round(h * 0.9);
  p.rect(x - out - 2, y + h, w + out * 2 + 4, 2, dark);
  for (const at of [x - out - 3, x + w + out]) p.rect(at, y + h - 2, 3, 2, mid);
  p.rect(x - 1, y - 2, w + 2, 3, light);
}

// --- Green, red, white and pink ---

type Leaf = readonly [dark: string, mid: string, light: string, tip: string];
export const LEAF = {
  green: ['#24503c', '#377048', '#5f9a50', '#a8cc6a'], pink: ['#b06a8e', '#e09ab8', '#f8c8d8', '#fff2f6'], red: ['#7a1f24', '#b8342c', '#e0603a', '#ffb070'],
  gold: ['#8a6418', '#c8982a', '#eec24a', '#fff0a0'], white: ['#8a9ab4', '#bccbdc', '#e6eef6', '#ffffff'], dark: ['#173a34', '#24544a', '#3f7a5a', '#7aa870'], olive: ['#4a5a34', '#6a7f46', '#93a85a', '#c8d080'],
} as const satisfies Record<string, Leaf>;

interface Growth { w?: number; h?: number; crown: readonly (readonly [x: number, y: number, rx: number, ry: number])[]; bark?: string }
const ROUND: Growth['crown'] = [[17, 33, 14, 9], [45, 32, 14, 10], [31, 36, 15, 7], [31, 18, 21, 14]];
export const WIDE: Growth['crown'] = [[18, 34, 17, 10], [58, 33, 17, 11], [38, 38, 20, 8], [28, 18, 19, 13], [50, 17, 18, 13]];

/** Branches first, so that a bare tree is still a tree. */
export function tree(tones: Leaf | null, seed: number, { w = 62, h = 74, crown = ROUND, bark = '#5f4636' }: Partial<Growth> = {}, snow = false): Piece {
  const cx = w >> 1;
  return {
    w, h, outline: true, shade: Math.round(w * 0.75), solid: [[-5, -7, 10, 7]],
    draw: (p) => {
      p.rect(cx - 3, h - 38, 6, 37, bark);
      p.rect(cx - 3, h - 38, 2, 37, '#ffffff', 0.18);
      p.rect(cx - 5, h - 4, 10, 3, bark);
      for (const [x, y, , ry] of crown) for (const dx of [0, 1]) p.line(cx + dx, h - 32, x, y - (ry >> 1), bark);
      if (!tones) return bare(p, crown, bark, cx, h, snow);
      for (const [i, [x, y, rx, ry]] of crown.entries()) leaves(p, x, y, rx, ry, tones, seed + i);
    },
  };
}

function bare(p: Pix, crown: Growth['crown'], bark: string, cx: number, h: number, snow: boolean): void {
  for (const [x, y, rx, ry] of crown) for (const [dx, dy] of [[-0.9, -0.3], [-0.4, -0.9], [0.3, -1], [0.9, -0.4]] as const) {
    p.line(x, y - (ry >> 1), x + dx * rx, y + dy * ry - (ry >> 1), bark);
    if (snow) p.line(x, y - (ry >> 1) - 1, x + dx * rx, y + dy * ry - (ry >> 1) - 1, '#f4f8fc');
  }
  if (snow) p.rect(cx - 2, h - 38, 2, 34, '#e6eef6');
}

export function fir(tall: number, snow: boolean, tones: Tones = ['#2c5a48', '#4c8060', '#1b3c34']): Piece {
  const w = Math.round(tall * 0.52) | 1;
  const cx = w >> 1;
  return {
    w, h: tall, outline: true, shade: w - 4, solid: [[-4, -5, 8, 5]],
    draw: (p) => {
      p.rect(cx - 1, tall - 8, 3, 7, '#5a3f2c');
      for (let j = 0; j < tall - 7; j++) {
        const step = j % 11;
        const half = Math.min(cx - 1, Math.round((j / tall) * cx * 0.8 + step * 0.32));
        p.rect(cx - half, 1 + j, half * 2 + 1, 1, tones[0]);
        p.rect(cx - half, 1 + j, half, 1, tones[1], 0.45);
        p.rect(cx + (half >> 1), 1 + j, (half >> 1) + 1, 1, tones[2]);
        if (snow && step > 5) p.rect(cx - half, 1 + j, Math.round(half * 1.4), 1, step === 10 ? '#d5e0ec' : '#ffffff');
      }
    },
  };
}

// --- Things that stand in every street ---

/** A modern lamp. `reach` is how far its light goes. */
export const lampPost = (tint: number, tall = 62): Piece => ({
  w: 15, h: tall, outline: true, shade: 8, solid: [[-2, -3, 4, 3]], lamps: [{ x: 0, y: 6 - tall, scale: 0.8, tint }],
  draw: (p) => {
    p.rect(6, 6, 3, tall - 8, '#4b545c');
    p.rect(6, 6, 1, tall - 8, '#97a3ac');
    p.box(2, 3, 11, 5, '#e8edf0', '#ffffff', '#7d878f');
    p.rect(4, tall - 3, 7, 2, '#3a4148');
  },
  lit: (p) => {
    p.rect(1, 2, 13, 7, '#fff0c8', 0.4);
    p.rect(3, 4, 9, 3, '#fffbe8');
  },
});

/** Paper round a candle, or round a bulb that pretends. */
export const lantern = (paper: string, light: string, tint: number, word = ''): Piece => ({
  w: 13, h: 22, outline: true, shade: 0, lamps: [{ x: 0, y: -10, scale: 0.4, tint }],
  draw: p => paperLamp(p, paper, light, word),
  lit: p => paperLamp(p, paper, light, word),
});

function paperLamp(p: Pix, paper: string, light: string, word: string): void {
  p.rect(6, 0, 1, 3, INK);
  p.rect(4, 2, 5, 2, '#2a2024');
  p.oval(6, 10, 5, 7, paper);
  p.oval(5, 9, 3, 5, light, 0.55);
  for (const y of [6, 9, 12, 15]) p.rect(2, y, 9, 1, INK, 0.16);
  if (word) p.text(5, 8, word, '#2a1418');
  p.rect(4, 17, 5, 2, '#2a2024');
}

/** Somewhere to throw a sentence away and send it at the same time. */
export function mailBox(color: string, light: string, dark: string): Piece {
  return {
    w: 15, h: 26, outline: true, shade: 13, solid: [[-6, -4, 12, 4]],
    draw: (p) => {
      p.box(2, 3, 11, 20, color, light, dark);
      p.rect(1, 1, 13, 3, dark);
      p.rect(2, 1, 9, 1, light);
      p.rect(4, 7, 7, 2, INK);
      p.rect(4, 12, 7, 5, '#f4ecd8');
      p.rect(3, 23, 9, 2, '#2a2024');
    },
  };
}

/** Postcards on a wheel. */
export function rackOf(colors: readonly string[]): Piece {
  return {
    w: 18, h: 32, outline: true, shade: 14, solid: [[-6, -4, 12, 4]],
    draw: (p) => {
      p.box(1, 2, 16, 24, '#d8dde0', '#ffffff', '#6d767c');
      for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
        p.rect(3 + i * 7, 4 + j * 5, 5, 4, colors[(i + j) % colors.length]);
        p.rect(3 + i * 7, 7 + j * 5, 5, 1, colors[(i * 2 + j + 1) % colors.length], 0.8);
      }
      p.rect(8, 26, 2, 5, '#5b646a');
    },
  };
}

/** A board on two legs with today's reasons to come in. */
export const slate = (lines: readonly string[], ink = '#f4ecd8'): Piece => ({
  w: 30, h: 30, outline: true, shade: 24, solid: [[-12, -4, 24, 4]],
  draw: (p) => {
    p.box(2, 2, 26, 23, '#7a5236', '#b98a5e', '#4a3020');
    p.rect(4, 4, 22, 19, '#26302e');
    lines.forEach((line, i) => label(p, 15, 6 + i * 7, line, ink));
    for (const x of [4, 24]) p.rect(x, 25, 2, 4, '#4a3020');
  },
});

/** Snow that has settled along an edge, never quite evenly. */
export function snowOn(p: Pix, x: number, y: number, w: number, seed = x): void {
  for (let i = 0; i < w; i++) {
    const h = 2 + Math.round(chance(Math.floor((x + i) / 5), seed) * 2);
    p.rect(x + i, y - h, 1, h, i % 7 ? '#ffffff' : '#e2ebf5');
  }
  p.rect(x, y, w, 1, '#b9c9dc');
}

/** Whatever has come down from the trees, or from higher up. */
export function litter(p: Pix, x: number, y: number, w: number, h: number, colors: readonly string[], count: number, seed: number): void {
  for (let i = 0; i < count; i++) {
    const [px, py] = [x + Math.floor(chance(i, seed) * w), y + Math.floor(chance(i, seed, 2) * h)];
    p.rect(px, py, 2, 1, colors[i % colors.length]);
    if (i % 3 === 0) p.dot(px + 1, py - 1, colors[(i + 1) % colors.length]);
  }
}

/** The ground after snow: mostly white, trodden grey where people walk. */
export function snowField(p: Pix, x: number, y: number, w: number, h: number, trodden: readonly (readonly [y: number, h: number])[] = []): void {
  p.rect(x, y, w, h, '#eaf0f7');
  p.specks(x, y, w, h, ['#ffffff', '#cfdbe9'], Math.round(w * h * 0.05), x + y, 0.7);
  for (const [at, tall] of trodden) for (let i = 0; i < w * tall / 26; i++) p.rect(x + Math.floor(chance(i, at) * w), at + Math.floor(chance(i, at, 3) * tall), 3, 1, '#b8c6d8', 0.75);
  for (let i = 0; i < w; i += 9) fade(p, x + i, y, 5, 3, '#c3d2e4', 0.5, 0);
}
