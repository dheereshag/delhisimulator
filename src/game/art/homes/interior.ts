import type { MarketId } from '../../life/property/homes.ts';
import { STAGES } from '../../places.ts';
import { mix } from '../figure/solid.ts';
import { planks } from '../furniture/surfaces.ts';
import { INK } from '../landmarks/kit.ts';
import { Pix } from '../pix.ts';
import { bathroom } from './bathroom.ts';
import { BETWEEN, GLASS, LEVEL, partitions, roomsOf, type Room } from './plan.ts';

const { top: TOP, floor: FLOOR, rooms: ROOMS, bottom: BOTTOM } = LEVEL;
const TALL = FLOOR - TOP;

interface Style {
  /** Paint of the living room, the bedroom and the spare room, and the darker band at the foot of all of them. */
  main: string; bed: string; spare: string; trim: string;
  floor: 'mosaic' | 'tiles' | 'wood' | 'marble';
  tile: string;
  /** Behind the glass. */
  view: 'lane' | 'ring' | 'roofs' | 'lawn';
}

export const STYLES: Record<MarketId, Style> = {
  kitchenette: { main: '#8fb0b4', bed: '#8fb0b4', spare: '#8fb0b4', trim: '#4d6c78', floor: 'mosaic', tile: '#e4e6dc', view: 'lane' },
  flat: { main: '#d9b98c', bed: '#9fb59a', spare: '#c9a9a0', trim: '#8a5a44', floor: 'tiles', tile: '#d8e2de', view: 'ring' },
  floor: { main: '#cfc4ae', bed: '#8ea3b8', spare: '#b9a7c0', trim: '#6b4a3a', floor: 'wood', tile: '#dfe6e4', view: 'roofs' },
  villa: { main: '#e6ddcc', bed: '#c7b8c6', spare: '#b8c4b4', trim: '#a08a5c', floor: 'marble', tile: '#f0ece2', view: 'lawn' },
};

const shade = (color: string, amount: number): string => mix(color, amount < 0 ? INK : '#ffffff', Math.abs(amount));

// --- Floors ---

function tiles(p: Pix, x: number, y: number, w: number, h: number, [a, b, line]: readonly [string, string, string], size: number): void {
  for (let j = 0; j < h; j += size) for (let i = 0; i < w; i += size) {
    const [tw, th] = [Math.min(size, w - i), Math.min(size, h - j)];
    p.rect(x + i, y + j, tw, th, (i + j) / size % 2 ? a : b);
    p.rect(x + i, y + j, tw, 1, line);
    p.rect(x + i, y + j, 1, th, line);
  }
}

function floor(p: Pix, x: number, w: number, kind: Style['floor']): void {
  const h = BOTTOM - FLOOR;
  if (kind === 'wood') planks(p, x, FLOOR, w, h);
  if (kind === 'tiles') tiles(p, x, FLOOR, w, h, ['#cdbfa6', '#c6b79c', '#b3a386'], 18);
  if (kind === 'mosaic') {
    p.rect(x, FLOOR, w, h, '#a89c8c');
    p.specks(x, FLOOR, w, h, ['#c9bda8', '#7e7468', '#b5826a', '#8b9a94'], w * 5, 5);
    for (let i = 36; i < w; i += 44) p.rect(x + i, FLOOR, 1, h, '#8b8072');
    for (let j = 32; j < h; j += 36) p.rect(x, FLOOR + j, w, 1, '#8b8072');
  }
  if (kind === 'marble') marble(p, x, w, h);
  for (let i = 0; i < 5; i++) p.rect(x, FLOOR + i, w, 1, INK, 0.24 - i * 0.045);
}

function marble(p: Pix, x: number, w: number, h: number): void {
  tiles(p, x, FLOOR, w, h, ['#ded6c8', '#e5dece', '#c9bfac'], 24);
  for (let i = 0; i < w; i += 13) {
    const y = FLOOR + 8 + (i * 29) % (h - 16);
    p.line(x + i, y, x + i + 8 + i % 7, y - 5 + i % 9, '#c3b8a6', 0.6);
  }
  for (let i = 12; i < w; i += 24) p.rect(x + i - 3, ROOMS - 1, 6, 6, '#8a6a4c', 0.75);
}

// --- Walls ---

function wall(p: Pix, { x, w }: Room, color: string, trim: string, grand: boolean): void {
  p.rect(x, TOP, w, TALL, color);
  p.specks(x, TOP, w, TALL - 10, [shade(color, 0.14), shade(color, -0.08)], w * 2, w, 0.5);
  p.rect(x, TOP, w, 2, shade(color, -0.35));
  p.rect(x, TOP + 2, w, 1, shade(color, 0.3));
  p.rect(x, FLOOR - 5, w, 5, trim);
  p.rect(x, FLOOR - 5, w, 1, shade(trim, 0.3));
  if (!grand) return;
  p.rect(x, TOP + 3, w, 4, '#d8c48e');
  for (let i = 2; i < w; i += 6) p.rect(x + i, TOP + 4, 3, 2, '#a88f52');
}

function kitchen(p: Pix, { x, w }: Room, { main, trim, tile }: Style): void {
  wall(p, { x, w }, main, trim, false);
  p.rect(x, FLOOR - 30, w, 25, tile);
  for (let j = 0; j < 25; j += 6) p.rect(x, FLOOR - 30 + j, w, 1, shade(tile, -0.18));
  for (let j = 0; j < 4; j++) for (let i = j % 2 ? 4 : 0; i < w; i += 8) p.rect(x + i, FLOOR - 30 + j * 6, 1, 6, shade(tile, -0.18));
  // One cupboard for the things that he will own one day
  const cup = Math.min(30, w - 32);
  p.box(x + 2, TOP + 4, cup, 14, shade(trim, 0.12), shade(trim, 0.4), shade(trim, -0.3));
  p.rect(x + 2 + cup / 2, TOP + 5, 1, 12, shade(trim, -0.3));
  for (const dx of [-3, 3]) p.rect(x + 2 + cup / 2 + dx, TOP + 11, 1, 3, '#e8d9b0');
}

/** The end of a wall that runs towards us, and its shadow on the floor. */
function partition(p: Pix, x: number, color: string, end: number): void {
  const [light, dark] = [shade(color, 0.32), shade(color, -0.3)];
  p.rect(x + BETWEEN, FLOOR, 5, end - FLOOR + 3, INK, 0.16);
  p.rect(x, TOP, BETWEEN, end - TALL - TOP, light);
  p.rect(x, TOP, 1, end - TALL - TOP, '#ffffff', 0.4);
  p.rect(x + BETWEEN - 1, TOP, 1, end - TALL - TOP, dark, 0.6);
  p.rect(x, end - TALL, BETWEEN, TALL, color);
  p.rect(x, end - TALL, BETWEEN, 1, light);
  p.rect(x + BETWEEN - 1, end - TALL, 1, TALL, dark, 0.7);
  p.rect(x, end - 5, BETWEEN, 5, dark);
}

// --- Glass and what is behind it ---

type Sky = 'day' | 'night';

function outside(p: Pix, x: number, y: number, w: number, h: number, view: Style['view'], sky: Sky): void {
  const [high, low] = sky === 'day' ? ['#a9c6d2', '#e6dcc0'] : ['#141a38', '#4a3f60'];
  for (let j = 0; j < h; j++) p.rect(x, y + j, w, 1, mix(high, low, j / h));
  if (view === 'lawn') return lawn(p, x, y, w, h, sky);
  const far = sky === 'day' ? '#b9ad9c' : '#2f2f50';
  for (let i = 0, n = 0; i < w; n++) {
    const wide = Math.min(w - i, 6 + (n * 5) % 7);
    const high = Math.round(h * (view === 'roofs' ? 0.2 : 0.34)) + (n * 7) % 9;
    p.rect(x + i, y + h - high, wide, high, n % 2 ? far : shade(far, -0.15));
    for (let j = 3; j < high - 1; j += 4) if ((n + j) % 3) p.rect(x + i + 2, y + h - high + j, 2, 2, sky === 'day' ? '#7f8a90' : '#ffcf7a');
    i += wide;
  }
  if (view === 'roofs') p.line(x + 6, y + 9, x + 13, y + 4, sky === 'day' ? '#c44d44' : '#6a4a5a');
}

function lawn(p: Pix, x: number, y: number, w: number, h: number, sky: Sky): void {
  const [grass, hedge] = sky === 'day' ? ['#8fae5c', '#56803f'] : ['#26364a', '#1c2a3c'];
  p.rect(x, y + h - 14, w, 14, grass);
  for (let i = 0; i < w; i += 7) p.oval(x + i + 3, y + h - 15, 4, 4, hedge);
  p.oval(x + w * 0.3, y + h - 24, 7, 9, hedge);
  p.rect(x + w * 0.3, y + h - 16, 2, 6, '#6a4a34');
}

/** Sliding doors. The balcony behind them has a rail, and somebody else’s washing beside it. */
function glassDoors(p: Pix, x: number, w: number, { view, trim }: Style, sky: Sky): void {
  const [y, h] = [TOP + 9, TALL - 11];
  outside(p, x, y, w, h, view, sky);
  if (view !== 'lawn') for (let i = 2; i < w; i += 5) p.rect(x + i, y + h - 13, 1, 13, sky === 'day' ? '#5f6a70' : '#20202e');
  if (view !== 'lawn') p.rect(x, y + h - 14, w, 2, sky === 'day' ? '#7f8a90' : '#2c2c3e');
  p.line(x + 5, y + h - 4, x + 14, y + 5, '#ffffff', 0.28);
  p.line(x + 8, y + h - 4, x + 17, y + 5, '#ffffff', 0.18);
  const frame = shade(trim, 0.45);
  for (const dx of [-2, Math.round(w / 2) - 1, w]) p.rect(x + dx, y - 2, 2, h + 4, frame);
  p.rect(x - 2, y - 2, w + 4, 2, frame);
  p.rect(x - 2, y + h, w + 4, 2, shade(frame, -0.25));
}

// --- Rooms that he has not furnished ---

function spare(p: Pix, { x, w }: Room, grand: boolean): void {
  p.rect(x + 6, FLOOR + 2, 34, 50, INK, 0.14);
  p.box(x + 5, FLOOR - 12, 32, 14, '#8a5a3c', '#b98556', '#5a3826');
  p.box(x + 5, FLOOR + 2, 32, 42, grand ? '#d8c8d8' : '#c9b48a', '#f0e6d0', '#8a7450');
  p.rect(x + 5, FLOOR + 14, 32, 30, grand ? '#8a6a8a' : '#6f8fa0');
  for (let j = 0; j < 30; j += 6) p.rect(x + 5, FLOOR + 14 + j, 32, 1, '#ffffff', 0.25);
  p.box(x + 11, FLOOR + 4, 20, 8, '#f2ecdc', '#ffffff', '#c4b9a0');
  p.rect(x + 5, FLOOR + 44, 32, 3, '#5a3826');
  // Something with a lid, where every family keeps the family
  p.box(x + w - 28, FLOOR + 1, 22, 12, '#4f6d8a', '#86a8c0', '#2f465c');
  p.rect(x + w - 19, FLOOR + 5, 4, 3, '#d8b85c');
  p.box(x + w - 26, TOP + 14, 18, 14, '#5a4030', '#8a6a4c', '#3a281e');
  p.rect(x + w - 24, TOP + 16, 14, 10, '#c9d6cc');
  p.line(x + w - 23, TOP + 25, x + w - 16, TOP + 18, '#7f9a6a');
}

/** What only money has in its hall: pillars, a light that needs a ladder, and a shelf of books bought by the metre. */
function grandeur(p: Pix, { x, w }: Room): void {
  for (const dx of [52, w - 72]) {
    p.box(x + dx, TOP + 8, 9, TALL - 12, '#f4eee0', '#ffffff', '#b8ab90');
    p.rect(x + dx + 6, TOP + 9, 2, TALL - 14, '#cfc4ac');
    p.box(x + dx - 2, TOP + 7, 13, 3, '#d8c48e', '#f6e6b4', '#a88f52');
    p.box(x + dx - 2, FLOOR - 5, 13, 5, '#d8c48e', '#f6e6b4', '#a88f52');
  }
}

/** The front door, seen from behind: a mat, a gap in the wall, and light under it. */
function entrance(p: Pix, x: number, trim: string): void {
  p.rect(x - 14, BOTTOM - 9, 28, 8, '#8a6a42');
  for (let i = 0; i < 28; i += 2) p.rect(x - 14 + i, BOTTOM - 8 + i % 4 / 2, 1, 5, '#a9855a');
  p.rect(x - 15, BOTTOM, 30, 12, shade(trim, -0.2));
  p.rect(x - 13, BOTTOM + 1, 26, 11, shade(trim, 0.18));
  p.rect(x - 13, BOTTOM + 1, 26, 1, '#f6e2a8', 0.8);
  p.rect(x + 8, BOTTOM + 5, 2, 2, '#e8c86a');
}

function outerWalls(p: Pix, left: number, right: number): void {
  const w = right - left;
  p.rect(left - 8, TOP - 8, w + 16, BOTTOM - TOP + 20, '#4a3a38');
  p.rect(left - 8, TOP - 8, w + 16, 1, '#6e5752');
  p.rect(left - 7, TOP - 7, w + 14, 6, '#5e4a46');
  p.rect(left - 1, TOP - 1, w + 2, BOTTOM - TOP + 2, INK);
}

/** The whole home. What he owns, and what came with it, stand in front of this. */
export function interior(home: MarketId): Pix {
  const [, , W, H] = STAGES[home].rect;
  const p = new Pix(W, H);
  const style = STYLES[home];
  const rooms = roomsOf(home);
  const grand = home === 'villa';
  p.rect(0, 0, W, H, '#241c1f');
  p.specks(0, 0, W, H, ['#2e2427', '#1d1719'], 900, 3);
  outerWalls(p, rooms.left, rooms.right);
  floor(p, rooms.left, rooms.right - rooms.left, style.floor);
  wall(p, { x: rooms.left, w: rooms.right - rooms.left }, style.main, style.trim, grand);
  kitchen(p, rooms.kitchen, style);
  if (rooms.bed !== rooms.main) wall(p, rooms.bed, style.bed, style.trim, grand);
  if (rooms.spare) {
    wall(p, rooms.spare, style.spare, style.trim, grand);
    spare(p, rooms.spare, grand);
  }
  const glass = GLASS[home];
  if (glass) glassDoors(p, rooms.main.x + glass.x, glass.w, style, 'day');
  if (grand) grandeur(p, rooms.main);
  bathroom(p, rooms.bath.x, FLOOR - 31, style.tile, style.trim);
  for (const x of partitions(home)) partition(p, x, shade(style.main, -0.06), ROOMS);
  entrance(p, rooms.door, style.trim);
  return p;
}

/** The same glass doors after dark, on a sheet of their own that is laid over the day. */
export function nightGlass(home: MarketId): Pix | null {
  const glass = GLASS[home];
  if (!glass) return null;
  const p = new Pix(STAGES[home].rect[2], LEVEL.floor);
  glassDoors(p, roomsOf(home).main.x + glass.x, glass.w, STYLES[home], 'night');
  return p;
}
