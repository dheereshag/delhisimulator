import { chance, damp, INK, rawBrick, WASH, type WashId } from './masonry.ts';
import { tank } from './houses.ts';
import { shineAt, window, type Sheets } from './openings.ts';

const CROWD: readonly WashId[] = ['cement', 'cream', 'brick', 'sea', 'ochre', 'lilac', 'leaf', 'rose', 'cement', 'indigo'];

const FLOOR = ['#958c7f', '#a3957f', '#8a857e', '#9c7a68', '#8f9086'];

/** One house among the thousand that are not on this lane: a roof, and as much wall as the next one leaves visible. */
function block(s: Sheets, x: number, y: number, w: number, deep: number, tall: number, seed: number): void {
  const { day: p } = s;
  const id = CROWD[Math.floor(chance(seed, 1) * CROWD.length)];
  const wash = WASH[id];
  p.rect(x, y, w, deep, FLOOR[Math.floor(chance(seed, 2) * FLOOR.length)]);
  p.specks(x, y, w, deep, ['#a69d8f', '#7f776b', '#6b645a'], Math.round(w * deep * 0.06), seed, 0.6);
  p.rect(x + 3, y + 3, w - 6, 4, INK, 0.22);
  for (const [px, py, pw, ph] of [[x, y, w, 3], [x, y, 3, deep], [x + w - 3, y, 3, deep], [x, y + deep - 3, w, 3]] as const) p.rect(px, py, pw, ph, wash.light);
  p.rect(x, y + deep - 1, w, 1, wash.dark);
  onRoof(s, x + 4, y + 5, w - 8, deep - 9, seed);
  if (id === 'brick') rawBrick(p, x, y + deep, w, tall);
  else p.rect(x, y + deep, w, tall, wash.base);
  p.rect(x, y + deep, w, 2, INK, 0.3);
  p.rect(x + w - 1, y + deep, 1, tall, INK, 0.4);
  for (let i = 0; i < w - 16; i += 19) if (tall > 20) window(s, x + 6 + i, y + deep + 7, 9, 10, wash, seed * 5 + i, chance(seed, i, 9) > 0.45);
  damp(p, x, y + deep + tall, w, 10, seed);
}

type Clutter = (s: Sheets, x: number, y: number, w: number, h: number, seed: number) => void;

const tanks: Clutter = ({ day: p }, x, y, w, _h, seed) => {
  tank(p, x + 1, y, '#24272c');
  if (w > 30) tank(p, x + 15, y + 1, seed % 2 ? '#2f5f8a' : '#24272c');
  p.line(x + 6, y + 13, x + w - 4, y + 13, '#5b5750');
};

/** A string bed, for the nine months when the roof is the bedroom. */
const cot: Clutter = ({ day: p }, x, y, w, h) => {
  const [cx, cy] = [x + Math.max(0, Math.round(w / 2) - 12), y + Math.max(0, Math.round(h / 2) - 5)];
  p.rect(cx + 1, cy + 10, 22, 2, INK, 0.3);
  p.box(cx, cy, 24, 11, '#c9b48a', '#8a5f3a', '#6b4528');
  for (let i = 2; i < 22; i += 3) p.line(cx + i, cy + 1, cx + i + 2, cy + 9, '#a08a60');
  p.rect(cx + 2, cy + 2, 6, 7, '#b0563f');
};

const washing: Clutter = ({ day: p }, x, y, w, h, seed) => {
  const line = y + Math.round(h * 0.35);
  p.rect(x, line - 3, 1, 9, '#5b4a3a');
  p.rect(x + w - 1, line - 3, 1, 9, '#5b4a3a');
  p.rect(x, line - 2, w, 1, '#3a3335');
  for (let at = 2, i = 0; at < w - 8; i++) {
    const wide = 5 + Math.floor(chance(seed, i, 12) * 9);
    const tall = 6 + Math.floor(chance(seed, i, 13) * 7);
    p.rect(x + at, line - 1, Math.min(wide, w - at - 2), tall, ['#c0564a', '#e8e2d0', '#4a7ba8', '#d8a13f', '#5f8a5a', '#a05a86'][Math.floor(chance(seed, i, 14) * 6)]);
    p.rect(x + at, line + tall, Math.min(wide, w - at - 2), 1, INK, 0.25);
    at += wide + 2;
  }
};

const garden: Clutter = ({ day: p }, x, y, w, h, seed) => {
  for (let i = 0; i < w - 6; i += 8) {
    const py = y + h - 8 - (i % 3);
    p.box(x + i, py + 3, 6, 5, i % 16 ? '#a8593a' : '#d8cdb2', '#cf8a62', '#6b3424');
    p.oval(x + i + 3, py, 3, 3, chance(seed, i) > 0.5 ? '#55803f' : '#6b9a4a');
    p.dot(x + i + 2, py - 1, '#a8c86a');
    if (chance(seed, i, 2) > 0.6) p.dot(x + i + 4, py - 2, '#e85a7a');
  }
};

/** The door to the stairs, in its own small house. */
const stairhead: Clutter = (s, x, y, _w, h) => {
  const { day: p } = s;
  const tall = Math.min(h, 24);
  p.rect(x, y - 4, 18, tall, '#a39a8b');
  p.rect(x, y - 4, 18, 2, '#cfc6b4');
  p.rect(x + 17, y - 4, 1, tall, INK, 0.4);
  p.rect(x + 5, y + 2, 8, tall - 6, '#5a4232');
  p.rect(x + 5, y + 2, 1, tall - 6, '#8a6a4c');
  shineAt(s, x + 8, y - 1, 2, 1, '#ffd98a');
};

/** Somebody's pigeons, and somebody's whole Sunday. */
const loft: Clutter = ({ day: p }, x, y, w) => {
  p.box(x, y, Math.min(w, 24), 13, '#8a6a42', '#b08a5a', '#5a4228');
  for (let i = 2; i < Math.min(w, 24) - 4; i += 5) {
    p.rect(x + i, y + 3, 4, 4, '#241d1c');
    p.rect(x + i + 1, y + 4, 2, 2, i % 2 ? '#c9cdd4' : '#7f8a9a');
  }
};

const CLUTTER: readonly Clutter[] = [tanks, washing, cot, garden, stairhead, loft, washing, tanks];

function onRoof(s: Sheets, x: number, y: number, w: number, h: number, seed: number): void {
  if (h < 14) return;
  const first = Math.floor(chance(seed, 21) * CLUTTER.length);
  if (w < 46) return CLUTTER[first](s, x, y, w, h, seed);
  const half = Math.floor(w / 2) - 2;
  CLUTTER[first](s, x, y, half, h, seed);
  CLUTTER[(first + 3) % CLUTTER.length](s, x + half + 4, y, half, h, seed + 1);
}

/** Fills a piece of the plan with other people's houses, the far ones first. */
export function roofscape(s: Sheets, left: number, top: number, right: number, bottom: number, seed: number): void {
  s.day.rect(left, top, right - left, bottom - top, '#2b2529');
  for (let y = top, row = 0; y < bottom; row++) {
    const deep = 34 + Math.floor(chance(seed, row) * 16);
    const tall = 26 + Math.floor(chance(seed, row, 2) * 14);
    for (let x = left, i = 0; x < right; i++) {
      const w = Math.min(right - x, 44 + Math.floor(chance(seed + row, i, 3) * 34));
      const rest = right - x - w;
      const wide = rest > 0 && rest < 30 ? w + rest : w;
      const drop = row ? Math.floor(chance(seed + row, i, 4) * 9) : 0;
      block(s, x, y - drop, wide - 2, Math.min(deep, bottom - y + drop), Math.max(0, Math.min(tall, bottom - y - deep + drop)), seed * 31 + row * 7 + i);
      x += wide;
    }
    y += deep + tall;
  }
}
