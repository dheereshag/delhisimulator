import { WORLD_WIDTH } from '../../config.ts';
import { avenues, ring } from '../../district.ts';
import { CROSSINGS } from '../../traffic.ts';

export interface Point { x: number; y: number }

/** Centre lines of the main road and of the street behind the shops. */
const MAIN = 375;
const BACK = 81;

const nodes: Point[] = [];
const links: number[][] = [];

function node(x: number, y: number): number {
  const known = nodes.findIndex(point => Math.hypot(point.x - x, point.y - y) < 2);
  if (known >= 0) return known;
  links.push([]);
  return nodes.push({ x, y }) - 1;
}

/** Joins the points in order. Roads that cross must both name the crossing. */
function street(...points: [x: number, y: number][]): void {
  const ids = points.map(([x, y]) => node(x, y));
  ids.slice(1).forEach((id, i) => {
    links[id].push(ids[i]);
    links[ids[i]].push(id);
  });
}

function ringPoints(): [number, number][] {
  const corners = avenues.flatMap(y => {
    const angle = Math.asin((y - ring.y) / ring.radius);
    return [angle, Math.PI - angle];
  });
  const angles = [...Array.from({ length: 36 }, (_, i) => i * Math.PI / 18), ...corners.map(a => (a + 2 * Math.PI) % (2 * Math.PI))];
  const points = angles.sort((a, b) => a - b).map((a): [number, number] => [ring.x + Math.cos(a) * ring.radius, ring.y + Math.sin(a) * ring.radius]);
  return [...points, points[0]];
}

function buildRoads(): void {
  const [west, east] = CROSSINGS;
  street([0, MAIN], [west, MAIN], [ring.x, MAIN], [east, MAIN], [WORLD_WIDTH, MAIN]);
  street([west, MAIN], [west, BACK], [east, BACK], [east, MAIN]);
  street(...ringPoints());
  street([ring.x, MAIN], [ring.x, ring.y - ring.radius], ...avenues.map((y): [number, number] => [ring.x, y]), [ring.x, ring.y + ring.radius]);
  for (const y of avenues) {
    const half = Math.sqrt(ring.radius ** 2 - (y - ring.y) ** 2);
    street([ring.x - half, y], [ring.x, y], [ring.x + half, y]);
  }
}

buildRoads();

interface Place extends Point { ends: [number, number] }

const apart = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

function onSegment(p: Point, a: Point, b: Point): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
  return { x: a.x + dx * t, y: a.y + dy * t };
}

/** The nearest point on any road, and the two corners it lies between. */
function snap(point: Point): Place {
  let best: Place = { x: 0, y: 0, ends: [0, 0] };
  let nearest = Infinity;
  links.forEach((others, from) => {
    for (const to of others) {
      if (to < from) continue;
      const spot = onSegment(point, nodes[from], nodes[to]);
      const distance = apart(point, spot);
      if (distance >= nearest) continue;
      nearest = distance;
      best = { ...spot, ends: [from, to] };
    }
  });
  return best;
}

/** Dijkstra from a spot on the road. Returns the way back from every corner. */
function explore(start: Place): { far: number[]; back: number[] } {
  const far = nodes.map(() => Infinity);
  const back = nodes.map(() => -1);
  const open = new Set(start.ends);
  for (const end of start.ends) far[end] = apart(start, nodes[end]);
  while (open.size) {
    const here = [...open].reduce((a, b) => far[b] < far[a] ? b : a);
    open.delete(here);
    for (const next of links[here]) {
      const distance = far[here] + apart(nodes[here], nodes[next]);
      if (distance >= far[next]) continue;
      far[next] = distance;
      back[next] = here;
      open.add(next);
    }
  }
  return { far, back };
}

/** The shortest way by road, both ends included. */
export function route(from: Point, to: Point): Point[] {
  const start = snap(from);
  const end = snap(to);
  const sameRoad = start.ends[0] === end.ends[0] && start.ends[1] === end.ends[1];
  const corners: Point[] = [];
  if (!sameRoad) {
    const { far, back } = explore(start);
    const [a, b] = end.ends;
    let corner = far[a] + apart(nodes[a], end) < far[b] + apart(nodes[b], end) ? a : b;
    for (; corner >= 0; corner = back[corner]) corners.unshift(nodes[corner]);
  }
  return [from, start, ...corners, end, to].map(({ x, y }) => ({ x, y }));
}

export function lengthOf(way: readonly Point[]): number {
  return way.slice(1).reduce((sum, point, i) => sum + apart(point, way[i]), 0);
}

/** Everyday pace, stops included, in pixels a minute. */
export const PACE = { ride: 125, walk: 42 } as const;

/** Pixels to ride, not as the crow flies. */
export function roadDistance(from: Point, to: Point): number {
  return Math.round(lengthOf(route(from, to)));
}

/** The point a given distance along the way, or null past its end. */
export function pointAlong(way: readonly Point[], distance: number): Point | null {
  for (let i = 1; i < way.length; i++) {
    const step = apart(way[i - 1], way[i]);
    if (distance <= step && step > 0) {
      const t = distance / step;
      return { x: way[i - 1].x + (way[i].x - way[i - 1].x) * t, y: way[i - 1].y + (way[i].y - way[i - 1].y) * t };
    }
    distance -= step;
  }
  return null;
}

/** Half a carriageway to the left of the middle, where he belongs. */
const LANE = 18;
const BEND = 9;

/** The same, on the left-hand side of the road and with the direction to go in. Both ends meet the kerb. */
export function laneAlong(way: Point[], distance: number, length = lengthOf(way), left = LANE): { x: number; y: number; angle: number } | null {
  const at = pointAlong(way, distance);
  const [behind, ahead] = [pointAlong(way, Math.max(0, distance - BEND)), pointAlong(way, Math.min(length - 0.01, distance + BEND))];
  if (!at || !behind || !ahead) return null;
  const angle = Math.atan2(ahead.y - behind.y, ahead.x - behind.x);
  const out = left * Math.max(0, Math.min(1, distance / 50, (length - distance) / 50));
  return { x: at.x + Math.sin(angle) * out, y: at.y - Math.cos(angle) * out, angle };
}
