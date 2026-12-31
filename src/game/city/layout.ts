import { pieces } from '../art/landmarks/index.ts';
import type { Piece } from '../art/landmarks/kit.ts';
import { ring } from '../district.ts';
import type { Rect } from '../map.ts';
import { PLACES, VIADUCT, type PlaceId } from '../places.ts';
import type { Point } from '../systems/world.ts';

/** One piece standing somewhere. `x` and `y` are the middle of its feet. */
export interface Put extends Point {
  piece: string;
  flip?: boolean;
  /** Hangs above everybody, such as wires and roofs. */
  over?: boolean;
  /** Moves the piece forward or back in the drawing order. */
  lift?: number;
  /** Only there on Sundays, or only on the other days. */
  on?: 'sunday' | 'weekdays';
}

type Extras = Omit<Put, 'piece' | 'x' | 'y'>;
type Row = readonly [piece: string, x: number, y: number, extras?: Extras];

const over = { over: true } as const;
const flip = { flip: true } as const;
const sunday = { on: 'sunday' } as const;
const weekdays = { on: 'weekdays' } as const;

/** Offsets from the top left of each place. */
const IN_PLACES: Partial<Record<PlaceId, readonly Row[]>> = {
  station: [
    ['hall', 90, 76],
  ],
  maidan: [
    ['wall-notice', 32, 10], ['wall-stumps', 96, 10], ['khanna', 275, 70], ['scoreboard', 42, 72], ['flagLine', 173, 0, over],
    ['kit', 138, 66], ['brickWicket', 102, 126], ['stumps', 230, 126], ['neem', 18, 142], ['gulmohar', 24, 212],
    ['neem', 314, 122], ['charpai', 298, 138], ['roller', 294, 196], ['stump', 70, 212], ['stump', 92, 216], ['garden-bench', 236, 212],
  ],
  khau: [
    ['chole', 36, 72], ['momo', 100, 72], ['arch', 160, 30], ['golgappa', 26, 208], ['kulfi', 72, 208], ['jalebi', 125, 208], ['paan', 176, 208],
    ['table', 36, 122], ['stool-red', 18, 126], ['stool-blue', 54, 126], ['table', 168, 138], ['stool-green', 150, 141], ['stool-red', 186, 141],
    ['pole', 4, 140], ['pole', 197, 140], ['garland', 101, 102, over],
  ],
  garden: [
    ['tomb', 230, 112], ['fountain', 230, 176], ['spire', 158, 152], ['spire', 302, 152], ['plaque', 58, 36],
    ...[17, 51, 85, 176, 306, 340, 374, 402].map((x): Row => ['hedge', x, 12]),
    ...[17, 51, 158, 192, 226, 260, 294, 328, 362, 396].map((x): Row => ['hedge', x, 228]),
    ['lantern', 106, 60], ['lantern', 154, 60], ['lantern', 92, 176], ['lantern', 292, 208],
    ['garden-bench', 34, 84], ['garden-bench', 34, 166], ['garden-bench', 326, 210], ['garden-bench', 384, 210],
    ['amaltas', 10, 33], ['neem', 398, 74], ['gulmohar', 342, 52], ['peepal', -8, 192], ['shrub', 288, 132], ['shrub', 172, 132], ['shrub', 404, 132],
  ],
  akhada: [
    ['akhada-wall', 75, 44], ['akhada-roof', 75, 78], ['press', 38, 70], ['dumbbells', 88, 60], ['tyres', 120, 72], ['tyres', 122, 148, flip],
    ['pennant', 14, 198],
  ],
  gurudwara: [
    ['gurudwara-hall', 125, 104], ['langar', 226, 106], ['nishan', 26, 112], ['shoes', 82, 118],
    ['marble-rail', 12, 152], ['marble-rail', 52, 152], ['marble-rail', 92, 152], ['shrub', 178, 124], ['shrub', 204, 124], ['shrub', 230, 124],
  ],
  colony: [
    ['flats', 125, 106], ['sale-board', 218, 146], ['name-arch', 125, 198], ['cabin', 196, 196], ['palm', 14, 142], ['palm', 262, 84],
    ['shrub', 58, 124], ['shrub', 82, 124], ['shrub', 168, 124], ['hedge', 56, 190], ['hedge', 240, 190],
  ],
  park: [
    ['tyre-row', 34, 8], ['tyre-row', 98, 8], ['swings', 32, 50], ['seat', 23, 41], ['seat', 41, 41], ['slide', 104, 50], ['seesaw', 30, 80], ['roundabout', 106, 92], ['park-sign', 16, 114],
    ['gulmohar', -12, 70],
  ],
  wheels: [['wheels-front', 88, 84]],
  socket: [['socket-front', 86, 84], ['charger-dead', 14, 108], ['charger', 34, 108], ['charger-dead', 54, 108]],
  family: [['family-front', 136, 118], ['palm', 12, 128], ['palm', 262, 128], ['flowerbed', 60, 152], ['flowerbed', 214, 152]],
  used: [['used-hut', 200, 74], ['used-sign', 24, 40], ['used-bunting', 118, 62, over], ['used-bunting', 118, 138, over]],
  yard: [
    ['yard-gate', 84, 36], ['yard-fence', 180, 26], ['yard-fence', 244, 26], ['yard-fence', 304, 26], ['yard-rostrum', 290, 92],
    ['yard-bench', 226, 108], ['yard-bench', 226, 128], ['yard-bench', 284, 128],
  ],
  bazaar: [
    ...[25, 75, 125, 175].map((x): Row => ['frame', x, 50, weekdays]),
    ['clothes', 25, 50, sunday], ['toys', 75, 50, sunday], ['bangles', 125, 50, sunday], ['brass', 175, 50, sunday],
    ['footwear', 30, 88, sunday], ['books', 114, 88, sunday], ['bazaar-board', 100, -3],
  ],
};

/** The rest of the district, in world coordinates. */
const POCKETS: Record<string, readonly Row[]> = {
  /** An older Delhi between the ring road and Chai Pe Charcha. */
  gali: [
    ['rose', 581, 1030], ['gali-gate', 627, 1030], ['love-wall', 520, 1034], ['neem', 604, 906], ['peepal', 618, 966],
  ],
  nursery: [
    ['greenNet', 1616, 1002], ['pot-rack', 1598, 984], ['pot-rack', 1646, 962], ['nursery-sign', 1610, 1036], ['shrub', 1580, 1014], ['palm', 1576, 946], ['eucalyptus', 1590, 908],
  ],
  tower: [
    ['tower', 464, 1424], ['handpump', 620, 1586], ['buckets', 580, 1612],
    ['eucalyptus', 484, 1590], ['cycle', 508, 1610],
  ],
  autos: [
    ['taxiStand', 1660, 1622], ['charpai', 1716, 1560], ['auto', 1644, 1590], ['auto', 1686, 1598], ['neem', 1596, 1598], ['mirrorTree', 1590, 1608], 
    ['ambassador', 1668, 1554],
  ],
  site: [['scaffold', 722, 1860], ['rubble', 642, 1792]],
  chaupal: [['banyan', 1500, 1842], ['garden-bench', 1580, 1772]],
  tank: [['tanker', 800, 826], ['peepal', 866, 752], ['phoneBooth', 872, 826], ['neem', 748, 790]],
  corner: [['peepal', 1468, 776], ['cycle-stand', 1410, 828], ['garden-bench', 1486, 806]],
  avenue: [
    ['shelter', 1008, 912], ['junctionBox', 1032, 972], ['amaltas', 992, 1020], ['flowerbed', 1012, 866], ['flowerbed', 1212, 866],
    ['matkas', 1204, 912], ['gulmohar', 1206, 986], ['garden-bench', 1200, 1026], ['hoarding', 1004, 1500], ['shelter', 1008, 1596],
    ['neem', 990, 1552], ['flowerbed', 1012, 1424], ['phoneBooth', 1184, 1454], ['letterbox', 1210, 1454],
    ['amaltas', 1214, 1532], ['ambassador', 1202, 1562], ['cycle', 1190, 1612], ['milestone', 1194, 664], ['matkas', 1010, 700], ['flowerbed', 1210, 694],
  ],
  south: [
    ['gulmohar', 1020, 1988], ['palm', 1180, 1972], ['garden-bench', 1220, 1984], ['neem', 780, 1926],
  ],
  posters: [
    ['ad-coaching', 700, 616], ['ad-clean', 572, 700], ['ad-tuition', 776, 577], ['ad-tiffin', 1290, 520], ['ad-bank', 1450, 584], ['ad-mural', 1540, 632],
  ],
};

/** What stands on the far side of the ring road, by compass angle: 0 is east, 90 south. */
const VERGE: readonly (readonly [piece: string, angle: number])[] = [
  ['handpump', 340], ['matkas', 0], ['junctionBox', 20], ['cycle', 40], ['matkas', 60], ['milestone', 80], ['milestone', 100], ['handpump', 120],
  ['junctionBox', 140], ['cycle', 160], ['matkas', 180], ['letterbox', 200], ['handpump', 210], ['junctionBox', 330],
];

const TRUNKS = Array.from({ length: 12 }, (_, i) => 92 + i * VIADUCT.spacing);

/** Every pier stands on the verge. Two of them would otherwise be in the footpath. */
export const PIERS: readonly Point[] = TRUNKS.map(x => ({ x, y: Math.abs(x - ring.x) < 100 ? VIADUCT.foot - 30 : VIADUCT.foot }));

function place(rows: readonly Row[], left = 0, top = 0): Put[] {
  return rows.map(([piece, x, y, extras]) => ({ piece, x: left + x, y: top + y, ...extras }));
}

function onVerge(degrees: number, radius = 824): Point {
  const angle = degrees * Math.PI / 180;
  return { x: Math.round(ring.x + Math.cos(angle) * radius), y: Math.round(ring.y + Math.sin(angle) * radius) };
}

export const CITY: readonly Put[] = [
  ...Object.entries(IN_PLACES).flatMap(([id, rows]) => place(rows, ...PLACES[id as PlaceId].rect.slice(0, 2) as [number, number])),
  ...Object.values(POCKETS).flatMap(rows => place(rows)),
  ...VERGE.map(([piece, angle]) => ({ piece, ...onVerge(angle) })),
  ...PIERS.map(at => ({ piece: 'pier', ...at })),
];

export const pieceOf = ({ piece }: Put): Piece => pieces[piece];

/** The solid parts of a piece where it stands. */
export function solids(put: Put): Rect[] {
  return (pieceOf(put).solid ?? []).map(([x, y, w, h]) => [put.x + (put.flip ? -x - w : x), put.y + y, w, h]);
}

export const isUp = ({ on }: Put, sunday: boolean): boolean => !on || (on === 'sunday') === sunday;

/** The duck pond and the temple's pool. Nobody walks on either. */
export const WATERS: readonly Rect[] = [
  [1497, 1322, 76, 6], [1487, 1328, 96, 28], [1497, 1356, 76, 6], [1180, 1904, 98, 48],
];

export function cityWalls(sunday: boolean): Rect[] {
  return [...WATERS, ...CITY.filter(put => isUp(put, sunday)).flatMap(solids)];
}

const hits = ([x, y, w, h]: Rect, at: Point, margin: number): boolean =>
  at.x > x - margin && at.x < x + w + margin && at.y > y - margin && at.y < y + h + margin;

const PICTURES: readonly Rect[] = CITY.filter(put => !put.over).map(put => {
  const { w, h } = pieceOf(put);
  return [put.x - w / 2, put.y - h, w, h];
});

/** Forecourts that reach further than their places. */
const FORECOURTS: readonly Rect[] = [[1164, 1750, 278, 226], [760, 1750, 290, 232], [1180, 1170, 436, 250]];

/** Whether a tree or lamp can stand here without spoiling a place, a picture or somebody's way in. */
export function roomForTree(x: number, y: number): boolean {
  const spots: Point[] = Object.values(PLACES).flatMap(({ door, curb }) => [door, curb]);
  if ([...FORECOURTS, ...Object.values(PLACES).map(({ rect }) => rect)].some(rect => hits(rect, { x, y }, 20))) return false;
  if (spots.some(spot => Math.hypot(spot.x - x, spot.y - y) < 40)) return false;
  return !PICTURES.some(rect => hits(rect, { x, y: y - 30 }, 28));
}

/** A lamp may stand in front of a picture, but not inside a wall or in a doorway. */
export function roomForLamp(x: number, y: number): boolean {
  if (Object.values(PLACES).some(({ door, curb }) => [door, curb].some(spot => Math.hypot(spot.x - x, spot.y - y) < 26))) return false;
  return !CITY.flatMap(solids).some(rect => hits(rect, { x, y }, 12));
}

/** Where people queue at the stalls of Khau Gali. */
export const STALLS = Object.fromEntries(CITY.filter(({ piece }) => ['chole', 'momo', 'golgappa', 'kulfi', 'jalebi', 'paan'].includes(piece))
  .map(({ piece, x, y }) => [piece, { x, y: y + 8 }])) as Record<'chole' | 'momo' | 'golgappa' | 'kulfi' | 'jalebi' | 'paan', Point>;
