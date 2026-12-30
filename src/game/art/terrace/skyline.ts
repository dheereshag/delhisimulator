import type { Pix } from '../pix.ts';

/** Colours of one row of buildings, from the lit edge to the shade. */
export interface Tones { light: string; face: string; shade: string }

export interface Skyline { w: number; h: number }
export const FAR: Skyline = { w: 760, h: 92 };
export const COLONY: Skyline = { w: 760, h: 58 };
/** Top of the metro track above the bottom of the colony row. */
export const TRACK_UP = 34;

const chance = (i: number, salt: number): number => Math.abs(Math.sin(i * 127.1 + salt * 311.7) * 43758.5453) % 1;

function block(p: Pix, x: number, w: number, h: number, base: number, t: Tones): void {
  p.rect(x, base - h, w, h, t.face);
  p.rect(x, base - h, 1, h, t.light);
  p.rect(x, base - h, w, 1, t.light);
  p.rect(x + w - 2, base - h, 2, h, t.shade);
}

/** Old, fluted and leaning on eight hundred years of patience. */
function minar(p: Pix, cx: number, base: number, t: Tones): void {
  const storeys = [[22, 6], [16, 5], [13, 4], [9, 3], [8, 2]] as const;
  let y = base;
  for (const [height, half] of storeys) {
    for (let i = 0; i < height; i++) {
      const w = half - (i / height) * 0.9;
      p.rect(Math.round(cx - w), y - i - 1, Math.round(w * 2), 1, t.face);
      p.dot(cx - w, y - i - 1, t.light);
      p.dot(cx - w + 2, y - i - 1, t.light, 0.5);
      p.dot(cx + w - 1, y - i - 1, t.shade);
    }
    y -= height;
    p.rect(cx - half - 1, y, half * 2 + 2, 1, t.light);
    p.rect(cx - half, y + 1, half * 2, 1, t.shade);
  }
  p.rect(cx, y - 4, 1, 4, t.face);
}

/** A tomb with a garden around it. Somebody always proposes there. */
function dome(p: Pix, cx: number, base: number, size: number, t: Tones): void {
  const walls = Math.round(size * 0.9);
  const top = base - walls;
  block(p, cx - size, size * 2, walls, base, t);
  const rise = Math.round(size * 0.95);
  for (let i = 0; i < rise; i++) {
    const half = Math.max(1, Math.round(size * 0.64 * Math.sqrt(Math.max(0, 1 - (i / rise) ** 2.4)) * (i < 3 ? 0.9 : 1)));
    p.rect(cx - half, top - i - 1, half * 2, 1, t.face);
    p.rect(cx - half, top - i - 1, Math.max(1, Math.round(half * 0.6)), 1, t.light);
    p.rect(cx + half - 2, top - i - 1, 2, 1, t.shade);
  }
  p.rect(cx, top - rise - 4, 1, 4, t.shade);
  for (const x of [cx - size, cx + size - 3]) {
    p.rect(x, top - 4, 3, 4, t.face);
    p.rect(x, top - 5, 2, 1, t.light);
  }
  for (const x of [cx - 2, cx - size + 4, cx + size - 8]) p.rect(x, base - Math.round(walls * 0.6), 4, Math.round(walls * 0.6), t.shade);
}

/** Water for twelve thousand people, pressure for four hundred. */
function waterTower(p: Pix, cx: number, base: number, t: Tones): void {
  for (const x of [-7, -3, 3, 7]) p.line(cx + x, base, cx + x * 0.8, base - 26, t.shade);
  p.line(cx - 6, base - 12, cx + 6, base - 14, t.shade);
  p.oval(cx, base - 31, 10, 6, t.face);
  p.oval(cx - 3, base - 33, 5, 3, t.light);
  p.rect(cx - 10, base - 30, 21, 1, t.shade);
}

function crane(p: Pix, x: number, base: number, h: number, t: Tones): void {
  p.rect(x, base - h, 1, h, t.shade);
  p.rect(x - 7, base - h + 2, 26, 1, t.shade);
  p.line(x, base - h - 4, x + 18, base - h + 2, t.shade);
  p.line(x, base - h - 4, x - 7, base - h + 2, t.shade);
  p.rect(x + 15, base - h + 3, 1, 9, t.shade);
}

/** Flats that were promised for next year, every year. */
function tower(p: Pix, x: number, w: number, h: number, base: number, t: Tones, seed: number): void {
  block(p, x, w, h, base, t);
  for (let y = base - h + 4; y < base - 3; y += 4) {
    for (let i = x + 2; i < x + w - 3; i += 3) if (chance(i + y, seed) < 0.6) p.rect(i, y, 1, 2, t.shade, 0.7);
  }
  if (chance(seed, 9) < 0.5) p.rect(x + 2, base - h - 3, 4, 3, t.shade);
  else p.rect(x + Math.round(w / 2), base - h - 6, 1, 6, t.shade);
}

/** The edge of the city: everything a taxi driver would point at. */
export function paintFar(p: Pix, t: Tones): void {
  const { w, h } = FAR;
  for (let x = -4, i = 0; x < w; i++) {
    const width = 10 + Math.floor(chance(i, 1) * 16);
    block(p, x, width, 12 + Math.floor(chance(i, 2) * 16), h, t);
    x += width - 1;
  }
  const towers = [[70, 14, 44], [86, 12, 52], [214, 13, 38], [356, 15, 58], [374, 12, 49], [389, 14, 62], [520, 13, 40], [566, 16, 46], [700, 14, 54], [718, 12, 43]];
  towers.forEach(([x, width, height], i) => tower(p, x, width, height, h, t, i));
  crane(p, 408, h, 66, t);
  crane(p, 548, h, 52, t);
  minar(p, 150, h, t);
  minar(p, 640, h, t);
  dome(p, 268, h, 17, t);
  dome(p, 470, h, 13, t);
  waterTower(p, 320, h, t);
  waterTower(p, 600, h, t);
}

const LIT = ['#ffd98a', '#ffbf66', '#fff0c4', '#a9dcf0'];
const solid = ({ w, data }: Pix, x: number, y: number): boolean => data[(y * w + x) * 4 + 3] > 0;

export const SPRAWL: Skyline = { w: 760, h: 150 };

type Blend = (from: string, to: string, share: number) => string;

/** Eleven million roofs, bigger and darker the nearer they come. */
export function paintSprawl(p: Pix, far: Tones, near: Tones, blend: Blend): void {
  const { w, h } = SPRAWL;
  p.rect(0, 0, w, h, far.face);
  for (let row = 0, y = 4; y < h + 14; row++) {
    const share = Math.min(1, y / h);
    const size = 9 + share * 17;
    const t = { light: blend(far.light, near.light, share), face: blend(far.face, near.face, share), shade: blend(far.shade, near.shade, share) };
    for (let x = -size * chance(row, 41); x < w;) x += someHouse(p, Math.round(x), Math.round(y), size, t, x + row * 7, blend);
    y += size * 0.62;
  }
}

/** A house in the crowd, or now and then a tree. Returns the room it takes. */
function someHouse(p: Pix, x: number, y: number, size: number, { light, face, shade }: Tones, seed: number, blend: Blend): number {
  if (chance(seed, 45) < 0.16) {
    p.oval(x + size * 0.3, y, size * 0.32, size * 0.3, blend(shade, '#2f5a3a', 0.35));
    return size * 0.6;
  }
  const width = Math.round(size * (0.7 + chance(seed, 42) * 0.9));
  const top = y - Math.round(size * (0.35 + chance(seed, 46) * 0.75));
  const wall = blend(face, chance(seed, 47) < 0.5 ? light : shade, chance(seed, 48) * 0.55);
  p.rect(x, top, width, SPRAWL.h - top, wall);
  p.rect(x, top, width, 1, light);
  p.rect(x + width - Math.max(1, Math.round(size / 9)), top + 1, Math.max(1, Math.round(size / 9)), SPRAWL.h - top, shade);
  if (chance(seed, 43) < 0.35) p.rect(x + 2, top - Math.round(size / 6), Math.round(size / 4), Math.round(size / 6), shade);
  const step = Math.max(3, Math.round(size / 4));
  for (let wx = x + 2; wx < x + width - 3; wx += step) if (chance(wx, seed) < 0.6) p.rect(wx, top + Math.round(size / 5), Math.max(1, Math.round(size / 11)), Math.max(1, Math.round(size / 8)), shade);
  return width + (chance(seed, 44) < 0.15 ? size * 0.2 : 0);
}

/** Windows of the far towers that are awake, one dot each. */
export function paintFarLights(p: Pix, row: Pix): void {
  const { w, h } = FAR;
  for (let i = 0; i < 520; i++) {
    const x = Math.floor(chance(i, 3) * w);
    const y = h - 3 - Math.floor(chance(i, 4) * 56);
    if (solid(row, x, y) && solid(row, x - 2, y) && solid(row, x + 2, y - 2)) p.dot(x, y, LIT[i % 4], 0.5 + chance(i, 5) * 0.5);
  }
  for (const [x, up] of [[89, 58], [395, 68], [408, 71], [706, 60]]) p.rect(x, h - up, 1, 2, '#ff5a4a');
}

function houses(p: Pix, t: Tones): void {
  const { w, h } = COLONY;
  for (let x = -6, i = 0; x < w; i++) {
    const width = 26 + Math.floor(chance(i, 11) * 24);
    const height = 17 + Math.floor(chance(i, 12) * 15);
    block(p, x, width, height, h, t);
    p.rect(x - 1, h - height - 2, width + 2, 2, t.light);
    p.rect(x - 1, h - height, width + 2, 1, t.shade);
    for (let wx = x + 4; wx < x + width - 5; wx += 7) if (chance(wx, 13) < 0.75) p.rect(wx, h - height + 6, 3, 5, t.shade);
    clutter(p, x, width, h - height - 2, t, i);
    x += width + (chance(i, 14) < 0.3 ? 5 : 0);
  }
}

/** Tanks, dishes, aerials and somebody's washing. */
function clutter(p: Pix, x: number, w: number, y: number, t: Tones, i: number): void {
  p.rect(x + 3, y - 6, 6, 6, t.shade);
  p.rect(x + 4, y - 7, 4, 1, t.shade);
  if (i % 2) p.rect(x + 11, y - 5, 6, 5, t.shade);
  if (i % 3 === 0) {
    p.rect(x + w - 6, y - 9, 1, 9, t.shade);
    for (let k = 0; k < 3; k++) p.rect(x + w - 9, y - 9 + k * 2, 7, 1, t.shade);
  }
  if (i % 3 === 1) {
    p.rect(x + 14, y - 5, w - 20, 1, t.light);
    for (let k = x + 15; k < x + w - 8; k += 5) p.rect(k, y - 4, 3, 3, k % 2 ? t.light : t.shade);
  }
  if (i % 4 === 2) p.oval(x + w - 9, y - 3, 3, 2, t.light);
}

function trees(p: Pix, t: Tones): void {
  for (let i = 0; i < 34; i++) {
    const x = Math.round(i * 23 + chance(i, 21) * 14);
    const r = 5 + Math.floor(chance(i, 22) * 4);
    p.oval(x, COLONY.h - 4, r, r - 1, t.shade);
    p.oval(x - 2, COLONY.h - 6, r - 3, r - 4, t.face);
  }
}

/** The elevated line, which is the only straight thing in West Delhi. */
function viaduct(p: Pix, t: Tones): void {
  const y = COLONY.h - TRACK_UP;
  p.rect(0, y, COLONY.w, 1, t.light);
  p.rect(0, y + 1, COLONY.w, 3, t.face);
  p.rect(0, y + 4, COLONY.w, 1, t.shade);
  for (let x = 18; x < COLONY.w; x += 44) {
    p.rect(x - 4, y + 5, 10, 1, t.shade);
    p.rect(x - 1, y + 5, 4, TRACK_UP, t.face);
    p.rect(x + 2, y + 5, 1, TRACK_UP, t.shade);
  }
}

/** The nearer roofs with the metro behind them. */
export function paintColony(p: Pix, t: Tones, lineTones: Tones): void {
  viaduct(p, lineTones);
  trees(p, t);
  houses(p, t);
}

export function paintColonyLights(p: Pix, row: Pix): void {
  const { w, h } = COLONY;
  for (let i = 0; i < 130; i++) {
    const x = Math.floor(chance(i, 31) * w);
    const y = h - 5 - Math.floor(chance(i, 32) * 17);
    if (!solid(row, x, y - 2) || !solid(row, x + 1, y - 4)) continue;
    p.rect(x, y, 2, 3, LIT[i % 4], 0.85);
    if (i % 5 === 0) p.oval(x, y, 3, 3, LIT[0], 0.14);
  }
}

const COACH = 22;
export const TRAIN = { w: COACH * 4, h: 7 } as const;

/** Four coaches seen from three kilometres away. */
export function paintTrain(p: Pix, lit: boolean): void {
  for (let i = 0; i < 4; i++) {
    const x = i * COACH;
    if (!lit) {
      p.rect(x, 0, COACH - 1, 6, '#c9d0d4');
      p.rect(x, 0, COACH - 1, 1, '#eef2f2');
      p.rect(x, 5, COACH - 1, 1, '#c0392f');
    }
    for (let k = 2; k < COACH - 3; k += 4) p.rect(x + k, 2, 3, 2, lit ? '#ffeeb0' : '#4a5a6c');
  }
}
