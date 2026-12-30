import { avenues, campuses, ring } from '../district.ts';
import { roomForLamp, roomForTree } from './layout.ts';
import { LINKS, NODES, steps } from './paths.ts';
import type { Point } from '../systems/world.ts';

interface Planted extends Point { key: 'street-light' | 'bush' | 'tree' }

/** Room between a trunk and anybody walking past it. */
const ELBOW = 11;
const STREET: readonly Point[] = Object.entries(LINKS).flatMap(([from, links]) => links.flatMap(({ to }) => steps(NODES[from], NODES[to], 8)));

const onStreet = (x: number, y: number): boolean => STREET.some(at => Math.abs(at.x - x) < ELBOW && Math.abs(at.y - y + 3) < ELBOW);
const inOffice = (x: number, y: number): boolean => campuses.some(c => x >= c.x - 25 && x <= c.x + 345 && y >= c.y && y < c.y + 244);
const atJunction = (x: number, y: number): boolean => Math.abs(x - ring.x) < 68 || avenues.some(row => Math.abs(y - row) < 66);

function onRing(degrees: number, radius: number): Point {
  const angle = degrees * Math.PI / 180;
  return { x: Math.round(ring.x + Math.cos(angle) * radius), y: Math.round(ring.y + Math.sin(angle) * radius) };
}

const every = (step: number, from = 0): number[] => Array.from({ length: 360 / step }, (_, i) => from + i * step);

const TREES: readonly Planted[] = [
  ...every(10, 5).map((degrees, i): Planted => ({ key: i % 4 === 3 ? 'bush' : 'tree', ...onRing(degrees, 812) })),
  ...every(10).map((degrees, i): Planted => ({ key: i % 3 ? 'tree' : 'bush', ...onRing(degrees, 666) })),
];

/** Lamps stand behind the footpath: around the ring, down the avenue and along the two cross streets. */
const LAMPS: readonly Planted[] = [
  ...every(15, 7.5).map(degrees => onRing(degrees, 802)),
  ...[720, 832, 1000, 1215, 1350, 1454, 1556, 1800, 1920].flatMap(y => [{ x: 1040, y }, { x: 1173, y: y + 40 }]),
  ...[530, 700, 860, 1230, 1430, 1560, 1690].map(x => ({ x, y: 1168 })),
  ...[640, 780, 1230, 1460, 1610].map(x => ({ x, y: 1759 })),
].map(at => ({ key: 'street-light' as const, ...at }));

/** Trees, bushes and lamps, wherever nothing else needs the ground. */
export const BOULEVARD: readonly Planted[] = [
  ...TREES.filter(({ x, y }) => !atJunction(x, y) && !inOffice(x, y) && roomForTree(x, y) && !onStreet(x, y)),
  ...LAMPS.filter(({ x, y }) => roomForLamp(x, y) && !onStreet(x, y)),
];
