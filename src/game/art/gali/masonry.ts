import type { Pix } from '../pix.ts';

export const INK = '#1d1719';

/** Limewash, one season old: the colour, where the light rubs it, and where the wet does. */
export interface Wash { base: string; light: string; dark: string }

export const WASH = {
  sea: { base: '#5f918d', light: '#8ab5aa', dark: '#3f6968' },
  rose: { base: '#b57c72', light: '#d4a294', dark: '#81504b' },
  ochre: { base: '#bb9150', light: '#dbb776', dark: '#836233' },
  leaf: { base: '#87996a', light: '#abbc8a', dark: '#5c6e47' },
  indigo: { base: '#607898', light: '#8ba1b9', dark: '#40536e' },
  lilac: { base: '#887a96', light: '#aa9db6', dark: '#5f536c' },
  cement: { base: '#8c847a', light: '#aca497', dark: '#625b54' },
  cream: { base: '#c4b18a', light: '#e2d3b0', dark: '#8f7d5a' },
  brick: { base: '#97583f', light: '#b6775a', dark: '#683a2b' },
} as const satisfies Record<string, Wash>;
export type WashId = keyof typeof WASH;

/** Repeatable 0 to 1 for a place on the wall. */
export function chance(x: number, y: number, salt = 0): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

const BRICK = ['#a4614a', '#8f523c', '#b27257', '#94563f'];

/** Running bond, so that every hole in the plaster shows the same wall behind it. */
export function brickDot(p: Pix, x: number, y: number): void {
  const row = Math.floor(y / 4);
  const along = x + (row % 2 ? 4 : 0);
  if (y % 4 === 3 || along % 8 === 0) return p.dot(x, y, '#6b4034');
  p.dot(x, y, y % 4 === 0 ? BRICK[2] : BRICK[Math.floor(chance(Math.floor(along / 8), row) * 4)]);
}

/** A ragged blob: calls back for every pixel, with how far it is from the edge. */
export function blob(cx: number, cy: number, rx: number, ry: number, seed: number, each: (x: number, y: number, inside: number) => void): void {
  for (let y = -ry; y <= ry; y++) {
    const wobble = Math.sin(y * 0.9 + seed) * 0.16 + Math.sin(y * 2.3 + seed * 3) * 0.1;
    const half = rx * (Math.sqrt(Math.max(0, 1 - (y / (ry + 0.5)) ** 2)) + wobble);
    for (let x = -Math.round(half); x <= Math.round(half + wobble * 3); x++) each(cx + x, cy + y, Math.min(half - Math.abs(x), ry - Math.abs(y)));
  }
}

/** Plaster that has let go: bricks, with a lit lower rim and a shaded upper one. */
export function bare(p: Pix, cx: number, cy: number, rx: number, ry: number, wash: Wash, seed = cx): void {
  const seen = new Set<string>();
  blob(cx, cy, rx, ry, seed, (x, y) => seen.add(x + ',' + y));
  for (const at of seen) {
    const [x, y] = at.split(',').map(Number);
    brickDot(p, x, y);
    if (!seen.has(`${x},${y - 1}`)) p.dot(x, y, '#4d2c26', 0.75);
    if (!seen.has(`${x},${y + 1}`)) p.dot(x, y + 1, wash.light);
  }
}

/** A darker or greener bloom in the plaster. */
export function stain(p: Pix, cx: number, cy: number, rx: number, ry: number, color: string, alpha: number, seed = cx): void {
  blob(cx, cy, rx, ry, seed, (x, y, inside) => p.dot(x, y, color, inside < 1.5 ? alpha * 0.5 : alpha));
}

/** Rises and falls smoothly along a wall, 0 to 1. */
function swell(x: number, seed: number): number {
  const at = Math.floor(x / 7);
  const t = (x / 7 - at) ** 2 * (3 - 2 * (x / 7 - at));
  return chance(at, seed) * (1 - t) + chance(at + 1, seed) * t;
}

/** Water that climbs the wall from the drain and never quite leaves. */
export function damp(p: Pix, x: number, base: number, w: number, tall: number, seed: number): void {
  for (let i = 0; i < w; i++) {
    const h = Math.round(tall * (0.35 + 0.65 * swell(x + i, seed)) + chance(i, seed, 8) * 2);
    p.rect(x + i, base - h, 1, h, '#2f3a34', 0.22);
    p.rect(x + i, base - Math.round(h * 0.5), 1, Math.round(h * 0.5), '#27302c', 0.3);
    if (i % 3) p.dot(x + i, base - h, '#d9d3bd', 0.22);
  }
}

/** Rust and rain running down from anything that sticks out. */
export function drips(p: Pix, x: number, y: number, w: number, seed: number, color = '#3a2c28'): void {
  for (let i = 0; i < w; i += 2 + Math.floor(chance(i, y, seed) * 4)) p.rect(x + i, y, 1, 3 + Math.floor(chance(i, y, seed + 1) * 11), color, 0.3);
}

export function plastered(p: Pix, x: number, y: number, w: number, h: number, wash: Wash, seed: number): void {
  p.rect(x, y, w, h, wash.base);
  p.specks(x, y, w, h, [wash.light, wash.dark], Math.round(w * h * 0.05), seed, 0.35);
  for (let i = 0; i < Math.round(w * h / 500); i++) {
    const [cx, cy] = [x + Math.floor(chance(i, seed) * w), y + Math.floor(chance(i, seed, 3) * h)];
    p.rect(cx, cy, 3 + Math.floor(chance(i, seed, 5) * 6), 1, wash.dark, 0.35);
    p.rect(cx + 1, cy + 1, 3, 1, wash.light, 0.3);
  }
}

export function rawBrick(p: Pix, x: number, y: number, w: number, h: number): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) brickDot(p, x + i, y + j);
}

/** The edge of a floor, poured by three people on three days. */
export function slab(p: Pix, x: number, y: number, w: number, wash: Wash): void {
  p.rect(x, y, w, 3, '#a89e90');
  p.rect(x, y, w, 1, '#cfc4b0');
  p.rect(x, y + 2, w, 1, '#6d655c');
  p.rect(x, y + 3, w, 1, INK, 0.35);
  for (let i = 5; i < w; i += 9) p.rect(x + i, y + 1, 1, 1, wash.dark);
}

export function pipe(p: Pix, x: number, top: number, bottom: number, color = '#5b5750', light = '#a49b8b'): void {
  p.rect(x + 3, top, 1, bottom - top, INK, 0.3);
  p.rect(x, top, 3, bottom - top, color);
  p.rect(x, top, 1, bottom - top, light);
  for (let y = top + 9; y < bottom - 3; y += 23) {
    p.rect(x - 1, y, 5, 2, '#474340');
    p.rect(x, y + 2, 3, 5, '#7a4b34', 0.4);
  }
}

/** Meters in a row, a box without its door, and everybody's wires. */
export function meters(p: Pix, x: number, y: number, count: number): void {
  p.rect(x - 1, y - 1, count * 6 + 1, 9, '#3a3335');
  for (let i = 0; i < count; i++) {
    p.box(x + i * 6, y, 5, 6, '#b9bfc0', '#e4e8e8', '#7f8688');
    p.rect(x + i * 6 + 1, y + 1, 3, 2, '#22312c');
    p.dot(x + i * 6 + 2, y + 1, '#7ee08d');
    p.line(x + i * 6 + 2, y + 7, x + i * 4 + 3, y + 13, INK);
  }
  p.line(x + 1, y - 2, x + count * 5, y - 7, INK);
  p.line(x + 4, y - 2, x - 3, y - 9, INK);
}
