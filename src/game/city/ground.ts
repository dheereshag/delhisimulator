import { campuses, campusWalls, districtWalls } from '../district.ts';
import type { Rect } from '../map.ts';
import { surfaceAt } from '../surface.ts';
import type { Point } from '../systems/world.ts';
import { cityWalls } from './layout.ts';
import { NODES, steps, type NodeId } from './paths.ts';

const WALLS: readonly Rect[] = [...new Set([...cityWalls(false), ...cityWalls(true)]), ...campuses.flatMap(campusWalls), ...districtWalls()];

/** Open ground: no wall within the margin, and not a road. */
export function open({ x, y }: Point, margin = 7): boolean {
  return surfaceAt(x, y) !== 'road' && !WALLS.some(([left, top, w, h]) => x > left - margin && x < left + w + margin && y > top - margin / 2 && y < top + h + margin);
}

export const clearLine = (a: Point, b: Point, margin = 6): boolean => steps(a, b, 6).every(at => open(at, margin));

/** People sit on things that are solid. The first few steps take them off it. */
const GETTING_UP = 16;
const CHOICES = 24;

const freeWay = (from: Point, to: Point): boolean => steps(from, to, 6).every(at => Math.hypot(at.x - from.x, at.y - from.y) < GETTING_UP || open(at, 2));

/** The corner of the footpaths that somebody standing or sitting here would make for. */
export function wayOut(from: Point): NodeId | undefined {
  const away = (id: NodeId): number => Math.hypot(NODES[id].x - from.x, NODES[id].y - from.y);
  return Object.keys(NODES).sort((a, b) => away(a) - away(b)).slice(0, CHOICES).find(id => freeWay(from, NODES[id]));
}
