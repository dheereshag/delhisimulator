import type { Kind } from '../life/flowers.ts';
import { INK } from './landmarks/kit.ts';
import type { Pix, Sprite } from './pix.ts';

/** Petal, petal in the light, petal in the shade, and the middle. */
interface Bloom { petal: string; light: string; dark: string; heart: string }
export const BLOOMS: Record<Kind, Bloom> = {
  marigold: { petal: '#f29a1f', light: '#ffc64a', dark: '#c4631a', heart: '#d9781c' },
  rose: { petal: '#cf2f4a', light: '#f0647a', dark: '#8f1a34', heart: '#7a1530' },
  jasmine: { petal: '#fbf8ea', light: '#ffffff', dark: '#d8d8bc', heart: '#f0dc8a' },
  hibiscus: { petal: '#e8415a', light: '#ff7f86', dark: '#ae2544', heart: '#ffd95a' },
  sunflower: { petal: '#f7c52f', light: '#ffe27a', dark: '#d08f1c', heart: '#5a3520' },
  lantana: { petal: '#f0709a', light: '#ffd35c', dark: '#c34a86', heart: '#ffb03a' },
  bougainvillea: { petal: '#d23a94', light: '#f272ba', dark: '#94246f', heart: '#ffe9c9' },
};

const LEAF = { dark: '#2c5533', mid: '#43783f', light: '#6a9f4e', tip: '#93bf62' } as const;
const DRY = { petal: '#a08256', light: '#bda174', dark: '#75603f', heart: '#5f4c34' } as const;
const DRY_LEAF = { dark: '#5c5234', mid: '#7a6d43', light: '#94854f', tip: '#a8985e' } as const;

const bloomOf = (kind: Kind, wilted: boolean): Bloom => wilted ? DRY : BLOOMS[kind];

/** One open flower, by its middle. */
export function blossom(p: Pix, x: number, y: number, kind: Kind, wilted = false): void {
  const { petal, light, dark, heart } = bloomOf(kind, wilted);
  if (kind === 'jasmine') {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) p.dot(x + dx, y + dy, petal);
    return p.dot(x, y, heart);
  }
  if (kind === 'lantana') {
    p.rect(x - 1, y - 1, 3, 2, petal);
    p.dot(x, y - 1, light);
    p.dot(x + 1, y, light);
    return p.dot(x - 1, y, dark);
  }
  if (kind === 'sunflower' || kind === 'hibiscus') {
    p.rect(x - 1, y - 2, 3, 5, petal);
    p.rect(x - 2, y - 1, 5, 3, petal);
    p.rect(x - 1, y - 2, 2, 1, light);
    p.dot(x - 2, y - 1, light);
    p.rect(x, y + 2, 2, 1, dark);
    p.rect(x - (kind === 'sunflower' ? 1 : 0), y - (kind === 'sunflower' ? 1 : 0), kind === 'sunflower' ? 3 : 1, kind === 'sunflower' ? 3 : 1, heart);
    return kind === 'hibiscus' ? p.dot(x + 1, y + 1, heart) : p.dot(x - 1, y - 1, '#7c4c2c');
  }
  p.rect(x - 1, y - 1, 3, 3, petal);
  p.rect(x - 1, y - 1, 2, 1, light);
  p.rect(x, y + 1, 2, 1, dark);
  p.dot(x, y, kind === 'marigold' ? light : heart);
}

// --- Plants ---

type Place = readonly [x: number, y: number];
/** Frames of a plant: open, open with the wind in it, and nothing left. */
export const PLANT = { open: 0, wind: 1, bare: 2 } as const;

/** Leaves in three heaps, lit from the top left, with their feet on the ground. */
function mound(p: Pix, x: number, y: number, w: number, h: number, seed: number): void {
  const [third, low] = [Math.max(3, Math.floor(w / 4)), y + Math.ceil(h * 0.62)];
  const heaps = [[x + third, low - 1 - seed % 2, third], [x + w - third - 1, low, third], [x + Math.floor(w / 2), y + Math.floor(h * 0.45), third + 1]] as const;
  for (const [cx, cy, r] of heaps) p.oval(cx, cy, r, Math.min(r, y + h - cy), LEAF.dark);
  p.rect(x + 2, low, w - 4, y + h - low, LEAF.dark);
  for (const [cx, cy, r] of heaps) p.oval(cx - 1, cy - 1, r - 1, Math.max(1, Math.min(r - 1, y + h - cy - 1)), LEAF.mid);
  for (let i = 0; i < w * h / 7; i++) {
    const [dx, dy] = [(i * 37 + seed * 11) % (w - 4) + 2, (i * 23 + seed * 5) % (h - 2) + 1];
    const filled = heaps.some(([cx, cy, r]) => Math.hypot(x + dx - cx, y + dy - cy) < r - 1);
    if (filled) p.rect(x + dx, y + dy, 2, 1, dy < h / 3 && dx < w * 0.6 ? LEAF.tip : dy < h * 0.6 ? LEAF.light : LEAF.dark);
  }
}

function flowersOn(p: Pix, kind: Kind, places: readonly Place[], frame: number): void {
  if (frame === PLANT.bare) return;
  places.forEach(([x, y], i) => blossom(p, x + (frame === PLANT.wind && i % 2 ? 1 : 0), y, kind));
}

/** What is still green when somebody has been here: the stalks. */
function stalks(p: Pix, places: readonly Place[], frame: number): void {
  if (frame === PLANT.bare) for (const [x, y] of places) p.dot(x, y, LEAF.tip);
}

const bush = (kind: Kind, w: number, h: number, places: readonly Place[], seed: number): Sprite => ({
  w: w + 4, h: h + 5, frames: 3, outline: true,
  draw: (p, frame) => {
    mound(p, 2, 3, w, h, seed);
    flowersOn(p, kind, places, frame);
    stalks(p, places, frame);
  },
});

/** Taller than most people, and heavier on one side of the day than on the other. */
const sunflowers: Sprite = {
  w: 24, h: 30, frames: 3, outline: true,
  draw: (p, frame) => {
    for (const [x, top, i] of [[6, 9, 0], [12, 5, 1], [18, 10, 2]] as const) {
      const lean = frame === PLANT.wind && i !== 1 ? 1 : 0;
      p.rect(x, top + 2, 1, 27 - top, LEAF.mid);
      for (let y = top + 6; y < 26; y += 5) {
        p.line(x, y, x - 3, y - 2, LEAF.light);
        p.line(x, y + 2, x + 3, y, LEAF.dark);
      }
      if (frame !== PLANT.bare) blossom(p, x + lean, top, 'sunflower');
      else p.rect(x - 1, top + 1, 2, 2, LEAF.tip);
    }
  },
};

/** Comes over the top of a wall and down the other side. */
const overWall: Sprite = {
  w: 46, h: 30, frames: 3,
  draw: (p, frame) => {
    const fall = (x: number): number => 9 + Math.round(6 * Math.sin(x * 0.55) + 5 * Math.sin(x * 0.21 + 1));
    for (let x = 2; x < 44; x++) {
      const [top, bottom] = [4 - Math.round(2 * Math.sin(x * 0.3)), 4 + Math.max(4, fall(x))];
      p.rect(x, top, 1, bottom - top, x % 3 ? LEAF.mid : LEAF.dark);
      if (x % 4 === 0) p.dot(x, top, LEAF.tip);
    }
    if (frame === PLANT.bare) return p.specks(3, 3, 40, 10, [LEAF.light, LEAF.tip, BLOOMS.bougainvillea.dark], 60, 5);
    const { petal, light, dark } = BLOOMS.bougainvillea;
    for (let i = 0; i < 46; i++) {
      const x = 3 + (i * 17) % 39;
      const y = 3 + (i * 7 + x) % Math.max(4, fall(x) - 1);
      const sway = frame === PLANT.wind && i % 3 === 0 ? 1 : 0;
      p.rect(x + sway, y, 3, 2, i % 3 === 0 ? dark : petal);
      p.rect(x + sway, y, 2, 1, i % 3 === 0 ? petal : light);
    }
  },
};

/** A tin that oil came in, and what somebody has grown in it. */
const potted = (kind: Kind, tin: string, light: string, dark: string, places: readonly Place[]): Sprite => ({
  w: 16, h: 22, frames: 3, outline: true,
  draw: (p, frame) => {
    p.box(4, 13, 8, 8, tin, light, dark);
    p.rect(5, 16, 6, 2, light);
    mound(p, 2, 4, 12, 10, kind.length * 3);
    flowersOn(p, kind, places, frame);
    stalks(p, places, frame);
  },
});

export const plants = {
  'plant-marigold': bush('marigold', 20, 9, [[6, 5], [11, 4], [16, 6], [8, 9], [14, 9], [19, 9]], 3),
  'plant-rose': bush('rose', 18, 13, [[6, 7], [12, 4], [16, 8], [10, 11]], 8),
  'plant-jasmine': bush('jasmine', 20, 14, [[6, 6], [11, 4], [16, 6], [8, 10], [13, 9], [18, 11], [5, 12]], 12),
  'plant-hibiscus': bush('hibiscus', 20, 16, [[7, 7], [15, 6], [11, 13]], 17),
  'plant-lantana': bush('lantana', 22, 10, [[6, 6], [11, 5], [17, 6], [8, 10], [14, 10], [20, 10]], 23),
  'plant-sunflower': sunflowers,
  'plant-bougainvillea': overWall,
  'pot-marigold': potted('marigold', '#4f7fa6', '#86b3cf', '#2e4f6e', [[5, 6], [10, 5], [8, 10]]),
  'pot-rose': potted('rose', '#c9a13a', '#ecd06a', '#876422', [[6, 6], [11, 8]]),
  'pot-jasmine': potted('jasmine', '#b0563f', '#d88862', '#6f2f26', [[5, 6], [10, 5], [7, 10], [12, 9]]),
  'pot-hibiscus': potted('hibiscus', '#6f8a5a', '#a0b884', '#43573a', [[7, 6], [11, 11]]),
} as const satisfies Record<string, Sprite>;
export type PlantArt = keyof typeof plants;

// --- In his hand and in the glass ---

/** One stem, held at the bottom. */
export const stem = (kind: Kind): Sprite => ({
  w: 9, h: 12, outline: true,
  draw: p => {
    p.rect(4, 4, 1, 7, LEAF.mid);
    p.dot(5, 8, LEAF.light);
    if (kind === 'jasmine' || kind === 'lantana' || kind === 'bougainvillea') for (const [x, y] of [[3, 5], [6, 4]] as const) blossom(p, x, y, kind);
    blossom(p, 4, 3, kind);
  },
});

const FAN: readonly Place[] = [[6, 4], [3, 6], [9, 6], [5, 8], [8, 9]];

/** Up to five flowers show, whatever is behind them. */
export const bunch = (kinds: readonly Kind[], wilted: boolean, tied: boolean): Sprite => ({
  w: 13, h: 17, outline: true,
  draw: p => {
    const leaf = wilted ? DRY_LEAF : LEAF;
    const shown = kinds.slice(0, FAN.length);
    shown.forEach((_, i) => p.line(FAN[i][0], FAN[i][1], 6, 13, leaf.mid));
    p.rect(5, 12, 3, 4, leaf.dark);
    p.dot(5, 14, leaf.light);
    if (shown.length > 2) p.rect(4, 9, 5, 2, leaf.light);
    shown.forEach((kind, i) => blossom(p, FAN[i][0], FAN[i][1] + (wilted ? 1 : 0), kind, wilted));
    if (tied) {
      p.rect(5, 12, 3, 1, '#f3ead2');
      p.dot(8, 13, '#f3ead2');
    }
  },
});

/** A tea glass with water in it, and today's best. */
export const glassOf = (kinds: readonly Kind[], wilted: boolean): Sprite => ({
  w: 13, h: 18, outline: true,
  draw: p => {
    const leaf = wilted ? DRY_LEAF : LEAF;
    kinds.slice(0, FAN.length).forEach((_, i) => p.line(FAN[i][0], FAN[i][1], 6, 12, leaf.mid));
    p.rect(4, 11, 5, 6, '#b9d8de');
    p.rect(4, 13, 5, 3, wilted ? '#9fa88a' : '#8fc3d2');
    p.rect(4, 11, 1, 6, '#f3fbfb');
    p.line(6, 12, 6, 15, leaf.dark);
    kinds.slice(0, FAN.length).forEach((kind, i) => blossom(p, FAN[i][0], FAN[i][1] + Number(wilted), kind, wilted));
  },
});

/** One petal, turning over as it falls. */
export const petal = (kind: Kind): Sprite => ({
  w: 3, h: 3, frames: 3,
  draw: (p, frame) => {
    const { petal: color, light, dark } = BLOOMS[kind];
    if (frame === 0) { p.rect(0, 1, 3, 1, color); p.dot(0, 1, light); }
    else if (frame === 1) { p.rect(1, 0, 1, 2, color); p.dot(0, 1, dark); }
    else p.rect(0, 1, 2, 2, light);
  },
});

/** Small, and only for a second. */
export const heart: Sprite = {
  w: 9, h: 8, outline: true,
  draw: p => {
    p.rect(1, 1, 3, 3, '#ef5a72');
    p.rect(5, 1, 3, 3, '#ef5a72');
    p.rect(2, 3, 5, 2, '#ef5a72');
    p.rect(3, 5, 3, 1, '#d23f5e');
    p.dot(4, 6, '#d23f5e');
    p.dot(2, 1, '#ffc3cb');
  },
};

/** Things on the shelf, whole and in pieces on the floor. */
export const breakables: Record<string, Sprite> = Object.fromEntries((['cup', 'clock', 'jar', 'book'] as const).map((id): [string, Sprite] => ['break-' + id, {
  w: 13, h: 10, frames: 2, outline: true,
  draw: (p, frame) => (frame ? BROKEN : WHOLE)[id](p),
}]));

type Draw = (p: Pix) => void;
const WHOLE: Record<'cup' | 'clock' | 'jar' | 'book', Draw> = {
  cup: p => { p.box(4, 4, 5, 5, '#e6e0cf', '#ffffff', '#b3aa94'); p.rect(5, 6, 3, 1, '#4f7fa6'); },
  clock: p => { p.oval(6, 5, 3, 3, '#c4463a'); p.oval(6, 5, 2, 2, '#f6f0df'); p.rect(6, 4, 1, 2, INK); p.dot(7, 5, INK); p.dot(4, 1, '#c4463a'); p.dot(8, 1, '#c4463a'); },
  jar: p => { p.box(4, 3, 5, 6, '#b98746', '#dcb271', '#7f572a'); p.rect(4, 2, 5, 1, '#cf4a3a'); },
  book: p => { p.box(3, 4, 8, 5, '#4a6b9a', '#7f9fc6', '#2c4366'); p.rect(4, 8, 6, 1, '#f1ead8'); },
};
const BROKEN: typeof WHOLE = {
  cup: p => { for (const [x, y, w] of [[1, 8, 3], [5, 7, 3], [9, 8, 2]] as const) p.rect(x, y, w, 1, '#e6e0cf'); p.dot(6, 6, '#ffffff'); p.dot(3, 7, '#4f7fa6'); },
  clock: p => { p.rect(2, 6, 6, 3, '#c4463a'); p.rect(3, 6, 4, 2, '#f6f0df'); p.dot(5, 7, INK); p.dot(10, 8, '#c9a13a'); p.dot(9, 6, '#c9a13a'); },
  jar: p => { p.oval(6, 7, 5, 1, '#b98746'); p.rect(2, 6, 3, 2, '#dcb271'); p.rect(9, 7, 2, 1, '#cf4a3a'); p.dot(7, 6, '#8a5c2c'); },
  book: p => { p.rect(1, 7, 5, 2, '#4a6b9a'); p.rect(6, 6, 5, 3, '#4a6b9a'); p.rect(2, 6, 4, 1, '#f1ead8'); p.rect(6, 5, 4, 1, '#f1ead8'); },
};
