import type { Rect } from '../../map.ts';
import { STAGES } from '../../places.ts';
import type { Road, Surface } from '../../surface.ts';

/** The countryside, from the city's last signboard to the river. Everything in this folder is measured from the stage's own corner. */
export const LAND = { w: STAGES.country.rect[2], h: STAGES.country.rect[3] } as const;

type Spot = Readonly<{ x: number; y: number }>;

const [LEFT, TOP] = STAGES.country.rect;

/** From the plan to the map everything stands on, and back. */
export const place = ({ x, y }: Spot): { x: number; y: number } => ({ x: LEFT + x, y: TOP + y });
export const placeRect = ([x, y, w, h]: Rect): Rect => [LEFT + x, TOP + y, w, h];
export const local = ({ x, y }: Spot): { x: number; y: number } => ({ x: x - LEFT, y: y - TOP });
export const inRect = ([left, top, w, h]: Rect, { x, y }: Spot, margin = 0): boolean =>
  x >= left - margin && x <= left + w + margin && y >= top - margin && y <= top + h + margin;

// --- Roads ---

/** Half the tarmac of a real road, and of one that was paid for as if it were real. */
export const WIDE = 41;
export const NARROW = 26;

export const HIGHWAY = { y: 132, east: 112, west: 152 } as const;
/** Where the highway is left for the villages: down under the railway, then west along what used to be the main road. */
export const TURNING = { x: 2090, top: 132, bottom: 478 } as const;
export const OLD_ROAD = { y: 478, from: 1300, to: 2131 } as const;
export const LANE_DOWN = { x: 1326, top: 478, bottom: 686 } as const;
export const VILLAGE_ROAD = { y: 686, from: 512, to: 2112 } as const;

/** The highway dug up in a year nobody can agree on. Everybody shares what is left. */
export const DIGGINGS: Rect = [1216, 91, 272, 82];
export const TOLL = { x: 850, half: 72 } as const;
export const RAILWAY = { top: 300, bottom: 348 } as const;
export const UNDERPASS: Rect = [2049, 290, 82, 70];
export const RIVER = 1012;
export const POND: Rect = [566, 742, 196, 92];

// --- Places people mean when they say a name ---

export const SPOTS = {
  cityEnd: { x: 40, y: HIGHWAY.west },
  arrival: { x: 34, y: HIGHWAY.east },
  busStop: { x: 1270, y: 658 },
  diner: { x: 470, y: 262 },
  pump: { x: 1078, y: 236 },
  bittu: { x: 1010, y: 252 },
  kiln: { x: 1690, y: 84 },
  accountant: { x: 614, y: 654 },
  grocery: { x: 722, y: 654 },
  shrines: { x: 868, y: 654 },
  council: { x: 1000, y: 654 },
  school: { x: 1150, y: 654 },
  square: { x: 890, y: 790 },
  handPump: { x: 990, y: 752 },
  dharampal: { x: 1092, y: 806 },
  kamla: { x: 1216, y: 806 },
  dairy: { x: 1560, y: 654 },
  well: { x: 1716, y: 648 },
  press: { x: 1570, y: 790 },
  pit: { x: 1740, y: 780 },
  market: { x: 1990, y: 800 },
  gate: { x: 505, y: 686 },
  stand: { x: 540, y: 706 },
  canal: { x: 1380, y: 996 },
  scale: { x: 2080, y: 838 },
  fire: { x: 312, y: 736 },
} as const;
export type SpotId = keyof typeof SPOTS;

// --- The farm ---

/** Six strips on paper, five and a half on the ground. */
export const PLOT: Rect = [84, 596, 416, 344];
/** The opening in the fence that a trolley just fits through. */
export const GATEWAY = { x: 500, top: 670, bottom: 704 } as const;
/** Middle of the house's front wall, on the ground. */
export const HOUSE = { x: 190, y: 736 } as const;
export const HOUSE_WALL: Rect = [116, 694, 148, 42];
export const GARDEN: Rect = [300, 604, 180, 56];
export const YARD: Rect = [276, 664, 216, 80];
export const SHED = { x: 128, y: 934 } as const;

export const STRIP = { x: 112, w: 368, h: 46 } as const;
/** Top edge of each strip he works. A ditch runs along above it. */
export const STRIPS = [784, 852] as const;
export const ROWS = 4;
export const rowY = (strip: number, row: number): number => STRIPS[strip] + 8 + row * 11;
/** Kamla's onions begin where his ditch ends. */
export const ONIONS: Rect = [506, 744, 46, 62];

// --- The village road and its holes ---

export interface Hole extends Spot { id: string; name: string; rx: number; ry: number }

/** As entered in Munni's register, with the names she gave them. */
export const HOLES: readonly Hole[] = [
  { id: 'gate', name: 'The Doorbell', x: 1322, y: 548, rx: 13, ry: 6 },
  { id: 'twins', name: 'The Twins', x: 1338, y: 622, rx: 15, ry: 6 },
  { id: 'minister', name: 'The Minister', x: 1262, y: 684, rx: 21, ry: 10 },
  { id: 'duck', name: 'Duck House', x: 1120, y: 692, rx: 24, ry: 11 },
  { id: 'exam', name: 'The Exam', x: 978, y: 678, rx: 15, ry: 7 },
  { id: 'grandma', name: 'Grandma', x: 838, y: 694, rx: 18, ry: 8 },
  { id: 'monday', name: 'Monday', x: 690, y: 680, rx: 14, ry: 7 },
  { id: 'milk', name: 'Milk Tax', x: 1584, y: 682, rx: 20, ry: 9 },
];
/** Too small to have been given a name yet. */
const DENTS: readonly Spot[] = [
  { x: 1310, y: 586 }, { x: 1206, y: 700 }, { x: 1046, y: 668 }, { x: 908, y: 704 }, { x: 760, y: 672 }, { x: 610, y: 696 },
  { x: 1400, y: 696 }, { x: 1470, y: 674 }, { x: 1660, y: 698 }, { x: 1760, y: 676 }, { x: 1850, y: 694 }, { x: 1960, y: 680 }, { x: 2050, y: 696 },
];
/** The highway and the old road have a few that belong to nobody's story. */
const STRAY: readonly Spot[] = [
  { x: 1244, y: 116 }, { x: 1300, y: 150 }, { x: 1356, y: 122 }, { x: 1420, y: 156 }, { x: 1462, y: 110 },
  { x: 2078, y: 236 }, { x: 1890, y: 468 }, { x: 1700, y: 494 }, { x: 1520, y: 464 },
];
export const SMALL_HOLES = [...DENTS, ...STRAY];

/** What has happened to the village road so far. The road missions change it, and everything on wheels feels it. */
export const roadworks = { mended: false, share: 1 };

const onVillageRoad = ({ x, y }: Spot): boolean =>
  (Math.abs(y - VILLAGE_ROAD.y) <= NARROW && x >= VILLAGE_ROAD.from && x <= VILLAGE_ROAD.to) ||
  (Math.abs(x - LANE_DOWN.x) <= NARROW && y > OLD_ROAD.y + WIDE && y < VILLAGE_ROAD.y);

const onHighway = ({ y }: Spot): boolean => Math.abs(y - HIGHWAY.y) <= WIDE + 3;
const onTurning = ({ x, y }: Spot): boolean => Math.abs(x - TURNING.x) <= WIDE && y >= TURNING.top && y <= TURNING.bottom + WIDE;
const onOldRoad = ({ x, y }: Spot): boolean => Math.abs(y - OLD_ROAD.y) <= WIDE && x >= OLD_ROAD.from && x <= OLD_ROAD.to;

/** Bare earth: yards, the short cut along the fields, the market ground. */
export const EARTH: readonly Rect[] = [
  [330, 176, 360, 118], [996, 176, 190, 96], [1550, 10, 290, 80],
  [560, 640, 690, 20], [790, 712, 200, 104], [1010, 806, 290, 74], [1500, 640, 640, 20], [1500, 712, 170, 110], [1846, 712, 290, 172],
  [512, 900, 1140, 34], [1620, 822, 34, 100], [1262, 712, 30, 200], YARD, [84, 736, 200, 34],
];

/** What the wheels are on. */
export function countrySurface(x: number, y: number): Surface {
  const at = local({ x, y });
  if (inRect(DIGGINGS, at)) return 'track';
  if (onHighway(at) || onTurning(at) || onOldRoad(at)) return 'road';
  if (onVillageRoad(at)) return roadworks.mended ? 'road' : 'grass';
  return EARTH.some(rect => inRect(rect, at)) ? 'track' : 'grass';
}

/** Every road under a point. A narrow road is reported as wide as the others, so that the kerb is where its edge is. */
export function countryRoads(x: number, y: number): Road[] {
  const at = local({ x, y });
  const roads: Road[] = [];
  if (onHighway(at)) roads.push({ along: 0, across: at.y - HIGHWAY.y });
  if (onTurning(at)) roads.push({ along: Math.PI / 2, across: TURNING.x - at.x });
  if (onOldRoad(at)) roads.push({ along: 0, across: at.y - OLD_ROAD.y });
  if (!onVillageRoad(at)) return roads;
  const scale = WIDE / NARROW;
  if (Math.abs(at.y - VILLAGE_ROAD.y) <= NARROW) roads.push({ along: 0, across: (at.y - VILLAGE_ROAD.y) * scale });
  if (Math.abs(at.x - LANE_DOWN.x) <= NARROW) roads.push({ along: Math.PI / 2, across: (LANE_DOWN.x - at.x) * scale });
  return roads;
}

/** Within a wheel's reach of a hole that has not been filled. */
export function countryHole(x: number, y: number): boolean {
  const at = local({ x, y });
  const within = (hole: Spot, rx: number, ry: number): boolean => Math.abs(hole.x - at.x) < rx && Math.abs(hole.y - at.y) < ry;
  if (STRAY.some(hole => within(hole, 11, 6))) return true;
  return !roadworks.mended && (HOLES.some(hole => within(hole, hole.rx, hole.ry)) || DENTS.some(hole => within(hole, 9, 5)));
}

// --- What cannot be walked through ---

/** Banks, water and the ends of the land. Buildings bring their own. */
export const BANKS: readonly Rect[] = [
  [0, -20, LAND.w, 34], [0, RIVER, LAND.w, 120],
  [0, RAILWAY.top, UNDERPASS[0], RAILWAY.bottom - RAILWAY.top], [UNDERPASS[0] + UNDERPASS[2], RAILWAY.top, 100, RAILWAY.bottom - RAILWAY.top],
  [POND[0] + 12, POND[1] + 10, POND[2] - 24, POND[3] - 18],
];
