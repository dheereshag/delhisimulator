import { ring } from '../district.ts';
import { LITTER } from '../knockables.ts';
import { surfaceAt } from '../surface.ts';
import type { Point } from '../systems/world.ts';

/** Corners, gates and places worth walking to. Letters: n, s, e, w for the side of the road, then the row: t top, a 1100, b 1690, z the far end. */
const CORNERS = {
  mw: [1054, 438], me: [1156, 438],
  nwt: [1050, 542], net: [1172, 542], swt: [1050, 658], set: [1172, 658],
  nwa: [1050, 1050], nea: [1172, 1050], swa: [1050, 1167], sea: [1172, 1167],
  nwb: [1050, 1639], neb: [1172, 1639], swb: [1050, 1758], seb: [1172, 1758],
  wz: [1050, 2006], ez: [1160, 2006],

  stairs: [1004, 551], gate: [930, 559], verge: [1152, 505], bus1: [1054, 930], bus2: [1054, 1610], matkas: [1174, 934], bench: [1160, 1030], east1: [1158, 1210], east2: [1158, 1600],
  parkIn: [1054, 806], park: [960, 802], tank: [892, 804], tail: [849, 806], spill: [849, 833], bazaarIn: [1156, 790], pots: [1174, 858], bazaar: [1240, 792], bazaarEast: [1330, 786], corner: [1436, 806],
  chai: [810, 1050], boxes: [596, 1038], gali: [544, 1038], wall: [522, 1048], bend: [476, 1046], lane: [560, 900], metro: [1400, 1050], nursery: [1678, 1046], beds: [1680, 960],
  arch: [990, 1150], stalls: [990, 1266], tables: [930, 1290], khauIn: [1056, 1290], front: [940, 1404], frontIn: [1056, 1404],
  field: [640, 1150], crease: [640, 1250], fielder: [640, 1390], fieldWest: [486, 1150],
  garden: [1320, 1150], dripping: [1425, 1163], lawn: [1320, 1240], hub: [1318, 1346], door: [1310, 1398], terrace: [1392, 1366], pond: [1462, 1368], west: [1250, 1347], campusTop: [1310, 1422],
  gardenEast: [1622, 1150], side: [1622, 1270], pit: [1690, 1302], south: [1616, 1408],
  sector: [808, 1639], pump: [600, 1626], tap: [500, 1630], bharat: [1400, 1639], autos: [1612, 1638], rank: [1690, 1638], stand: [1612, 1572],
  temple: [1310, 1884], templeIn: [1156, 1884], carpet: [1316, 1960], chaupal: [1450, 1880], bridge: [1440, 1742], grove: [1604, 1757],
  flats: [895, 1880], flatsIn: [1054, 1880], society: [895, 1966], office: [760, 1741], buckets: [690, 1758], works: [600, 1758],
} as const satisfies Record<string, readonly [number, number]>;

export type NodeId = string;

/** Footpaths and shortcuts, as chains of corners. */
const WAYS = [
  'mw nwt', 'me verge net', 'nwt stairs gate', 'swt parkIn bus1 nwa', 'set bazaarIn pots matkas bench nea', 'swa khauIn frontIn bus2 nwb', 'sea east1 east2 neb', 'swb flatsIn wz', 'seb templeIn ez',
  'parkIn park tank tail spill', 'bazaarIn bazaar bazaarEast corner',
  'nwa chai boxes gali wall bend', 'nea metro nursery beds',
  'swa arch field fieldWest', 'arch stalls tables', 'khauIn tables', 'frontIn front', 'field crease fielder',
  'sea garden dripping gardenEast', 'garden lawn hub door campusTop', 'hub west', 'hub terrace pond', 'gardenEast side pit', 'side south',
  'nwb sector pump tap', 'neb bharat autos rank', 'autos stand',
  'swb office buckets works', 'seb bridge grove', 'bridge chaupal temple', 'templeIn temple carpet', 'flatsIn flats society',
];

/** Only on the zebra stripes. */
const ZEBRAS = [
  'nwt swt', 'net set', 'nwt net', 'swt set', 'nwa swa', 'nea sea', 'nwa nea', 'swa sea', 'nwb swb', 'neb seb', 'nwb neb', 'swb seb',
];

/** Where the ring's own footpath meets the others. */
const JOINS = ['bend', 'lane', 'fieldWest', 'nursery', 'gardenEast', 'tap', 'rank', 'works', 'grove', 'society', 'carpet', 'wz', 'ez', 'swt', 'set', 'corner'];
const PAVEMENT = { inner: 688, outer: 789 } as const;
const STEP = 10;
const ELBOW = 9;

export interface Link { to: NodeId; length: number; zebra: boolean }

function pavement(name: string, radius: number): Record<NodeId, Point> {
  const found: Record<NodeId, Point> = {};
  for (let degrees = 0; degrees < 360; degrees += STEP) {
    const angle = degrees * Math.PI / 180;
    const at = { x: ring.x + Math.cos(angle) * radius, y: ring.y + Math.sin(angle) * radius };
    if (at.y > ring.gate + 60 && surfaceAt(at.x, at.y) !== 'road') found[name + degrees] = at;
  }
  return found;
}

export const NODES: Readonly<Record<NodeId, Point>> = {
  ...Object.fromEntries(Object.entries(CORNERS).map(([id, [x, y]]) => [id, { x, y }])),
  ...pavement('i', PAVEMENT.inner), ...pavement('o', PAVEMENT.outer),
};

const between = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Points every few pixels between two others. */
export function steps(a: Point, b: Point, every = 4): Point[] {
  const count = Math.max(1, Math.ceil(between(a, b) / every));
  return Array.from({ length: count + 1 }, (_, i) => ({ x: a.x + (b.x - a.x) * i / count, y: a.y + (b.y - a.y) * i / count }));
}

const dry = (a: Point, b: Point): boolean => steps(a, b).every(({ x, y }) => surfaceAt(x, y) !== 'road');
/** The potter dries his pots on the pavement, and people walk round by the other side. */
const potsOn = (a: Point, b: Point): boolean => LITTER.some(({ kind, ...pot }) => kind === 'matka' && steps(a, b).some(at => between(at, pot) < ELBOW));

function nearest(at: Point, prefix: string): NodeId | undefined {
  return Object.keys(NODES).filter(id => id.startsWith(prefix) && !(id in CORNERS) && dry(NODES[id], at))
    .sort((a, b) => between(NODES[a], at) - between(NODES[b], at))[0];
}

function buildLinks(): Record<NodeId, Link[]> {
  const links: Record<NodeId, Link[]> = Object.fromEntries(Object.keys(NODES).map(id => [id, []]));
  const join = (a: NodeId, b: NodeId, zebra = false): void => {
    const length = between(NODES[a], NODES[b]);
    links[a].push({ to: b, length, zebra });
    links[b].push({ to: a, length, zebra });
  };
  for (const [chains, zebra] of [[WAYS, false], [ZEBRAS, true]] as const) {
    for (const ids of chains.map(chain => chain.split(' '))) for (let i = 1; i < ids.length; i++) join(ids[i - 1], ids[i], zebra);
  }
  for (const side of ['i', 'o']) {
    for (let degrees = 0; degrees < 360; degrees += STEP) {
      const [a, b] = [side + degrees, side + (degrees + STEP) % 360];
      if (NODES[a] && NODES[b] && dry(NODES[a], NODES[b]) && !potsOn(NODES[a], NODES[b])) join(a, b);
    }
  }
  for (const [ids, side] of [[JOINS, 'i'], [['stairs', 'net'], 'o']] as const) {
    for (const id of ids) {
      const pavement = nearest(NODES[id], side);
      if (pavement) join(id, pavement);
    }
  }
  return links;
}

export const LINKS: Readonly<Record<NodeId, readonly Link[]>> = buildLinks();

/** The shortest way, both ends included, or an empty list when there is none. */
export function route(from: NodeId, to: NodeId): NodeId[] {
  const cost: Record<NodeId, number> = { [from]: 0 };
  const via: Record<NodeId, NodeId> = {};
  const open = new Set([from]);
  while (open.size) {
    const id = [...open].reduce((best, other) => cost[other] < cost[best] ? other : best);
    if (id === to) break;
    open.delete(id);
    for (const link of LINKS[id]) {
      const total = cost[id] + link.length;
      if (total >= (cost[link.to] ?? Infinity)) continue;
      cost[link.to] = total;
      via[link.to] = id;
      open.add(link.to);
    }
  }
  if (cost[to] === undefined) return [];
  const way = [to];
  while (way[0] !== from) way.unshift(via[way[0]]);
  return way;
}

export const isZebra = (a: NodeId, b: NodeId): boolean => LINKS[a].some(({ to, zebra }) => zebra && to === b);
