import { avenues, ring } from './district.ts';
import { WORLD_WIDTH } from './config.ts';

/** Everybody keeps left: this far left of the middle of the road. */
export const LANE = 20;
/** Lanes stop this far from the middle of a junction. */
const BOX = 62;
const MARKET_LANES = { east: 358, west: 400 } as const;
/** Vehicles come and go beyond the ends of the market road. */
const BEYOND = 90;

const TAU = Math.PI * 2;

export interface Spot { x: number; y: number; heading: number }

/** One direction of one road, or one way across a junction. */
export interface Lane {
  id: string;
  length: number;
  /** Signed 1 / radius. Positive bends to the right. */
  bend: number;
  at(s: number): Spot;
  /** The junction it leads to, or null where it leaves the map. */
  to: Junction | null;
  /** Ways on from its end. */
  exits: Lane[];
  /** The lane coming the other way on the same road. */
  twin?: Lane;
  /** Set on ways across a junction. */
  crossing?: Junction;
  /** Ways across the same junction that this one would hit, and all those that begin where it does. */
  conflicts?: Lane[];
  siblings?: Lane[];
}

interface Junction { id: string; x: number; y: number }

function straight(id: string, x1: number, y1: number, x2: number, y2: number, to: Junction | null): Lane {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const heading = Math.atan2(y2 - y1, x2 - x1);
  const at = (s: number): Spot => ({ x: x1 + (x2 - x1) * s / length, y: y1 + (y2 - y1) * s / length, heading });
  return { id, length, bend: 0, at, to, exits: [] };
}

/** Part of the ring from one angle to a later one. Clockwise traffic uses the outer lane. */
function arc(id: string, from: number, to: number, clockwise: boolean, junction: Junction): Lane {
  const radius = ring.radius + (clockwise ? LANE : -LANE);
  const sweep = to - from;
  const at = (s: number): Spot => {
    const angle = clockwise ? from + s / radius : to - s / radius;
    return { x: ring.x + Math.cos(angle) * radius, y: ring.y + Math.sin(angle) * radius, heading: angle + (clockwise ? 1 : -1) * Math.PI / 2 };
  };
  return { id, length: sweep * radius, bend: (clockwise ? 1 : -1) / radius, at, to: junction, exits: [] };
}

const STEPS = 12;

/** A smooth way from the end of one lane to the start of another. */
function turn(from: Lane, to: Lane, crossing: Junction): Lane {
  const [a, b] = [from.at(from.length), to.at(0)];
  const reach = Math.hypot(b.x - a.x, b.y - a.y) * 0.45;
  const points = Array.from({ length: STEPS + 1 }, (_, i) => curve(a, b, reach, i / STEPS));
  const along = [0];
  for (let i = 1; i <= STEPS; i++) along.push(along[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  const at = (s: number): Spot => {
    let i = 1;
    while (i < STEPS && along[i] < s) i++;
    const share = (s - along[i - 1]) / (along[i] - along[i - 1]);
    const [p, q] = [points[i - 1], points[i]];
    return { x: p.x + (q.x - p.x) * share, y: p.y + (q.y - p.y) * share, heading: Math.atan2(q.y - p.y, q.x - p.x) };
  };
  const bend = Math.atan2(Math.sin(b.heading - a.heading), Math.cos(b.heading - a.heading)) / along[STEPS];
  return { id: `${from.id}>${to.id}`, length: along[STEPS], bend, at, to: null, exits: [to], crossing };
}

function curve(a: Spot, b: Spot, reach: number, t: number): { x: number; y: number } {
  const [u, points] = [1 - t, [[a.x, a.y], [a.x + Math.cos(a.heading) * reach, a.y + Math.sin(a.heading) * reach],
    [b.x - Math.cos(b.heading) * reach, b.y - Math.sin(b.heading) * reach], [b.x, b.y]]];
  const weight = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3];
  return { x: points.reduce((sum, p, i) => sum + p[0] * weight[i], 0), y: points.reduce((sum, p, i) => sum + p[1] * weight[i], 0) };
}

/** Closest that two ways across come to each other. */
function clearance(a: Lane, b: Lane): number {
  let least = Infinity;
  for (let i = 0; i <= STEPS; i++) for (let j = 0; j <= STEPS; j++) {
    const [p, q] = [a.at(a.length * i / STEPS), b.at(b.length * j / STEPS)];
    least = Math.min(least, Math.hypot(p.x - q.x, p.y - q.y));
  }
  return least;
}

function join(junction: Junction, lanes: Lane[]): Lane[] {
  const near = (spot: Spot): boolean => Math.hypot(spot.x - junction.x, spot.y - junction.y) < BOX * 1.6;
  const turns: Lane[] = [];
  for (const from of lanes.filter(lane => lane.to === junction)) {
    const arriving = from.at(from.length);
    for (const to of lanes.filter(lane => lane !== from && near(lane.at(0)))) {
      const swing = Math.abs(Math.atan2(Math.sin(to.at(0).heading - arriving.heading), Math.cos(to.at(0).heading - arriving.heading)));
      if (swing < 2.4) turns.push(turn(from, to, junction));
    }
    from.exits = turns.filter(way => way.id.startsWith(from.id + '>'));
    for (const way of from.exits) way.siblings = from.exits;
  }
  for (const way of turns) {
    way.conflicts = turns.filter(other => !way.siblings!.includes(other) && clearance(way, other) < 24);
  }
  return turns;
}

/** Both lanes of every stretch between neighbouring junctions along a straight road. */
function twoWay(id: string, stops: Junction[]): Lane[] {
  return stops.slice(1).flatMap((b, i) => {
    const a = stops[i];
    const [ux, uy] = [Math.sign(b.x - a.x), Math.sign(b.y - a.y)];
    // Left of the way he drives, with y growing downwards.
    const [lx, ly] = [uy * LANE, -ux * LANE];
    const [x1, y1, x2, y2] = [a.x + ux * BOX, a.y + uy * BOX, b.x - ux * BOX, b.y - uy * BOX];
    return [
      straight(`${id}${i}+`, x1 + lx, y1 + ly, x2 + lx, y2 + ly, b),
      straight(`${id}${i}-`, x2 - lx, y2 - ly, x1 - lx, y1 - ly, a),
    ];
  });
}

function ringLanes(stops: Junction[]): Lane[] {
  const box = BOX / ring.radius;
  const angles = stops.map(stop => Math.atan2(stop.y - ring.y, stop.x - ring.x));
  return stops.flatMap((stop, i) => {
    const next = (i + 1) % stops.length;
    const from = angles[i] + box;
    let to = angles[next] - box;
    while (to < from) to += TAU;
    return [arc(`ring${i}+`, from, to, true, stops[next]), arc(`ring${i}-`, from, to, false, stop)];
  });
}

function marketLanes(gate: Junction): Lane[] {
  const { east, west } = MARKET_LANES;
  const [left, right] = [gate.x - BOX, gate.x + BOX];
  return [
    straight('market0+', -BEYOND, east, left, east, gate), straight('market1+', right, east, WORLD_WIDTH + BEYOND, east, null),
    straight('market1-', WORLD_WIDTH + BEYOND, west, right, west, gate), straight('market0-', left, west, -BEYOND, west, null),
  ];
}

interface RoadNetwork { junctions: Junction[]; lanes: Lane[]; turns: Lane[] }

function build(): RoadNetwork {
  const { x, y, radius } = ring;
  const at = (id: string, jx: number, jy: number): Junction => ({ id, x: jx, y: jy });
  const reach = (row: number): number => Math.sqrt(radius ** 2 - (row - y) ** 2);
  const [upper, lower] = avenues;
  const gate = at('gate', x, 383);
  const [top, bottom] = [at('top', x, y - radius), at('bottom', x, y + radius)];
  const [centre, south] = [at('centre', x, upper), at('south', x, lower)];
  const [ne, nw] = [at('ne', x + reach(upper), upper), at('nw', x - reach(upper), upper)];
  const [se, sw] = [at('se', x + reach(lower), lower), at('sw', x - reach(lower), lower)];
  const junctions = [gate, top, centre, south, bottom, ne, nw, se, sw];
  const lanes = [
    ...marketLanes(gate), ...twoWay('avenue', [gate, top, centre, south, bottom]),
    ...twoWay('upper', [nw, centre, ne]), ...twoWay('lower', [sw, south, se]), ...ringLanes([top, ne, se, bottom, sw, nw]),
  ];
  for (const lane of lanes) lane.twin = lanes.find(other => other !== lane && other.id.slice(0, -1) === lane.id.slice(0, -1));
  return { junctions, lanes, turns: junctions.flatMap(junction => join(junction, lanes)) };
}

export const roads = build();
