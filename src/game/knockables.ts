import { DEPTH } from './art/voxel.ts';
import { ring } from './district.ts';
import type { Point } from './systems/world.ts';

/** Light enough to send flying. */
export type LitterKind = 'cone' | 'bucket' | 'box' | 'matka' | 'stool' | 'football' | 'tyre';

interface Nature {
  /** Half its width. */
  size: number;
  /** Share of the scooter's speed it takes with it, and the share it costs him. */
  flies: number;
  costs: number;
  /** How high a hit at full speed throws it, in pixels a second, and what a bounce leaves of that. */
  lift: number;
  bounce: number;
  /** Slowing down on the ground, in pixels a second squared. */
  drag: number;
  /** Set when it goes on its way with its frames turning, instead of tumbling. */
  rolls?: boolean;
  breaks?: boolean;
}

export const NATURE: Record<LitterKind, Nature> = {
  cone: { size: 5, flies: 0.85, costs: 0.012, lift: 190, bounce: 0.45, drag: 190 },
  bucket: { size: 5, flies: 0.95, costs: 0.012, lift: 210, bounce: 0.55, drag: 150 },
  box: { size: 7, flies: 0.8, costs: 0.03, lift: 170, bounce: 0.25, drag: 260 },
  matka: { size: 6, flies: 0.3, costs: 0.03, lift: 0, bounce: 0, drag: 400, breaks: true },
  stool: { size: 5, flies: 1, costs: 0.012, lift: 230, bounce: 0.5, drag: 170 },
  football: { size: 4, flies: 1.25, costs: 0, lift: 200, bounce: 0.72, drag: 62, rolls: true },
  tyre: { size: 7, flies: 0.7, costs: 0.08, lift: 90, bounce: 0.5, drag: 85, rolls: true },
};

interface Flight { vx: number; vy: number; climb: number }

/** How something leaves after being hit. `aside` is a unit vector from what hit it, and `roll` is luck from 0 to 1. */
export function struck(kind: LitterKind, hit: { vx: number; vy: number }, aside: Point, roll: number): Flight {
  const { flies, lift } = NATURE[kind];
  const speed = Math.hypot(hit.vx, hit.vy);
  const away = flies * (0.75 + 0.4 * roll);
  return {
    vx: hit.vx * away + aside.x * speed * 0.4, vy: hit.vy * away + aside.y * speed * 0.4 * DEPTH,
    climb: speed < 90 ? 0 : lift * Math.min(1.2, speed / 330) * (0.7 + 0.5 * roll),
  };
}

export interface Side { x: number; y: number; far: number }

/** From the nearest spot on the line between two points to a third, as seen on the ground. */
export function sideOf(from: Point, to: Point, { x, y }: Point): Side {
  const [dx, dy] = [to.x - from.x, (to.y - from.y) / DEPTH];
  const [px, py] = [x - from.x, (y - from.y) / DEPTH];
  const share = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1)));
  const [ax, ay] = [px - dx * share, py - dy * share];
  const far = Math.hypot(ax, ay);
  return far ? { x: ax / far, y: ay / far, far } : { x: 0, y: 1, far };
}

export interface Litter extends Point { kind: LitterKind; row?: number }

const CONES = 5;

function onRing(from: number, step: number, count: number, radius: number): Point[] {
  return Array.from({ length: count }, (_, i) => ({
    x: Math.round(ring.x + Math.cos(from + step * i) * radius), y: Math.round(ring.y + Math.sin(from + step * i) * radius),
  }));
}

function inLine(x: number, y: number, dx: number, dy: number, count: number): Point[] {
  return Array.from({ length: count }, (_, i) => ({ x: x + dx * i, y: y + dy * i }));
}

/**
 * Cones down the middle of the road, where the police left them and nobody dared to ask. There is room to weave with
 * eight directions only where a road runs along one of them.
 */
export const ROWS: readonly (readonly Point[])[] = [
  onRing(3.56, 0.105, CONES, ring.radius), onRing(5.47, 0.105, CONES, ring.radius),
  inLine(1104, 1154, 0, 62, CONES), inLine(1180, 1690, 72, 0, CONES),
];

const at = (kind: LitterKind, points: readonly (readonly [x: number, y: number])[]): Litter[] => points.map(([x, y]) => ({ kind, x, y }));
const all = (kind: LitterKind, points: readonly Point[]): Litter[] => points.map(point => ({ kind, ...point }));

/** Everything loose on the streets of Delhi, where it stands each morning. */
export const LITTER: readonly Litter[] = [
  ...ROWS.flatMap((row, n) => row.map(({ x, y }) => ({ kind: 'cone' as const, x, y, row: n }))),
  // A pothole with a cone counts as repaired.
  ...at('cone', [[704, 380], [826, 408], [1348, 360], [1100, 961], [1082, 1583], [885, 1118], [1310, 1076]]),
  // The potter dries his pots on the footpath.
  ...all('matka', inLine(1155, 868, 0, 9, 7)), ...all('matka', onRing(1.07, 0.017, 6, ring.radius + 51)),
  ...at('box', [[1562, 1740], [1577, 1742], [1568, 1734], [1590, 1739], [560, 1050], [574, 1053], [567, 1046], [830, 328], [842, 330]]),
  ...at('bucket', [[640, 1746], [652, 1748], [664, 1746], [676, 1748], [1420, 1148], [1431, 1150]]),
  ...at('stool', [[884, 1330], [940, 1352], [968, 1300], [916, 1262], [590, 328], [606, 330]]),
  ...at('football', [[700, 1330], [1420, 1250], [1300, 1960], [880, 1960], [1212, 826]]),
  ...at('tyre', [[712, 326], [728, 328], [1740, 1366], [1750, 1378], [1640, 1560]]),
];
