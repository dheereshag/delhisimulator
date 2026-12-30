import { mixColor } from '../../light.ts';
import type { Sky } from '../../weather.ts';
import { chance, INK } from '../gali/masonry.ts';
import type { Sheets } from '../gali/openings.ts';
import { archRows, awning, type PieceSet } from '../landmarks/kit.ts';
import type { Pix } from '../pix.ts';
import { cloud, cloudTones, hex, paintSky } from '../terrace/heavens.ts';
import { toneFor } from '../terrace/view.ts';

export { INK } from '../gali/masonry.ts';

/** Every place is one long picture, with a strip of sky and distance behind it that moves more slowly. */
export const STAGE = { w: 1040, h: 300, sky: 176 } as const;
/** Where buildings end and feet begin. */
export const GROUND = 152;

export type Job = (s: Sheets) => void;
export interface Standing { piece: string; x: number; y: number; flip?: boolean }

export interface Backdrop {
  /** Painted once per visit, a piece at a time. */
  far: readonly Job[];
  near: readonly Job[];
  pieces: PieceSet;
  /** Water that shows the distance upside down: where it is folded, and where the water starts. */
  water?: { axis: number; top: number };
  standing: readonly Standing[];
}

// --- The sky ---

function sunAt(minute: number): { x: number; y: number } | null {
  const share = (minute - 372) / 706;
  if (share < 0 || share > 1) return null;
  return { x: Math.round(60 + 320 * share), y: Math.round(112 - 118 * Math.sin(share * Math.PI) ** 0.8) };
}

/** The same sky as over his roof, with its own clouds in it. */
export function composeSky(p: Pix, minute: number, sky: Sky): void {
  const tone = toneFor(minute, sky);
  const at = sunAt(minute);
  const low = at ? Math.max(0, Math.min(1, (at.y - 34) / 60)) : 0;
  const power = at ? sky.sun * Math.min(1, 0.3 + low) : 0;
  paintSky(p, p.w, p.h, tone, at && power > 0.06 ? { ...at, reach: 90 + 90 * low, color: mixColor(0xfff2c0, 0xffa850, low), power } : undefined);
  const thick = Math.max(sky.smog, sky.dust, sky.fog * 0.6) > 0.35;
  if (at && !thick && sky.overcast < 0.6) p.oval(at.x, at.y, 9, 9, hex(mixColor(0xfffbe8, 0xffca70, low)));
  const cover = Math.max(sky.clouds, sky.overcast * 0.9);
  const tones = cloudTones(tone, at ? 1 : 0.2);
  for (const [i, [x, y, w, h]] of CLOUDS.entries()) if (cover > i * 0.16 + 0.08) stamp(p, x, y, w, h, i, tones);
}

const CLOUDS = [[250, 26, 104, 30], [20, 48, 70, 20], [430, 14, 84, 26], [150, 8, 60, 18], [350, 58, 66, 16]] as const;

function stamp(p: Pix, x: number, y: number, w: number, h: number, seed: number, tones: ReturnType<typeof cloudTones>): void {
  p.offset(x, y);
  cloud(w, h, seed + 3, tones).draw(p, 0);
  p.offset(0, 0);
}

// --- Surfaces ---

/** One colour that thickens from the top of a rectangle to its bottom, or the other way. */
export function fade(p: Pix, x: number, y: number, w: number, h: number, color: string, from: number, to: number): void {
  for (let j = 0; j < h; j++) p.rect(x, y + j, w, 1, color, from + (to - from) * (j / Math.max(1, h - 1)));
}

export type Tones = readonly [base: string, light: string, dark: string];

/** Slabs in running bond, no two quite the same colour. */
export function slabs(p: Pix, x: number, y: number, w: number, h: number, [base, light, dark]: Tones, [tw, th]: readonly [number, number], seed = 1): void {
  p.rect(x, y, w, h, base);
  for (let j = 0; j * th < h; j++) {
    for (let i = -1; i * tw < w; i++) {
      const left = x + i * tw + (j % 2 ? Math.floor(tw / 2) : 0);
      const roll = chance(i, j, seed);
      const [from, to] = [Math.max(x, left), Math.min(x + w, left + tw)];
      const tall = Math.min(th, h - j * th);
      if (to <= from) continue;
      if (roll > 0.55) p.rect(from, y + j * th, to - from, tall, roll > 0.78 ? light : dark, 0.16 + roll * 0.14);
      p.rect(from, y + j * th, to - from, 1, light, 0.35);
      if (left >= x) p.rect(left, y + j * th, 1, tall, dark, 0.65);
      if (tall === th) p.rect(from, y + j * th + th - 1, to - from, 1, dark, 0.6);
      if (roll > 0.965) p.line(from + 3, y + j * th + 2, from + 8, y + j * th + tall - 3, dark, 0.7);
    }
  }
  p.specks(x, y, w, h, [light, dark], Math.round(w * h * 0.012), seed, 0.5);
}

/** Lawn: mown stripes, tufts and what has blown onto it. */
export function lawn(p: Pix, x: number, y: number, w: number, h: number, [base, light, dark]: Tones, seed = 1): void {
  p.rect(x, y, w, h, base);
  for (let i = 0; i * 46 < w; i += 2) p.rect(x + i * 46, y, Math.min(46, w - i * 46), h, light, 0.12);
  p.specks(x, y, w, h, [dark, light], Math.round(w * h * 0.05), seed, 0.4);
  for (let i = 0; i < w * h / 130; i++) {
    const [tx, ty] = [x + Math.floor(chance(i, seed) * (w - 4)), y + 2 + Math.floor(chance(i, seed, 2) * (h - 3))];
    p.rect(tx, ty, 1, 2, dark, 0.7);
    p.rect(tx + 1, ty - 1, 1, 3, light, 0.8);
    p.rect(tx + 2, ty, 1, 2, dark, 0.6);
  }
}

/** The dark under whatever stands along the back. */
export const underWall = (p: Pix, x: number, y: number, w: number): void => fade(p, x, y, w, 9, INK, 0.42, 0);

/** Trees too far away to have leaves. */
export function treeLine(p: Pix, x: number, base: number, w: number, tall: number, [mid, light, dark]: Tones, seed: number): void {
  for (let i = 0; i < w; i += 7) {
    const r = Math.round(tall * (0.35 + 0.4 * chance(i, seed)));
    const cy = base - Math.round(tall * (0.45 + 0.3 * chance(i, seed, 4)));
    p.oval(x + i, cy, 7 + (r >> 2), r, dark);
    p.oval(x + i - 1, cy - 1, 6 + (r >> 2), Math.max(1, r - 2), mid);
    p.oval(x + i - 3, cy - Math.round(r * 0.4), 3, Math.max(1, Math.round(r * 0.35)), light);
  }
  p.rect(x, base - Math.round(tall * 0.3), w, Math.round(tall * 0.3), dark);
}

/** Puts out every light that something has since been painted in front of. */
export function onlyOn({ day, lit }: Sheets, panes: readonly string[]): void {
  const glass = new Set(panes.map(color => parseInt(color.slice(1), 16)));
  for (let i = 0; i < day.data.length; i += 4) {
    if (lit.data[i + 3] && !glass.has((day.data[i] << 16) | (day.data[i + 1] << 8) | day.data[i + 2])) lit.data[i + 3] = 0;
  }
}

// --- Openings ---

export interface Frame { stone: string; light: string; dark: string }

/** A pointed opening with a moulded edge. */
export function arch(s: Sheets, cx: number, base: number, w: number, h: number, { stone, light, dark }: Frame, inside: string, lamp?: string): void {
  const { day: p } = s;
  const top = base - h;
  for (const [i, half] of archRows(w + 6, h + 3).entries()) p.rect(cx - half, top - 3 + i, half * 2, 1, i % 5 ? stone : light);
  for (const [i, half] of archRows(w + 2, h + 1).entries()) p.rect(cx - half, top - 1 + i, half * 2, 1, dark);
  for (const [i, half] of archRows(w, h).entries()) {
    p.rect(cx - half, top + i, half * 2, 1, inside);
    p.rect(cx - half, top + i, Math.min(2, half), 1, INK, 0.45);
    if (lamp) s.lit.rect(cx - half, top + i, half * 2, 1, lamp, 0.3 + 0.55 * (i / h));
  }
}

export interface ShopFront {
  x: number; w: number; base: number; h?: number;
  sign: string; board: string; ink: string;
  cloth: readonly [string, string];
  inside?: string; lamp?: string;
  /** What is on the shelves and the counter. The origin is the bottom left corner of the opening. */
  goods: (p: Pix, x: number, base: number, w: number, h: number) => void;
}

/** A shop open to the street: dark inside, full to the edge, with its name over a striped awning. */
export function shopFront(s: Sheets, { x, w, base, h = 34, sign, board, ink, cloth, inside = '#33262a', lamp = '#ffc873', goods }: ShopFront): void {
  const { day: p, lit } = s;
  const top = base - h;
  p.rect(x - 1, top, w + 2, h, '#4c3a30');
  p.rect(x + 1, top, w - 2, h, inside);
  goods(p, x + 1, base, w - 2, h);
  p.rect(x + 1, top, w - 2, 7, INK, 0.4);
  lightRoom(s, x + 1, base, w - 2, h - 5, inside, lamp, () => goods(lit, x + 1, base, w - 2, h));
  awning(p, x - 3, top - 2, w + 6, 6, ...cloth);
  signBoard(s, x - 1, top - 13, w + 2, sign, board, ink);
}

/** A room after dark: the same things again, on the sheet that the night does not reach. The bottom stays free for whoever stands in front. */
export function lightRoom({ lit }: Sheets, x: number, base: number, w: number, h: number, inside: string, lamp: string, furnish: () => void): void {
  for (let i = 3; i > 0; i--) lit.rect(x - i, base - h - i, w + i * 2, h, lamp, 0.07);
  lit.rect(x, base - h, w, h, inside);
  furnish();
  lit.rect(x, base - h, w, h, lamp, 0.16);
  lit.clear(x - 4, base - 9, w + 8, 9);
}

export function signBoard({ day: p, lit }: Sheets, x: number, y: number, w: number, text: string, color: string, ink: string): void {
  p.rect(x + 1, y + 2, w, 10, INK, 0.4);
  p.box(x, y, w, 11, color, '#ffffff', INK);
  p.rect(x, y, w, 1, '#ffffff', 0.4);
  const left = Math.round(x + w / 2 - text.length * 2 + 0.5);
  p.text(left, y + 3, text, ink);
  lit.rect(x + 1, y + 1, w - 2, 9, color, 0.75);
  lit.text(left, y + 3, text, ink);
}

/** Heaps, jars, tins or folded cloth: a row of small things on a board. */
export function shelf(p: Pix, x: number, y: number, w: number, colors: readonly string[], [wide, tall]: readonly [number, number] = [3, 4]): void {
  for (let i = 0; i + wide <= w; i += wide + 1) {
    const h = tall - Math.floor(chance(i, y) * 2);
    const color = colors[Math.floor(chance(i, y, 3) * colors.length)];
    p.rect(x + i, y - h, wide, h, color);
    p.rect(x + i, y - h, 1, h, '#ffffff', 0.25);
  }
  p.rect(x, y, w, 1, '#a67a4e');
  p.rect(x, y + 1, w, 1, INK, 0.5);
}

/** Someone behind a counter, from the waist up. */
export function keeper(p: Pix, x: number, y: number, shirt: string, { skin = '#a87048', cap, hair = '#211b1a' }: { skin?: string; cap?: string; hair?: string } = {}): void {
  p.rect(x + 1, y, 6, 6, skin);
  p.rect(x + 1, y - 1, 6, 2, cap ?? hair);
  if (cap) p.rect(x, y + 1, 8, 1, cap);
  p.dot(x + 2, y + 3, INK);
  p.dot(x + 5, y + 3, INK);
  p.rect(x + 3, y + 5, 2, 1, '#6d3f28');
  p.rect(x - 1, y + 6, 10, 9, shirt);
  p.rect(x - 1, y + 6, 1, 9, INK, 0.3);
  p.rect(x + 1, y + 6, 2, 9, '#ffffff', 0.15);
}

/** People on the other side of a park: three pixels of shirt and a head. */
export function tinyFolk(p: Pix, x: number, y: number, w: number, count: number, seed: number, tall = 7): void {
  const cloths = ['#c8493c', '#e8dcc0', '#3f7d96', '#d8a13f', '#7a4a78', '#4f8a5a', '#e07a9a', '#33415e'];
  for (let i = 0; i < count; i++) {
    const [px, py] = [Math.round(x + chance(i, seed) * w), y - Math.round(chance(i, seed, 7) * 3)];
    p.rect(px, py - tall, 2, 2, '#6d4630');
    p.rect(px - 1, py - tall + 2, 4, Math.ceil(tall * 0.4), cloths[Math.floor(chance(i, seed, 9) * cloths.length)]);
    p.rect(px, py - Math.floor(tall * 0.35), 2, Math.floor(tall * 0.35), '#3a3238');
    p.rect(px - 1, py, 4, 1, INK, 0.25);
  }
}
