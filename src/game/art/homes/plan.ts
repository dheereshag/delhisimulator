import { SCOOTER_START, STAGES, type StageId } from '../../places.ts';
import type { Rect } from '../../map.ts';
import type { SimState } from '../../types.ts';
import { PLOTS } from '../enclave/plan.ts';
import { HOMES, isForSale, type HomeId, type MarketId } from '../../life/property/homes.ts';
import type { Layout, Place } from '../../systems/home/layout.ts';
import type { Point } from '../../systems/world.ts';

/** Inside of every home: where the back wall begins, where the floor does, and where the rooms end and the hallway starts. */
export const LEVEL = { top: 52, floor: 104, rooms: 187, bottom: 236 } as const;
/** Thickness of the walls between two rooms. */
export const BETWEEN = 6;
const BATH = 80;

/** Glass doors to a balcony, a roof or a garden, measured in the living room. */
export const GLASS: Record<MarketId, { x: number; w: number } | null> = { kitchenette: null, flat: { x: 62, w: 40 }, floor: { x: 66, w: 58 }, villa: { x: 72, w: 84 } };

export interface Room { x: number; w: number }
export interface Rooms { main: Room; kitchen: Room; bath: Room; bed: Room; spare: Room | null; left: number; right: number; door: number }

/** Widths from left to right. Where he sleeps in the living room, both are the same room. */
const WIDTHS: Record<MarketId, { left: number; main: number; kitchen: number; bed: number; spare: number }> = {
  kitchenette: { left: 77, main: 176, kitchen: 64, bed: 0, spare: 0 },
  flat: { left: 20, main: 146, kitchen: 64, bed: 118, spare: 84 },
  floor: { left: 34, main: 190, kitchen: 76, bed: 134, spare: 110 },
  villa: { left: 36, main: 236, kitchen: 84, bed: 150, spare: 120 },
};

export function roomsOf(home: MarketId): Rooms {
  const { left, main, kitchen, bed, spare } = WIDTHS[home];
  let x = left;
  const next = (w: number): Room => {
    const room = { x, w };
    x += w + BETWEEN;
    return room;
  };
  const rooms = { main: next(main), kitchen: next(kitchen), bath: next(BATH), bed: bed ? next(bed) : null, spare: spare ? next(spare) : null };
  return { ...rooms, bed: rooms.bed ?? rooms.main, left, right: x - BETWEEN, door: left + Math.round(main * 0.42) };
}

/** Walls between rooms, by their left edge. The bathroom brings its own two. */
export function partitions(home: MarketId): number[] {
  const { kitchen, bath, spare } = roomsOf(home);
  return [kitchen.x - BETWEEN, bath.x - BETWEEN, ...(spare ? [bath.x + bath.w, spare.x - BETWEEN] : [])];
}

/** The front door in the city, and where the scooter is left. */
export interface FrontDoor { door: Point; kerb: Point }
const FRONTS: Record<Exclude<MarketId, 'villa'>, FrontDoor> = {
  kitchenette: { door: { x: 325, y: 1012 }, kerb: { x: 376, y: 1012 } },
  flat: { door: { x: 895, y: 1864 }, kerb: { x: 895, y: 1726 } },
  floor: { door: { x: 1884, y: 1012 }, kerb: { x: 1832, y: 1012 } },
};

/** The door of one of them. In the Enclave every plot has its own. */
export function doorOf(home: MarketId, listing: string): FrontDoor {
  if (home !== 'villa') return FRONTS[home];
  const { door, curb } = PLOTS.find(({ id }) => id === listing) ?? PLOTS[1];
  return { door, kerb: curb };
}

/** The one he lives behind. */
export function frontOf({ life: { property } }: SimState): FrontDoor {
  const { home, held } = property;
  if (!isForSale(home)) return { door: SCOOTER_START, kerb: SCOOTER_START };
  return doorOf(home, held.find(one => one.home === home)?.listing ?? '');
}

/** Everything about a home that has a place in it: what the map had in Room 11, and what E works on. */
export interface Dwelling {
  home: MarketId;
  stage: StageId;
  name: string;
  wake: Point;
  door: Point;
  /** What the map calls them, moved here. */
  props: Record<string, { x: number; y: number; depth?: number }>;
  targets: Record<string, { x: number; y: number; radius?: number }>;
  /** What he bumps into, and the part of it that is there before he has any furniture. */
  walls: readonly Rect[];
  shell: readonly Rect[];
  burner: Point; fan: Point; tube: Point; beam: Point; washroom: Point; laptop: Point;
  /** Standing here he is cooking. */
  kitchen: Rect;
  /** The dog’s corner, the trunk with the papers, the heater and the good tea. */
  sack: Point; bowl: Point; trunk: Point; heater: Point; tea: Point;
  /** The middle of the best room, for guests. */
  middle: Point;
  layout: Layout;
}

const HUNG = 1.5;
const FLAT = 0.9;

/** Lays a home out from the widths of its rooms. Everything is measured from the left of a room and from the foot of the back wall. */
function furnish(home: MarketId): Dwelling {
  const stage: StageId = home;
  const [left, top] = STAGES[stage].rect;
  const rooms = roomsOf(home);
  const at = (x: number, y: number, rest: object = {}): Point & { depth?: number } => ({ x: Math.round(left + x), y: top + LEVEL.floor + y, ...rest });
  const shared = rooms.bed === rooms.main;
  const [b, bw] = [rooms.bed.x, rooms.bed.w];
  const window = b + (shared ? 78 : Math.round(bw * 0.52));
  const [k, t] = [rooms.kitchen.x, rooms.bath.x];
  const cooker = k + 31;
  const bare = shell(home, left, top);
  return {
    home, stage, name: HOMES[home].address,
    wake: at(b + 37, 30), door: at(rooms.door, 126),
    props: {
      'window-view': at(window, -9), 'window-frame': at(window, -7), curtains: at(window, -5),
      bed: at(b + 14, 34), 'side-table': at(b + 32, 11), phone: at(b + 32, 5, { depth: top + LEVEL.floor + 13 }), slippers: at(b + 34, 36),
      tubelight: at(b + 26, -26), 'light-switch': at(b + 44, -11), 'fan-switch': at(b + 51, -11),
      wardrobe: at(b + bw - 18, 15), purifier: at(b + bw - 10, shared ? 88 : 56),
      kitchen: at(cooker, 14), cylinder: at(k + 9, 12), shelf: at(cooker - 2, -15),
      bucket: at(t + 6, 95), meter: at(rooms.main.x + rooms.main.w - 7, -14),
      poster: at(...picture(rooms, shared)), calendar: at(...almanac(rooms, shared)), rug: at(rooms.main.x + rooms.main.w * 0.5, shared ? 62 : 58),
    },
    targets: {
      bed: at(b + 26, 29), phone: at(b + 32, 16), window: at(window, 8), light_switch: at(b + 44, 7), fan_switch: at(b + 51, 7),
      wardrobe: at(b + bw - 18, 22), purifier: at(b + bw - 14, shared ? 91 : 59), stove: at(cooker, 21), bucket: at(t + 8, 98),
      calendar: at(almanac(rooms, shared)[0], 6), meter_box: at(rooms.main.x + rooms.main.w - 8, 8), washroom: at(t + 40, 28, { radius: 40 }),
      laptop: at(rooms.main.x + 27, 74),
    },
    shell: [...bare, [left + k + 4, top + LEVEL.floor + 2, 44, 12]],
    walls: [...bare, ...solid(left, top + LEVEL.floor, b, bw, k, rooms)],
    burner: at(cooker - 9, -2), fan: at(rooms.main.x + rooms.main.w * 0.55, 44), tube: at(b + 26, -24), beam: at(window - 49, -8),
    washroom: at(t, -31), laptop: at(rooms.main.x + 8, 60),
    kitchen: [left + k, top + LEVEL.floor, rooms.kitchen.w, 44],
    sack: at(rooms.main.x + rooms.main.w - 22, 104), bowl: at(rooms.main.x + rooms.main.w - 4, 98),
    trunk: at(b + 24, 52), heater: at(rooms.main.x + rooms.main.w * 0.5, 80), tea: at(cooker, 26),
    middle: at(rooms.main.x + rooms.main.w * 0.55, 74),
    layout: layout(home, at, rooms, { window, cooker, shared }),
  };
}

const picture = ({ main }: Rooms, shared: boolean): [number, number] => [main.x + (shared ? 107 : 13), -18];
const almanac = ({ main }: Rooms, shared: boolean): [number, number] => [main.x + (shared ? 60 : 42), shared ? -28 : -16];

/** The walls of the house, with a gap in front of every room. */
function shell(home: MarketId, left: number, top: number): Rect[] {
  const { left: from, right: to, bath } = roomsOf(home);
  const { floor, rooms, bottom } = LEVEL;
  const wide = to - from;
  return [
    [left + from, top + LEVEL.top, wide, floor - LEVEL.top], [left + from - 10, top + LEVEL.top, 10, bottom - LEVEL.top + 10], [left + to, top + LEVEL.top, 10, bottom - LEVEL.top + 10],
    [left + from, top + bottom, wide, 10],
    ...partitions(home).map((x): Rect => [left + x, top + floor, BETWEEN, rooms - floor]),
    [left + bath.x, top + rooms - 7, 25, 6], [left + bath.x + 55, top + rooms - 7, 25, 6],
    [left + bath.x + 2, top + floor, 76, 8], [left + bath.x + 54, top + floor + 20, 26, 26],
  ];
}

/** What he bumps into, wherever he lives. */
function solid(left: number, floor: number, b: number, bw: number, k: number, { main, bath }: Rooms): Rect[] {
  const shared = b === main.x;
  return ([
    [b + 6, 4, 16, 30], [b + 28, 2, 8, 9], [k + 4, 2, 44, 12], [b + bw - 28, 2, 20, 13], [b + bw - 16, shared ? 80 : 48, 12, 8], [bath.x + 1, 88, 10, 7], [main.x + 10, 77, 34, 10],
  ] as const).map(([x, y, w, h]) => [left + x, floor + y, w, h]);
}

function layout(home: MarketId, at: (x: number, y: number, rest?: object) => Point & { depth?: number }, rooms: Rooms, { window, cooker, shared }: { window: number; cooker: number; shared: boolean }): Layout {
  const { main, bed, kitchen, bath } = rooms;
  const m = main.x;
  const right = m + main.w;
  const hung = (x: number, y: number, spot?: Place['spot'], over = 0): Place => ({ ...at(x, y), depth: HUNG + over, spot });
  const spot = (x: number, y: number, radius: number): Layout['desk'] => ({ ...at(x, y), radius });
  const wall = (x: number, y: number, w: number, h: number): Rect => [at(x, y).x, at(x, y).y, w, h];
  const [px, py] = picture(rooms, shared);
  const [ax, ay] = almanac(rooms, shared);
  const shelf = m + (shared ? 112 : 26);
  const fridge = kitchen.x + 55;
  const guitar = m + (shared ? 93 : 8);
  const glass = GLASS[home];
  return {
    wall: { ...at(m, LEVEL.top - LEVEL.floor), w: main.w, h: LEVEL.floor - LEVEL.top }, glass: glass ? { x: glass.x - 3, w: glass.w + 6 } : undefined, bare: true, floor: { ...at(m, 0), w: main.w, h: LEVEL.bottom - LEVEL.floor },
    places: {
      cricketer: hung(px, py), poster: hung(px + 12, py), almanac: hung(ax, ay + 2, spot(ax, 6, 10)),
      mirror: hung(bed.x + 47, -20, spot(bed.x + 47, 18, 8)), fairylights: hung(m + main.w * (shared ? 0.62 : 0.5), -34, undefined, 0.2),
      photos: hung(shared ? m + 118 : m + main.w * 0.5, -31, spot(shared ? m + 118 : m + main.w * 0.5, 22, 6)),
      shirt: hung(window - 7, -8, undefined, 0.1), plant: hung(window - 1, 1, spot(window + 6, 14, 9), 0.3),
      tv: hung(shared ? right - 24 : right - 34, -20, spot(right - 38, 32, 10)),
      bookshelf: { ...at(shelf, 11), wall: wall(shelf - 12, 2, 24, 8), spot: spot(shelf, 18, 9) },
      rug: { ...at(m + main.w * 0.5, shared ? 62 : 58), depth: FLAT }, broom: at(kitchen.x + kitchen.w - 4, 32),
      beanbag: { ...at(right - 36, 46), wall: wall(right - 44, 39, 16, 5), spot: spot(right - 36, 46, 13) },
      fridge: { ...at(fridge, 14), wall: wall(fridge - 6, 4, 13, 9), spot: spot(fridge, 21, 11) },
      guitar: { ...at(guitar, shared ? 14 : 40), wall: wall(guitar - 4, shared ? 7 : 33, 8, 6), spot: spot(guitar + (shared ? 0 : 8), shared ? 20 : 42, 8) },
      cooler: { ...at(right - 12, 70), wall: wall(right - 21, 61, 18, 8) },
      dishes: { ...at(cooker - 14, 21), depth: at(0, 21).y, spot: spot(cooker - 15, 25, 7) },
      inverter: { ...at(m + 12, 128), wall: wall(m + 4, 118, 16, 9) }, geyser: hung(bath.x + 28, -16),
    },
    desk: spot(m + 27, 74, 16), lamp: at(m + 15, 63), kettle: { ...at(cooker + 10, -6), spot: spot(cooker - 6, 24, 6) },
    dust: [at(m + 60, 40), at(right - 20, 90), at(bed.x + 50, 62), at(m + 70, 112)],
    lizard: { left: at(bed.x + 40, 0).x, right: at(bed.x + 76, 0).x, top: at(0, -46).y, bottom: at(0, -40).y },
    neighbour: at(right, -10), doorstep: [at(rooms.door + 24, 128), at(rooms.door + 38, 128), at(rooms.door - 22, 128), at(rooms.door + 52, 128)],
  };
}

const made = new Map<MarketId, Dwelling>();

/** Where everything is in a home, or null for Room 11, where it is where the map has put it. */
export function dwellingOf(home: HomeId): Dwelling | null {
  if (home === 'room' || home === 'farmhouse') return null;
  if (!made.has(home)) made.set(home, furnish(home));
  return made.get(home)!;
}

/** The desk with everything on it, and room for the elbows of whoever stands in front of it. */
const AT_THE_DESK = 58;
/** Between two people who know each other, and from anybody to a piece of furniture. */
const [ELBOWS, CLEAR] = [27, 7];

/** Where guests stand in the best room: on the free floor beside the desk, one row behind the other. Whoever lives there keeps his own place for as long as there are others. */
export function standing(home: MarketId, his: Point = { x: 0, y: 0 }): Point[] {
  const { main } = roomsOf(home);
  const { walls, layout: { places } } = dwellingOf(home)!;
  const [left, top] = STAGES[home].rect;
  const taken = [...walls, ...Object.values(places).flatMap(({ wall }) => wall ? [wall] : [])];
  const free = ({ x, y }: Point): boolean => !taken.some(([a, b, w, h]) => x > a - CLEAR && x < a + w + CLEAR && y > b - 2 && y < b + h + CLEAR);
  const across = Array.from({ length: Math.floor((main.w - AT_THE_DESK - 8) / ELBOWS) + 1 }, (_, i) => main.x + AT_THE_DESK + i * ELBOWS);
  const spots = [54, 82, 112].flatMap((y, row) => across.map(x => ({ x: Math.round(left + x + row % 2 * 6), y: top + LEVEL.floor + y }))).filter(free);
  const near = (at: Point): boolean => Math.hypot(at.x - his.x, at.y - his.y) < ELBOWS - 5;
  return [...spots.filter(at => !near(at)), ...spots.filter(near)];
}
