import type { Pix } from '../pix.ts';
import type { Rect } from '../../map.ts';
import { INK } from '../landmarks/kit.ts';

/** One address. Everything is measured from its left edge and, going down, from the top of the sheet. */
export interface Facade {
  draw: (p: Pix) => void;
  /** Glass with somebody's lamps behind it after dark. */
  panes: readonly Rect[];
  /** Lanterns, spots and lit letters. */
  lamps?: readonly (readonly [x: number, y: number])[];
  /** Whatever else shines at night. */
  lit?: (p: Pix) => void;
}

/** The ground line of every house. */
export const FOOT = 188;

export interface Wall { base: string; light: string; dark: string }

/** A plain wall that was not cheap: a light top edge, a shaded right side, and joints where the stone meets. */
export function block(p: Pix, x: number, y: number, w: number, { base, light, dark }: Wall, joint = 0, bottom = FOOT): void {
  const h = bottom - y;
  p.rect(x, y, w, h, base);
  for (let row = joint; joint && row < h; row += joint) p.rect(x, y + row, w, 1, dark, 0.4);
  p.rect(x, y, 2, h, light);
  p.rect(x + w - 3, y, 3, h, dark);
  p.rect(x, y, w, 2, light);
  p.rect(x, bottom - 3, w, 3, dark);
}

/** The top of a wall, stepping out over it. */
export function cornice(p: Pix, x: number, y: number, w: number, { base, light, dark }: Wall): void {
  p.rect(x - 2, y, w + 4, 2, light);
  p.rect(x - 1, y + 2, w + 2, 3, base);
  p.rect(x, y + 5, w, 1, dark);
  p.rect(x, y + 6, w, 2, dark, 0.35);
}

/** Plate glass with the sky in it. */
export function glass(p: Pix, [x, y, w, h]: Rect, frame = '#3a3530', tone: readonly [dark: string, mid: string, light: string] = ['#26414c', '#3c6470', '#8fc0c4']): void {
  p.rect(x - 1, y - 1, w + 2, h + 2, frame);
  for (let row = 0; row < h; row++) p.rect(x, y + row, w, 1, row < h * 0.45 ? tone[1] : tone[0]);
  for (let row = 0; row < h; row++) for (const [from, wide] of [[w * 0.72, 3], [w * 0.72 + 6, 1]]) {
    const at = x + Math.round(from - row * 0.6);
    for (let i = 0; i < wide; i++) if (at + i >= x && at + i < x + w) p.dot(at + i, y + row, tone[2], 0.55);
  }
  p.rect(x, y, w, 1, INK, 0.35);
}

export function doors(p: Pix, cx: number, w: number, h: number, frame: string, handle = '#e9c46a'): void {
  const [x, y] = [cx - w / 2, FOOT - h];
  p.rect(x - 2, y - 2, w + 4, h + 2, frame);
  glass(p, [x, y, w / 2 - 1, h - 1], frame);
  glass(p, [x + w / 2 + 1, y, w / 2 - 1, h - 1], frame);
  for (const dx of [-3, 2]) p.rect(cx + dx, y + h / 2 - 2, 1, 7, handle);
  p.rect(x - 4, FOOT - 1, w + 8, 2, '#efe7d6');
}

/** A carriage lamp on a bracket. */
export function lantern(p: Pix, x: number, y: number): void {
  p.rect(x - 1, y - 2, 3, 1, '#2a2622');
  p.rect(x - 1, y - 1, 3, 4, '#ffe2a0');
  p.rect(x + 1, y - 1, 1, 4, '#caa15a');
  p.rect(x - 1, y + 3, 3, 1, '#2a2622');
}

/** A round column with a base and a cap. */
export function column(p: Pix, x: number, top: number, w = 6, bottom = FOOT): void {
  p.rect(x, top, w, bottom - top, '#ece4d2');
  p.rect(x, top, 2, bottom - top, '#fffaf0');
  p.rect(x + w - 2, top, 2, bottom - top, '#bfb39d');
  for (const y of [top, bottom - 3]) p.box(x - 1, y, w + 2, 3, '#f6efdf', '#ffffff', '#b5a992');
}

/** A date palm in a tub, for places that want to look like a holiday. */
export function palm(p: Pix, x: number, foot: number, tall: number): void {
  for (let i = 0; i < tall; i++) p.rect(x + Math.round(Math.sin(i / 9)), foot - i, 3, 1, i % 4 ? '#8a6a48' : '#6b4f36');
  const top = foot - tall;
  for (const [dx, dy] of [[-13, 3], [-12, -4], [-6, -9], [1, -10], [8, -8], [14, -3], [14, 4], [-9, 8], [10, 9]] as const) {
    p.line(x + 1, top, x + 1 + dx, top + dy, '#2f6a44');
    p.line(x + 1, top - 1, x + dx, top + dy - 1, '#58984e');
    p.dot(x + 1 + dx, top + dy + 1, '#2f6a44');
  }
}

/** Panes with somebody at home. */
export function warm(p: Pix, [x, y, w, h]: Rect, seed: number): void {
  if (seed % 5 === 3) return;
  p.rect(x, y, w, h, seed % 3 ? '#ffcf7a' : '#ffe0a4', 0.72);
  p.rect(x, y + Math.floor(h * 0.6), w, Math.ceil(h * 0.4), '#e8954a', 0.3);
  p.rect(x - 1, y - 1, w + 2, h + 2, '#ffb75a', 0.12);
}

export function halo(p: Pix, x: number, y: number): void {
  for (const [r, alpha] of [[9, 0.08], [6, 0.13], [3, 0.3]] as const) p.oval(x, y, r, r, '#ffcf86', alpha);
  p.rect(x - 1, y - 1, 3, 3, '#fff3cf');
}

export const night = (p: Pix, { panes, lamps = [], lit }: Facade): void => {
  for (const [i, pane] of panes.entries()) warm(p, pane, i);
  for (const [x, y] of lamps) halo(p, x, y);
  lit?.(p);
};
