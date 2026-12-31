import type { Rect } from '../../map.ts';
import { Pix, type Sprite } from '../pix.ts';

export const INK = '#1d1719';

export interface Lamp { x: number; y: number; scale: number; tint?: number }

/** Something that stands in the city, with everything the map needs to know about it. Offsets are from the middle of its feet. */
export interface Piece extends Sprite {
  solid?: readonly Rect[];
  /** Width of the soft shadow under it. */
  shade?: number;
  lamps?: readonly Lamp[];
  /** What shines after dark: lit windows and bulbs, on a canvas of the same size. */
  lit?: (p: Pix) => void;
}

export type PieceSet = Record<string, Piece>;

/** Centred text in the 3x5 font. */
export function label(p: Pix, cx: number, y: number, text: string, color: string): void {
  p.text(Math.round(cx - text.length * 2 + 0.5), y, text, color);
}

/** The same font at twice the size, for names that must be read from across the road. */
export function title(p: Pix, cx: number, y: number, text: string, color: string, shadow?: string): void {
  const small = new Pix(text.length * 4, 5);
  small.text(0, 0, text, color);
  const left = Math.round(cx - text.length * 4 + 1);
  for (const [offset, ink] of [[1, shadow], [0, color]] as const) {
    for (let i = 0; ink && i < small.w * small.h; i++) {
      if (small.data[i * 4 + 3]) p.rect(left + (i % small.w) * 2 + offset, y + Math.floor(i / small.w) * 2 + offset, 2, 2, ink);
    }
  }
}

/** A painted board with a border. */
export function board(p: Pix, x: number, y: number, w: number, h: number, color: string, text: string, ink: string, rim = INK): void {
  p.rect(x, y, w, h, rim);
  p.rect(x + 1, y + 1, w - 2, h - 2, color);
  p.rect(x + 1, y + 1, w - 2, 1, '#ffffff', 0.3);
  label(p, x + w / 2, y + Math.floor((h - 5) / 2), text, ink);
}

/** Running-bond bricks. */
export function bricks(p: Pix, x: number, y: number, w: number, h: number, color: string, mortar: string, light: string): void {
  p.rect(x, y, w, h, color);
  for (let row = 0; row * 4 < h; row++) {
    p.rect(x, y + row * 4 + 3, w, Math.min(1, h - row * 4 - 3), mortar);
    for (let i = row % 2 ? 4 : 0; i < w; i += 8) {
      p.rect(x + i, y + row * 4, 1, Math.min(3, h - row * 4), mortar);
      if ((i * 7 + row * 5) % 3 === 0) p.rect(x + i + 1, y + row * 4, Math.min(6, w - i - 1), 1, light);
    }
  }
}

/** Corrugated iron with a rusty edge. */
export function tin(p: Pix, x: number, y: number, w: number, h: number, color: string, light: string, dark: string): void {
  p.rect(x, y, w, h, color);
  for (let i = 0; i < w; i += 4) {
    p.rect(x + i, y, 1, h, light);
    p.rect(x + i + 2, y, 1, h, dark);
  }
  p.rect(x, y, w, 1, light);
  p.rect(x, y + h - 2, w, 2, dark);
  p.specks(x, y, w, h, ['#9a5a34', '#7d4529'], Math.round(w * h * 0.05), w + h, 0.7);
}

/** A scalloped cloth awning, seen from above and in front. */
export function awning(p: Pix, x: number, y: number, w: number, h: number, color: string, stripe: string): void {
  for (let i = 0; i < w; i += 6) {
    const width = Math.min(6, w - i);
    const cloth = (i / 6) % 2 ? stripe : color;
    p.rect(x + i, y, width, h, cloth);
    p.rect(x + i + 1, y + h, width - 2, 1, cloth);
  }
  p.rect(x, y, w, 1, '#ffffff', 0.45);
  for (let i = 0; i < 3; i++) p.rect(x, y + h - 3 + i, w, 1, INK, 0.1 + i * 0.08);
}

/** Bulbs hanging on a sagging wire. Returns where they are, so the lit picture can match. */
export function bulbs(x1: number, y1: number, x2: number, y2: number, sag: number, gap = 7): Array<[number, number]> {
  const count = Math.max(1, Math.round((x2 - x1) / gap));
  return Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count;
    return [Math.round(x1 + (x2 - x1) * t), Math.round(y1 + (y2 - y1) * t + 4 * sag * t * (1 - t))];
  });
}

export function wire(p: Pix, x1: number, y1: number, x2: number, y2: number, sag: number, color = '#2a2326'): void {
  for (let x = x1; x <= x2; x++) {
    const t = (x - x1) / Math.max(1, x2 - x1);
    p.dot(x, y1 + (y2 - y1) * t + 4 * sag * t * (1 - t), color);
  }
}

const FESTIVE = ['#ffce5a', '#ff7a4a', '#7fe6c8', '#ff6d92'];

/** The glow of a row of bulbs, for a `lit` picture. */
export function shine(p: Pix, points: ReadonlyArray<readonly [number, number]>, colors = FESTIVE): void {
  for (const [i, [x, y]] of points.entries()) {
    const color = colors[i % colors.length];
    p.oval(x, y + 1, 3, 3, color, 0.16);
    p.oval(x, y + 1, 2, 2, color, 0.3);
    p.rect(x, y, 1, 2, '#fff8d8');
  }
}

/** A mass of leaves lit from the top left. */
export function leaves(p: Pix, cx: number, cy: number, rx: number, ry: number, tones: readonly [dark: string, mid: string, light: string, tip: string], seed = 1): void {
  const [dark, mid, light, tip] = tones;
  p.oval(cx, cy, rx, ry, dark);
  p.oval(cx - 1, cy - 1, rx - 1, ry - 2, mid);
  const clumps = Math.round(rx * ry / 9);
  for (let i = 0; i < clumps; i++) {
    const angle = i * 2.4 + seed;
    const far = Math.sqrt((i + 0.5) / clumps) * 0.82;
    const x = Math.round(cx + Math.cos(angle) * rx * far);
    const y = Math.round(cy + Math.sin(angle) * ry * far);
    const lit = (cx - x) / rx + (cy - y) / ry;
    p.oval(x, y + 1, 2, 1, dark, 0.7);
    p.rect(x - 2, y - 1, 4, 2, lit > 0.1 ? light : mid);
    p.rect(x - 1, y - 2, 2, 1, lit > 0.45 ? tip : light);
  }
}

/** A clay pot with something green in it. */
export function pot(p: Pix, x: number, y: number, leaf = '#4f8245', flower?: string): void {
  p.rect(x + 1, y + 5, 5, 4, '#b5673f');
  p.rect(x, y + 4, 7, 2, '#d08255');
  p.rect(x + 5, y + 6, 1, 3, '#7d4029');
  p.oval(x + 3, y + 2, 3, 2, leaf);
  p.rect(x + 1, y + 1, 2, 1, '#8fc060');
  if (flower) for (const [dx, dy] of [[1, 0], [4, 1], [3, 3]]) p.dot(x + dx, y + dy, flower);
}

/** Half-widths of a pointed arch, row by row from the top. */
export function archRows(w: number, h: number): number[] {
  return Array.from({ length: h }, (_, i) => Math.min(w / 2, Math.round(Math.sqrt((i + 0.6) / Math.min(h, w * 0.6)) * w / 2)));
}

/** A pointed arch with a rim. */
export function pointedArch(p: Pix, cx: number, y: number, w: number, h: number, rim: string, inside: string, border = 2): void {
  for (const [i, half] of archRows(w, h).entries()) p.rect(cx - half, y + i, half * 2, 1, rim);
  for (const [i, half] of archRows(w - border * 2, h - border).entries()) p.rect(cx - half, y + border + i, half * 2, 1, inside);
}

/** The knob on top of a dome: a pot, a ball and a point. */
export function finial(p: Pix, x: number, y: number, light: string, dark: string): void {
  p.rect(x - 2, y - 2, 5, 2, dark);
  p.rect(x - 1, y - 5, 3, 3, light);
  p.rect(x + 1, y - 5, 1, 3, dark);
  p.rect(x, y - 8, 1, 3, light);
}
