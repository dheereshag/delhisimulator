import type { Pix } from '../pix.ts';
import { bare, chance, damp, drips, INK, meters, pipe, plastered, rawBrick, slab, stain, WASH, type Wash, type WashId } from './masonry.ts';
import { balcony, cooler, lattice, shineAt, window, type Sheets } from './openings.ts';

export type Storey = 'windows' | 'balcony' | 'stairs' | 'raw';

export interface House {
  /** Left edge and width on the plan. */
  x: number;
  w: number;
  wash: WashId;
  seed: number;
  /** From the top down. */
  floors: readonly Storey[];
  /** The ground floor, drawn from its left edge with its feet at `base`. */
  ground: (s: Sheets, w: number, base: number, wash: Wash) => void;
  /** Bricks showing through: middle and size, measured from the foot of the house. */
  holes?: ReadonlyArray<readonly [x: number, up: number, rx: number, ry: number]>;
  wet?: number;
}

export const STOREY = 31;
export const GROUND = 44;
const PARAPET = 9;
/** Room above the parapet for tanks, dishes and iron rods that are waiting for another floor. */
export const ROOF = 20;

export const heightOf = ({ floors }: House): number => ROOF + PARAPET + floors.length * STOREY + GROUND;

export function drawHouse(s: Sheets, house: House): void {
  const { w, seed, floors, ground, holes = [], wet = 13 } = house;
  const wash = WASH[house.wash];
  const base = heightOf(house);
  roofline(s.day, w, seed, floors[0] === 'raw', wash);
  plastered(s.day, 0, ROOF + PARAPET, w, base - ROOF - PARAPET, wash, seed);
  for (const [i, floor] of floors.entries()) if (floor === 'raw') unplastered(s.day, w, ROOF + PARAPET + i * STOREY);
  weather(s.day, w, base, wash, seed);
  for (const [x, up, rx, ry] of holes) bare(s.day, x, base - up, rx, ry, wash, seed + x);
  for (const [i, floor] of floors.entries()) storey(s, w, ROOF + PARAPET + i * STOREY, floor, wash, seed * 7 + i);
  slab(s.day, 0, base - GROUND - 1, w, wash);
  damp(s.day, 0, base, w, wet, seed);
  ground(s, w, base, wash);
  s.day.rect(0, ROOF + PARAPET, 1, base - ROOF - PARAPET, wash.light, 0.6);
  s.day.rect(w - 1, ROOF + PARAPET, 1, base - ROOF - PARAPET, INK, 0.35);
}

function unplastered(p: Pix, w: number, y: number): void {
  rawBrick(p, 0, y, w, STOREY);
  for (const x of [0, w - 5]) p.rect(x, y, 5, STOREY, '#968d82');
  p.rect(0, y, w, 4, '#968d82');
  p.rect(0, y, w, 1, '#c1b7a6');
}

function weather(p: Pix, w: number, base: number, wash: Wash, seed: number): void {
  for (let i = 0; i < w / 14; i++) {
    const x = Math.floor(chance(i, seed, 31) * w);
    p.rect(x, ROOF + PARAPET, 2, 12 + Math.floor(chance(i, seed, 32) * 34), '#332a2a', 0.16);
    p.rect(x, ROOF + PARAPET, 1, 8 + Math.floor(chance(i, seed, 33) * 24), '#332a2a', 0.2);
  }
  for (let i = 0; i < 3; i++) stain(p, Math.floor(chance(i, seed, 34) * w), base - 30 - Math.floor(chance(i, seed, 35) * 90), 7, 5, i ? wash.dark : '#41563f', 0.24, seed + i);
}

function storey(s: Sheets, w: number, y: number, kind: Storey, wash: Wash, seed: number): void {
  if (kind === 'balcony') balcony(s, 5, y + 4, w - 12, STOREY - 7, wash, seed);
  else if (kind === 'stairs') stairwell(s, w, y, wash, seed);
  else windows(s, w, y, wash, seed, kind === 'raw');
  slab(s.day, 0, y + STOREY - 3, w, wash);
}

function windows(s: Sheets, w: number, y: number, wash: Wash, seed: number, raw: boolean): void {
  const count = w > 46 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const x = Math.round((w * (i + 0.5)) / count - 6 + (chance(seed, i, 41) - 0.5) * 6);
    window(s, x, y + 8, 12, 13, wash, seed * 3 + i, !raw || i === 0);
    if (!i && chance(seed, 42) > 0.55) cooler(s.day, x - 1, y + 14);
  }
  drips(s.day, 3, y + STOREY, w - 6, seed);
}

function stairwell(s: Sheets, w: number, y: number, wash: Wash, seed: number): void {
  lattice(s, 6, y + 6, 11, 19, wash);
  window(s, w - 24, y + 8, 13, 13, wash, seed);
}

/** Tanks, a dish that points at nothing, and rods for the floor that comes when the money does. */
function roofline(p: Pix, w: number, seed: number, growing: boolean, wash: Wash): void {
  const left = 5 + Math.floor(chance(seed, 51) * Math.max(1, w - 34));
  tank(p, left, ROOF - 13, seed % 3 === 1 ? '#2f5f8a' : '#24272c');
  if (w > 50) tank(p, left + 14, ROOF - 11, '#24272c');
  const dish = left > w / 2 ? 9 : w - 9;
  p.line(dish, ROOF, dish, ROOF - 6, '#4b4745');
  p.oval(dish, ROOF - 8, 4, 4, '#c6c9c4');
  p.oval(dish + 1, ROOF - 7, 2, 2, '#8f9390');
  if (growing) for (const x of [2, 4, w - 5, w - 3]) p.line(x, ROOF, x + (x % 3) - 1, 3 + (x % 5), '#7a4a34');
  p.box(0, ROOF, w, PARAPET, growing ? '#968d82' : wash.base, growing ? '#c9bfae' : wash.light, wash.dark);
  p.rect(0, ROOF + PARAPET, w, 2, INK, 0.3);
  if (!growing) for (let x = 3; x < w - 4; x += 7) p.rect(x, ROOF + 3, 4, 3, wash.dark);
}

export function tank(p: Pix, x: number, y: number, color: string): void {
  p.rect(x, y + 2, 12, 11, color);
  p.rect(x + 1, y + 1, 10, 1, color);
  p.rect(x + 4, y - 1, 4, 2, color);
  p.rect(x + 2, y + 3, 1, 9, '#ffffff', 0.3);
  p.rect(x + 9, y + 2, 3, 11, INK, 0.3);
  for (const dy of [4, 7, 10]) p.rect(x, y + dy, 12, 1, INK, 0.35);
}

/** The slot between two houses: a hand wide, and home to one pipe and everything that ever fell. */
export function slot(p: Pix, x: number, top: number, base: number): void {
  p.rect(x, top, 4, base - top, '#1a1619');
  pipe(p, x, top + 6, base - 2);
}

/** Everybody's meters, on whichever wall was nearest. */
export function meterWall(s: Sheets, x: number, y: number, count: number): void {
  meters(s.day, x, y, count);
  for (let i = 0; i < count; i++) shineAt(s, x + i * 6 + 2, y + 1, 1, 1, '#7ee08d');
}
