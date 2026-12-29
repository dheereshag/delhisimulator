import type { CompanyId } from './companies.ts';
import { MAP_ROWS, TILE_SIZE, WORLD_HEIGHT, WORLD_WIDTH } from './config.ts';
import { DESK_POS, resolveZone, type Rect } from './map.ts';

export const ring = { x: 1104, y: 1328, radius: 738, edge: 848, gate: 448 };
export const avenues = [1100, 1690];
export const campuses = [
  { id: 'chai', x: 648, y: 840 },
  { id: 'metro', x: 1240, y: 840 },
  { id: 'sector', x: 648, y: 1430 },
  { id: 'bharat', x: 1240, y: 1430 },
] as const;

export type Campus = typeof campuses[number];
export const laptop = { x: 53, y: 131 };
export const skylineBay: Rect = [1964, 305, 96, 34];

export function deskFor(id: CompanyId) {
  const building = campuses.find(c => c.id === id);
  return building ? { x: building.x + 220, y: building.y + 101 } : DESK_POS;
}

export function insideCampus(c: Campus, x: number, y: number): boolean {
  return x > c.x && x < c.x + 320 && y > c.y && y <= c.y + 160;
}

export function workplaceZone(x: number, y: number, employer: CompanyId) {
  const zone = resolveZone(x, y);
  if (zone === 'office' && employer !== 'base') return 'street';
  return campuses.some(c => c.id === employer && insideCampus(c, x, y)) ? 'office' : zone;
}

export function campusWalls({ x, y }: Campus): Rect[] {
  return [
    [x, y, 320, 63], [x, y + 63, 12, 97], [x + 308, y + 63, 12, 97],
    [x, y + 148, 144, 12], [x + 176, y + 148, 144, 12],
    [x + 58, y + 94, 56, 10], [x + 195, y + 82, 50, 10],
  ];
}

// Arcade static bodies are rectangular. Short horizontal strips follow the park perimeter.
export function districtWalls(): Rect[] {
  const walls: Rect[] = [];
  for (let y = ring.gate; y < ring.y + ring.edge; y += 16) {
    const dy = y + 8 - ring.y;
    const radius = Math.sqrt(Math.max(0, ring.edge ** 2 - dy ** 2));
    const half = Math.max(radius, y < ring.y ? 60 : 0);
    walls.push([0, y, ring.x - half, 16], [ring.x + half, y, WORLD_WIDTH - ring.x - half, 16]);
  }
  walls.push([0, ring.y + ring.edge, WORLD_WIDTH, 32]);
  return walls;
}

function parkingAt(x: number, y: number): Rect | undefined {
  if (x >= 1776 && x <= 2160 && y >= 285 && y <= 416) return skylineBay;
  const c = campuses.find(c => x >= c.x - 20 && x <= c.x + 340 && y >= c.y + 148 && y <= c.y + 298);
  if (c) return [c.x + 10, c.y + 162, 98, 60];
}

// Undefined outside controlled areas, null inside a marked bay, otherwise directions.
export function parkingDirection(x: number, y: number) {
  const bay = parkingAt(x, y);
  if (!bay) return;
  const [left, top, w, h] = bay;
  if (x < left + 8) return 'Parking →';
  if (x > left + w - 8) return '← Parking';
  if (y < top + 6) return 'Parking ↓';
  if (y > top + h) return 'Parking ↑';
  return null;
}

/** Shade the grass and roads separately so the office lights stay on after sunset. */
export function districtLighting(): { street: Rect[]; office: Rect[] } {
  const office: Rect[] = campuses.map(c => [c.x, c.y, 320, 160]);
  const street: Rect[] = [];
  let top = MAP_ROWS * TILE_SIZE;
  for (const row of new Set(campuses.map(c => c.y))) {
    street.push([0, top, WORLD_WIDTH, row - top]);
    let left = 0;
    for (const c of campuses.filter(c => c.y === row)) {
      street.push([left, row, c.x - left, 160]);
      left = c.x + 320;
    }
    street.push([left, row, WORLD_WIDTH - left, 160]);
    top = row + 160;
  }
  street.push([0, top, WORLD_WIDTH, WORLD_HEIGHT - top]);
  return { street, office };
}
