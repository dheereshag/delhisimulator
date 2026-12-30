import type { Pix, Sprite } from '../pix.ts';
import { INK } from './masonry.ts';

/** Something above the lane, with its corner on the plan. */
export interface Hung {
  id: string;
  x: number;
  y: number;
  sprite: Sprite;
  /** Cloth hides people, so it thins out over his head. */
  fades?: boolean;
  /** Swings a little when there is wind. */
  sways?: boolean;
}

type Point = readonly [x: number, y: number];

const sagAt = (t: number, sag: number): number => 4 * sag * t * (1 - t);

function strand(p: Pix, [ax, ay]: Point, [bx, by]: Point, sag: number, color: string, alpha = 1): void {
  const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    p.dot(ax + (bx - ax) * t, ay + (by - ay) * t + sagAt(t, sag), color, alpha);
  }
}

const WIRE = ['#1d1719', '#2c2830', '#3a2a2a', '#22303a', '#1d1719'];
const MARGIN = 6;

/** Nobody knows which one is whose. Everybody knows not to touch it. */
function bundle(id: string, a: Point, b: Point, count: number, sag: number, knot = false): Hung {
  const [left, top] = [Math.min(a[0], b[0]) - MARGIN, Math.min(a[1], b[1]) - MARGIN];
  const from: Point = [a[0] - left, a[1] - top];
  const to: Point = [b[0] - left, b[1] - top];
  return {
    id, x: left, y: top,
    sprite: {
      w: Math.abs(a[0] - b[0]) + MARGIN * 2, h: Math.abs(a[1] - b[1]) + MARGIN * 2 + sag,
      draw: (p) => {
        for (let i = 0; i < count; i++) strand(p, [from[0], from[1] + i % 3], [to[0], to[1] + (i * 3) % 7 - 3], sag * (0.15 + 0.85 * i / count), WIRE[i % WIRE.length], i % 3 ? 0.62 : 0.9);
        if (knot) coil(p, from[0] + (to[0] - from[0]) * 0.34, from[1] + (to[1] - from[1]) * 0.34 + sagAt(0.34, sag * 0.8));
      },
    },
  };
}

/** The spare length, kept in case the lane gets longer. */
function coil(p: Pix, x: number, y: number): void {
  for (const r of [4, 3]) for (let i = 0; i < 28; i++) p.dot(x + Math.cos(i / 4.4) * r, y + 3 + Math.sin(i / 4.4) * (r + 1), i % 5 ? INK : '#4a5a66');
}

interface Cloth { w: number; h: number; color: string; trim?: string; kind?: 'shirt' | 'sheet' | 'trousers' | 'sari' }

function piece(p: Pix, x: number, y: number, { w, h, color, trim = '#f3e6c4', kind = 'sheet' }: Cloth): void {
  if (kind === 'trousers') {
    p.rect(x, y, w, 4, color);
    for (const dx of [0, Math.ceil(w / 2) + 1]) p.rect(x + dx, y + 4, Math.floor(w / 2) - 1, h - 4, color);
  } else p.rect(x, y, w, h, color);
  if (kind === 'shirt') for (const dx of [-2, w]) p.rect(x + dx, y + 1, 2, 6, color);
  if (kind === 'sari') {
    for (let i = 2; i < w; i += 5) p.rect(x + i, y, 1, h, INK, 0.13);
    p.rect(x, y + h - 3, w, 2, trim);
    p.rect(x, y + Math.round(h / 2), w, 1, trim, 0.7);
  }
  if (kind === 'sheet') for (let i = 3; i < h - 1; i += 5) p.rect(x, y + i, w, 1, trim, 0.4);
  p.rect(x, y, w, 1, '#ffffff', 0.4);
  p.rect(x + w - 1, y + 1, 1, h - 1, INK, 0.25);
  p.rect(x, y + h, w, 1, INK, 0.3);
  for (const dx of [1, w - 2]) p.rect(x + dx, y - 1, 1, 2, '#e6c95a');
}

function washing(id: string, a: Point, b: Point, sag: number, cloths: readonly Cloth[]): Hung {
  const [left, top] = [Math.min(a[0], b[0]) - 3, Math.min(a[1], b[1]) - 3];
  const w = Math.abs(a[0] - b[0]) + 6;
  const tall = Math.max(...cloths.map(({ h }) => h));
  return {
    id, x: left, y: top, fades: true, sways: true,
    sprite: {
      w, h: Math.abs(a[1] - b[1]) + sag + tall + 6,
      draw: (p) => {
        const line = (x: number): number => {
          const t = (x + left - a[0]) / (b[0] - a[0]);
          return a[1] - top + (b[1] - a[1]) * t + sagAt(t, sag);
        };
        strand(p, [a[0] - left, a[1] - top], [b[0] - left, b[1] - top], sag, '#d9cba4');
        const gap = (w - 10 - cloths.reduce((sum, cloth) => sum + cloth.w, 0)) / (cloths.length + 1);
        let x = 5 + gap;
        for (const cloth of cloths) {
          piece(p, Math.round(x), Math.round(line(x + cloth.w / 2)), cloth);
          x += cloth.w + gap;
        }
      },
    },
  };
}

/** Blue plastic, three ropes and a brick. The sun comes through the holes. */
function tarp(id: string, x: number, y: number, w: number, h: number, color: string, light: string): Hung {
  return {
    id, x, y, fades: true,
    sprite: {
      w, h,
      draw: (p) => {
        for (let i = 0; i < w; i++) {
          const dip = Math.round(sagAt(i / w, 4));
          p.rect(i, dip, 1, h - 5, color, 0.94);
          if (i % 7 === 0) p.rect(i, dip, 1, h - 5, light, 0.4);
          p.dot(i, dip, light);
          p.rect(i, dip + h - 6, 1, 1, INK, 0.5);
        }
        for (const [px, py] of [[w * 0.3, h * 0.35], [w * 0.65, h * 0.6], [w * 0.5, h * 0.2]] as const) p.rect(Math.round(px), Math.round(py), 2, 1, '#fff0c0');
        p.box(Math.round(w * 0.42), 5, 5, 3, '#a4614a', '#c98a72', '#6b4034');
      },
    },
  };
}

/** Last year's kite, waiting for this year's. */
const kite: Sprite = {
  w: 13, h: 20,
  draw: (p) => {
    for (let i = 0; i < 6; i++) p.rect(6 - i, i, i * 2 + 1, 1, i % 2 ? '#d8437a' : '#e85a90');
    for (let i = 0; i < 6; i++) p.rect(1 + i, 6 + i, 11 - i * 2, 1, '#f0c84a');
    p.line(6, 0, 6, 11, INK, 0.5);
    for (let i = 0; i < 7; i++) p.dot(6 + (i % 3) - 1, 12 + i, '#d8437a');
  },
};

const crow: Sprite = {
  w: 9, h: 7,
  draw: (p) => {
    p.rect(2, 2, 5, 3, '#1b1a22');
    p.rect(5, 1, 3, 2, '#2b2a36');
    p.dot(8, 2, '#6b6763');
    p.line(0, 5, 2, 3, '#1b1a22');
    p.dot(6, 1, '#d8d2c0');
  },
};

const [RED, WHITE, SKY, MUSTARD, GREEN, PLUM] = ['#b8483a', '#ece4d0', '#5a94b4', '#d0a03c', '#5f8658', '#8a4a78'];

/** From the gate to the road. Anything over his head is hung so that the way ahead stays clear. */
export const HUNG: readonly Hung[] = [
  bundle('wires-gate', [94, 70], [206, 178], 5, 22, true),
  washing('line-gate', [90, 74], [152, 66], 7, [
    { w: 9, h: 11, color: WHITE, kind: 'shirt' }, { w: 13, h: 16, color: SKY }, { w: 7, h: 14, color: '#3f4f6a', kind: 'trousers' }, { w: 9, h: 10, color: MUSTARD, kind: 'shirt' },
  ]),
  washing('sari', [214, 60], [252, 57], 4, [{ w: 20, h: 26, color: '#c0447a', trim: '#f0c84a', kind: 'sari' }]),
  bundle('wires-brothers', [304, 66], [430, 172], 6, 24, true),
  washing('line-brothers', [300, 58], [404, 54], 7, [
    { w: 15, h: 16, color: GREEN }, { w: 9, h: 11, color: RED, kind: 'shirt' }, { w: 9, h: 11, color: RED, kind: 'shirt' }, { w: 7, h: 14, color: '#4a4a55', kind: 'trousers' }, { w: 14, h: 18, color: WHITE },
  ]),
  tarp('tarp-cut', 429, 186, 29, 30, '#3a78a8', '#7fb8dc'),
  bundle('wires-cut', [430, 238], [458, 246], 5, 5),
  washing('line-cut', [430, 288], [457, 286], 3, [{ w: 8, h: 10, color: PLUM, kind: 'shirt' }, { w: 9, h: 13, color: MUSTARD }]),
  bundle('wires-phones', [458, 262], [566, 382], 5, 22, true),
  washing('line-tap', [540, 262], [598, 256], 6, [{ w: 14, h: 17, color: WHITE }, { w: 9, h: 11, color: GREEN, kind: 'shirt' }, { w: 13, h: 15, color: SKY }]),
  bundle('wires-court', [560, 270], [706, 300], 6, 20, true),
  washing('line-court', [640, 306], [708, 300], 7, [{ w: 11, h: 14, color: MUSTARD }, { w: 9, h: 11, color: SKY, kind: 'shirt' }, { w: 14, h: 18, color: PLUM, trim: '#f0c84a', kind: 'sari' }, { w: 7, h: 13, color: '#3f4f6a', kind: 'trousers' }]),
  washing('line-second', [712, 402], [743, 400], 3, [{ w: 9, h: 12, color: GREEN }, { w: 10, h: 14, color: RED }]),
  bundle('wires-second', [712, 436], [744, 444], 5, 5),
  tarp('tarp-second', 711, 456, 33, 26, '#c08a3a', '#e8bf78'),
  bundle('wires-front', [744, 494], [884, 572], 5, 14, true),
  washing('line-front', [806, 452], [866, 456], 6, [{ w: 9, h: 11, color: WHITE, kind: 'shirt' }, { w: 9, h: 11, color: WHITE, kind: 'shirt' }, { w: 7, h: 13, color: '#4a5a7a', kind: 'trousers' }, { w: 12, h: 15, color: SKY }]),
  bundle('wires-mouth', [904, 424], [998, 496], 6, 14, true),
  { id: 'kite', x: 378, y: 128, sprite: kite },
  { id: 'crow-1', x: 164, y: 121, sprite: crow }, { id: 'crow-2', x: 636, y: 291, sprite: crow }, { id: 'crow-3', x: 934, y: 477, sprite: crow },
];

const BULBS = ['#ffd06a', '#ff8a6a', '#8fe0a0', '#8fc8ff', '#ff9ad0'];

/** Festival lights, one string per street and a second one to win. */
function lights(id: string, a: Point, b: Point, sag: number): Hung {
  const [left, top] = [Math.min(a[0], b[0]) - MARGIN, Math.min(a[1], b[1]) - MARGIN];
  const steps = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6);
  return {
    id, x: left, y: top,
    sprite: {
      w: Math.abs(a[0] - b[0]) + MARGIN * 2, h: Math.abs(a[1] - b[1]) + MARGIN * 2 + sag, frames: 2,
      draw: (p, frame) => {
        strand(p, [a[0] - left, a[1] - top], [b[0] - left, b[1] - top], sag, '#3f5a3a');
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const [x, y] = [a[0] - left + (b[0] - a[0]) * t, a[1] - top + (b[1] - a[1]) * t + sagAt(t, sag) + 1];
          const on = i % 2 === frame;
          if (on) p.oval(x, y + 1, 2, 2, BULBS[i % BULBS.length], 0.3);
          p.rect(x, y, 1, 2, BULBS[i % BULBS.length], on ? 1 : 0.55);
        }
      },
    },
  };
}

export const FAIRY: readonly Hung[] = [
  lights('fairy-gate', [92, 98], [230, 106], 12), lights('fairy-inner', [230, 106], [430, 100], 16), lights('fairy-cut', [430, 256], [458, 256], 6),
  lights('fairy-middle', [458, 294], [600, 300], 12), lights('fairy-court', [600, 300], [740, 296], 12), lights('fairy-second', [712, 420], [743, 420], 6), lights('fairy-front', [744, 470], [962, 470], 16),
];
