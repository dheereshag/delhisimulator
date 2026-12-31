import { local, ROWS, SERVICE } from './art/enclave/plan.ts';
import { countryHole, countryRoads, countrySurface } from './art/country/plan.ts';
import { TRAILS } from './art/ringRoad.ts';
import { CROSSINGS } from './traffic.ts';
import { avenues, campuses, ring } from './district.ts';
import { PLACES, stageAt } from './places.ts';
import type { Point } from './systems/world.ts';

export type Surface = 'road' | 'paving' | 'track' | 'grass' | 'lane';

/** Half the tarmac, the kerb line, and the far edge of the footpath, measured from the middle of a road. */
export const ROAD = { half: 41, kerb: 44, path: 58 } as const;
export const MARKET_ROAD = { top: 336, middle: 377, bottom: 416, footpath: 448 } as const;

const TRAIL_HALF = 8;
/** The dusty service lane under the metro line. */
const UNDER_LINE = ring.gate + 110;

/** A road's direction at some point, and how far to the right of its middle that point is when looking that way. */
export interface Road { along: number; across: number }

const from = ({ across }: Road): number => Math.abs(across);

function roadsNear(x: number, y: number): Road[] {
  const [dx, dy] = [x - ring.x, y - ring.y];
  const roads: Road[] = [{ along: Math.atan2(dx, -dy), across: ring.radius - Math.hypot(dx, dy) }];
  if (y > MARKET_ROAD.bottom && dy < ring.radius) roads.push({ along: Math.PI / 2, across: -dx });
  for (const row of avenues) if (Math.abs(dx) < Math.sqrt(ring.radius ** 2 - (row - ring.y) ** 2)) roads.push({ along: 0, across: y - row });
  return roads;
}

function onTrail(x: number, y: number): boolean {
  return TRAILS.some(points => points.slice(1).some(([bx, by], i) => {
    const [ax, ay] = points[i];
    const [dx, dy] = [bx - ax, by - ay];
    const along = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - ax - dx * along, y - ay - dy * along) < TRAIL_HALF;
  }));
}

/** The avenue and the service lane, then stone, then lawns that have never been walked on by accident. */
function enclaveSurface(x: number, y: number): Surface {
  const { y: row, x: along } = local({ x, y });
  if (row >= ROWS.avenue && row < ROWS.kerb) return 'road';
  if (along < SERVICE.turn + 14 && row >= SERVICE.top && row < SERVICE.bottom) return 'road';
  return row < ROWS.green ? 'paving' : 'grass';
}

/** The tree-lined road from the ring to the gate. People on the footpath of the ring go first. */
const approaches = (x: number, y: number): boolean =>
  x > ring.x && Math.abs(y - PLACES.enclave.door.y) <= ROAD.half && Math.hypot(x - ring.x, y - ring.y) > ring.radius + ROAD.path;

function southSurface(x: number, y: number): Surface {
  if (approaches(x, y)) return 'road';
  const nearest = Math.min(...roadsNear(x, y).map(from));
  if (nearest <= ROAD.kerb) return 'road';
  if (nearest <= ROAD.path) return 'paving';
  if (campuses.some(c => x >= c.x && x <= c.x + 320 && y >= c.y && y <= c.y + 224)) return 'paving';
  for (const [id, { rect: [left, top, w, h] }] of Object.entries(PLACES)) {
    if (x < left || x > left + w || y < top || y > top + h) continue;
    return id === 'maidan' || id === 'akhada' ? 'track' : id === 'garden' || id === 'park' ? 'grass' : 'paving';
  }
  return y < UNDER_LINE || onTrail(x, y) ? 'track' : 'grass';
}

/** What the wheels are on. */
export function surfaceAt(x: number, y: number): Surface {
  const stage = stageAt(x, y);
  if (stage === 'gali') return 'lane';
  if (stage === 'enclave') return enclaveSurface(x, y);
  if (stage === 'country') return countrySurface(x, y);
  if (y > ring.gate) return southSurface(x, y);
  if (y >= MARKET_ROAD.top && y <= MARKET_ROAD.bottom) return 'road';
  if (y > MARKET_ROAD.bottom && Math.abs(x - ring.x) <= ROAD.kerb) return 'road';
  if (y < MARKET_ROAD.top && (CROSSINGS.some(lane => Math.abs(lane - x) <= 16) || (y > 60 && y < 102))) return 'road';
  return 'paving';
}

/** Every road under a point: none beside them, and more than one inside a junction. */
export function roadsUnder(x: number, y: number): Road[] {
  const stage = stageAt(x, y);
  if (stage) return stage === 'country' ? countryRoads(x, y) : [];
  if (y > ring.gate) return roadsNear(x, y).filter(road => from(road) <= ROAD.kerb);
  const avenue = Math.abs(x - ring.x) <= ROAD.kerb && y > MARKET_ROAD.middle ? [{ along: Math.PI / 2, across: ring.x - x }] : [];
  return y < MARKET_ROAD.top || y > MARKET_ROAD.bottom ? avenue : [{ along: 0, across: y - MARKET_ROAD.middle }, ...avenue];
}

/** On the street. The first two are painted on the market map itself. */
export const POTHOLES: readonly Point[] = [
  { x: 690, y: 374 }, { x: 1180, y: 352 },
  { x: 410, y: 365 }, { x: 846, y: 414 }, { x: 1370, y: 365 }, { x: 1702, y: 414 }, { x: 1980, y: 365 },
  { x: 1120, y: 700 }, { x: 1086, y: 965 }, { x: 1126, y: 1330 }, { x: 1082, y: 1590 }, { x: 1118, y: 1815 },
  { x: 560, y: 1084 }, { x: 905, y: 1122 }, { x: 1330, y: 1080 }, { x: 1655, y: 1124 },
  { x: 640, y: 1708 }, { x: 960, y: 1672 }, { x: 1420, y: 1712 }, { x: 1610, y: 1674 },
  ...[0.35, 0.95, 1.9, 2.55, 3.45, 4.2, 5.2, 5.95].map((angle, i) => onRing(angle, i % 2 ? 17 : -19)),
];

interface Breaker extends Point { along: number }

/** Painted humps that nobody asked for and everybody hits. `along` is the direction of the road. */
export const BREAKERS: readonly Breaker[] = [
  { x: 610, y: 377, along: 0 }, { x: 1545, y: 377, along: 0 },
  { x: 720, y: 1100, along: 0 }, { x: 1500, y: 1100, along: 0 }, { x: 700, y: 1690, along: 0 }, { x: 1520, y: 1690, along: 0 },
  { x: 1104, y: 850, along: Math.PI / 2 }, { x: 1104, y: 1450, along: Math.PI / 2 }, { x: 1104, y: 1930, along: Math.PI / 2 },
  ...[0, Math.PI, 1.05, 2.1, 4.05, 5.4].map(angle => ({ ...onRing(angle, 0), along: angle + Math.PI / 2 })),
];
export const BREAKER_HALF = 5;

function onRing(angle: number, offset: number): Point {
  const radius = ring.radius + offset;
  return { x: Math.round(ring.x + Math.cos(angle) * radius), y: Math.round(ring.y + Math.sin(angle) * radius) };
}

/** Within a wheel's reach of the hole's middle. Its picture stands on the lower edge. */
export function potholeAt(x: number, y: number): boolean {
  if (stageAt(x, y) === 'country') return countryHole(x, y);
  return POTHOLES.some(hole => Math.abs(hole.x - x) < 12 && Math.abs(hole.y - 3 - y) < 8);
}

/** Distance past a breaker along its road, negative before it, or null off to the side. */
export function pastBreaker(breaker: Breaker, x: number, y: number): number | null {
  const [dx, dy] = [x - breaker.x, y - breaker.y];
  const [cos, sin] = [Math.cos(breaker.along), Math.sin(breaker.along)];
  return Math.abs(dy * cos - dx * sin) <= ROAD.kerb ? dx * cos + dy * sin : null;
}

/** Whether a wheel went over a hump between two points. */
export function crossedBreaker(from: Point, to: Point): boolean {
  return BREAKERS.some(breaker => {
    if (Math.abs(breaker.x - to.x) > 90 || Math.abs(breaker.y - to.y) > 90) return false;
    const [before, after] = [pastBreaker(breaker, from.x, from.y), pastBreaker(breaker, to.x, to.y)];
    return before !== null && after !== null && Math.sign(before) !== Math.sign(after) && Math.abs(after - before) < 60;
  });
}
