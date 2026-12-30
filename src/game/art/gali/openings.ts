import { Pix } from '../pix.ts';
import { chance, drips, INK, type Wash } from './masonry.ts';

/** The lane by day, and on a second sheet only what shines after dark. */
export interface Sheets { day: Pix; lit: Pix }

export const sheets = (w: number, h: number): Sheets => ({ day: new Pix(w, h), lit: new Pix(w, h) });

const CLOTHS = ['#b0563f', '#3f7d96', '#6b8a4a', '#c79a3c', '#7a4a78', '#d8cdb2'];
const LAMPS = ['#ffcb72', '#ffd98a', '#ffb65a', '#cfe8ff'];

/** What a lit window lets out: the pane itself, and a little on the wall around it. */
export function shineAt({ lit }: Sheets, x: number, y: number, w: number, h: number, color: string): void {
  p3(lit, x, y, w, h, color);
  lit.rect(x, y, w, h, color, 0.86);
  lit.rect(x + 1, y + 1, Math.max(1, w - 3), 1, '#fff6d8', 0.6);
}

function p3(lit: Pix, x: number, y: number, w: number, h: number, color: string): void {
  for (let i = 3; i > 0; i--) lit.rect(x - i, y - i, w + i * 2, h + i * 2, color, 0.07);
}

/** A barred window with a shutter that no longer meets the other one. */
export function window(s: Sheets, x: number, y: number, w: number, h: number, wash: Wash, seed: number, lamp = true): void {
  const { day: p } = s;
  const cloth = CLOTHS[Math.floor(chance(seed, 1) * CLOTHS.length)];
  p.rect(x - 2, y - 2, w + 4, h + 4, '#574133');
  p.rect(x - 2, y - 2, w + 4, 1, '#8a6a51');
  p.rect(x, y, w, h, '#2a2c34');
  p.rect(x, y, w, 2, INK, 0.5);
  const drawn = 2 + Math.floor(chance(seed, 2) * (w - 4));
  for (let i = 0; i < drawn; i++) p.rect(x + i, y + 1, 1, h - 1 - (i % 3 === 1 ? 1 : 0), cloth, i % 3 ? 1 : 0.75);
  if (lamp) shineAt(s, x, y, w, h, LAMPS[Math.floor(chance(seed, 4) * LAMPS.length)]);
  for (let i = 2; i < w; i += 3) {
    p.rect(x + i, y, 1, h, '#4b4440');
    if (lamp) s.lit.rect(x + i, y, 1, h, '#2a1c1c', 0.7);
  }
  p.rect(x - 3, y + h + 2, w + 6, 2, '#a89e90');
  p.rect(x - 3, y + h + 3, w + 6, 1, '#6d655c');
  drips(p, x - 2, y + h + 4, w + 4, seed);
  if (chance(seed, 6) > 0.5) shutters(p, x, y, w, h, wash);
}

function shutters(p: Pix, x: number, y: number, w: number, h: number, wash: Wash): void {
  for (const left of [x - 7, x + w + 2]) {
    p.rect(left, y - 1, 5, h + 2, wash.dark);
    p.rect(left, y - 1, 1, h + 2, wash.light);
    for (let j = 1; j < h; j += 3) p.rect(left + 1, y + j, 3, 1, INK, 0.35);
  }
}

/** Pierced brick, for stairs and bathrooms: air in, eyes out. */
export function lattice(s: Sheets, x: number, y: number, w: number, h: number, wash: Wash): void {
  const { day: p } = s;
  p.rect(x - 1, y - 1, w + 2, h + 2, wash.dark);
  for (let j = 0; j < h; j += 4) for (let i = 0; i < w; i += 4) {
    p.rect(x + i, y + j, 3, 3, INK);
    p.rect(x + i, y + j, 1, 1, wash.light);
    s.lit.rect(x + i, y + j, 3, 3, '#ffb45a', 0.55);
  }
}

export interface DoorPaint { leaf: string; light: string; dark: string }
export const PAINTS = {
  blue: { leaf: '#2f6a8a', light: '#6fa8c8', dark: '#1f4560' }, green: { leaf: '#3f7058', light: '#74a486', dark: '#274a3b' },
  maroon: { leaf: '#7a3540', light: '#ad6470', dark: '#4c1f29' }, wood: { leaf: '#77502f', light: '#a67a4e', dark: '#4a301d' },
} as const satisfies Record<string, DoorPaint>;

/** Two leaves, a high sill against the drain, and a step made of whatever was left over. */
export function door(s: Sheets, cx: number, base: number, { leaf, light, dark }: DoorPaint, open = false, w = 18, h = 31): void {
  const { day: p } = s;
  const [x, y] = [cx - w / 2, base - h];
  p.rect(x - 2, y - 2, w + 4, h + 2, '#d0c3a6');
  p.rect(x - 2, y - 2, w + 4, 1, '#f0e6cc');
  p.rect(x + w + 1, y - 1, 1, h + 1, '#8f8267');
  p.rect(x, y, w, h, open ? '#231c20' : leaf);
  if (open) shineAt(s, x + 3, y + 2, w - 6, h - 4, '#ffc06a');
  for (const [side, tilt] of [[0, 0], [1, open ? 1 : 0]] as const) {
    const wide = open ? 4 : w / 2;
    const left = side ? x + w - wide : x;
    p.rect(left, y, wide, h, tilt ? dark : leaf);
    p.rect(left, y, 1, h, light);
    if (!open) for (const [dy, tall] of [[3, 9], [15, 11]]) p.box(left + 2, y + dy, wide - 4, tall, dark, INK, light);
  }
  if (!open) {
    p.rect(cx - 1, y, 1, h, INK, 0.7);
    p.rect(cx + 1, y + 14, 2, 1, '#d8b35e');
  }
  p.box(x - 3, base - 3, w + 6, 3, '#9d9385', '#c9bda8', '#5e564e');
}

export function grille(p: Pix, cx: number, base: number, w = 20, h = 32): void {
  const [x, y] = [cx - w / 2, base - h];
  p.rect(x - 2, y - 2, w + 4, h + 2, '#4a3226');
  p.rect(x - 2, y - 2, w + 4, 1, '#7a5a44');
  p.rect(x, y, w, h, '#1f1b20');
  for (let i = 0; i < w; i += 3) {
    p.rect(x + i, y, 1, h, '#5f7f88');
    p.dot(x + i, y, '#9cc0c6');
  }
  for (const dy of [1, 13, 26]) p.rect(x, y + dy, w, 1, '#86a6ac');
}

/** A shelf of concrete with a railing, two people's washing and a plant that nobody planted. */
export function balcony(s: Sheets, x: number, y: number, w: number, h: number, wash: Wash, seed: number): void {
  const { day: p } = s;
  p.rect(x, y, w, h, wash.dark);
  p.rect(x, y, w, 7, INK, 0.38);
  p.rect(x, y, 2, h, INK, 0.25);
  const doorLeft = chance(seed, 11) > 0.5;
  const doorX = doorLeft ? x + 5 : x + w - 15;
  p.rect(doorX, y + 5, 10, h - 5, '#4a3226');
  p.rect(doorX + 1, y + 6, 8, 11, '#2c2a31');
  p.rect(doorX + 1, y + 19, 8, h - 20, '#6b4a34');
  shineAt(s, doorX + 1, y + 6, 8, 11, '#ffc873');
  if (w > 34) window(s, doorLeft ? x + w - 18 : x + 6, y + 7, 12, 10, wash, seed + 3);
  railing(p, x - 2, y + h - 11, w + 4, 11, seed);
}

const RAILS = ['#2f3338', '#3f5f58', '#6b3a34'];

function railing(p: Pix, x: number, y: number, w: number, h: number, seed: number): void {
  const iron = RAILS[seed % RAILS.length];
  for (let i = 1; i < w; i += 3) p.rect(x + i, y, 1, h, iron);
  p.rect(x, y - 1, w, 1, '#8c8784');
  p.rect(x, y, w, 1, iron);
  p.rect(x, y + 5, w, 1, iron);
  hangings(p, x + 3, y - 1, w - 8, seed);
  p.rect(x - 1, y + h, w + 2, 4, '#a0968a');
  p.rect(x - 1, y + h, w + 2, 1, '#d4c9b6');
  p.rect(x - 1, y + h + 3, w + 2, 1, '#5e564e');
  p.rect(x, y + h + 4, w, 3, INK, 0.3);
}

/** Whatever has been put over a railing to dry. */
export function hangings(p: Pix, x: number, y: number, w: number, seed: number): void {
  for (let at = 0, i = 0; at < w - 6; i++) {
    const roll = chance(seed, i, 20);
    const wide = 5 + Math.floor(roll * 6);
    if (roll > 0.35) {
      const color = CLOTHS[Math.floor(chance(seed, i, 21) * CLOTHS.length)];
      const tall = 5 + Math.floor(chance(seed, i, 22) * 7);
      p.rect(x + at, y, wide, tall, color);
      p.rect(x + at, y, wide, 1, '#ffffff', 0.35);
      p.rect(x + at + wide - 1, y + 1, 1, tall - 1, INK, 0.3);
      p.rect(x + at, y + tall - 2, wide, 1, i % 2 ? '#f3e6c4' : INK, 0.35);
    }
    at += wide + 2 + Math.floor(chance(seed, i, 23) * 5);
  }
}

/** A tin box full of straw and water that thinks it is air conditioning. */
export function cooler(p: Pix, x: number, y: number): void {
  p.box(x, y, 14, 12, '#a9b0aa', '#d9ded6', '#6d746f');
  for (let i = 2; i < 12; i += 2) p.rect(x + i, y + 2, 1, 8, '#7c5a34');
  p.rect(x + 1, y + 12, 2, 4, '#4b4440');
  p.rect(x + 11, y + 12, 2, 4, '#4b4440');
  p.rect(x + 5, y + 12, 1, 8, '#3a5a52', 0.5);
}

export function board(p: Pix, x: number, y: number, lines: readonly string[], color: string, ink: string, rim = '#3a2a24'): void {
  const w = Math.max(...lines.map(({ length }) => length)) * 4 + 5;
  const h = lines.length * 7 + 3;
  p.rect(x + 1, y + 2, w, h, INK, 0.35);
  p.rect(x, y, w, h, rim);
  p.rect(x + 1, y + 1, w - 2, h - 2, color);
  p.rect(x + 1, y + 1, w - 2, 1, '#ffffff', 0.35);
  for (const [i, line] of lines.entries()) p.text(x + 3, y + 3 + i * 7, line, ink);
}

/** Straight on the plaster, by somebody whose brother owns a brush. */
export function painted(p: Pix, x: number, y: number, lines: readonly string[], ink: string, ground?: string): void {
  const w = Math.max(...lines.map(({ length }) => length)) * 4 + 3;
  if (ground) p.rect(x - 2, y - 2, w, lines.length * 7 + 2, ground, 0.8);
  for (const [i, line] of lines.entries()) p.text(x, y + i * 7, line, ink);
}

export function poster(p: Pix, x: number, y: number, color: string, words?: string): void {
  const w = words ? words.length * 4 + 3 : 9;
  p.rect(x, y, w, 12, color);
  p.rect(x, y, w, 1, '#ffffff', 0.4);
  p.rect(x + w - 1, y + 8, 1, 4, INK, 0.35);
  if (words) p.text(x + 2, y + 2, words, '#5a2a2a');
  else p.oval(x + 4, y + 4, 2, 2, '#8a4a34');
  p.rect(x + 2, y + 9, w - 4, 1, INK, 0.4);
}
