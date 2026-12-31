import type { Rect } from '../../map.ts';
import { STAGES } from '../../places.ts';

export interface Spot { x: number; y: number }

/** Orchid Enclave on its own sheet of paper, 1800 by 420. Everything here is measured on it; `place` puts it on the map. */
const [LEFT, TOP, W, H] = STAGES.enclave.rect;
export const SHEET = { w: W, h: H } as const;
export const place = ({ x, y }: Spot): Spot => ({ x: LEFT + x, y: TOP + y });
export const placeRect = ([x, y, w, h]: Rect): Rect => [LEFT + x, TOP + y, w, h];
export const local = ({ x, y }: Spot): Spot => ({ x: x - LEFT, y: y - TOP });
export const within = ({ x, y }: Spot): boolean => x >= LEFT && x <= LEFT + W && y >= TOP && y <= TOP + H;

/** From the houses to the lawns, row by row. */
export const ROWS = { fronts: 188, avenue: 212, lanes: [229, 261], kerb: 278, green: 294 } as const;

/** The wall between everybody and thirty families. The avenue goes through the gate, everything else through the other one. */
export const WALL = { x: 118, w: 8 } as const;
export const GATE = { top: 206, bottom: 284, stop: 96, guard: { x: 106, y: 208 } } as const;
export const SERVICE = { top: 344, bottom: 372, y: 358, window: { x: 98, y: 340 }, turn: 330 } as const;

/** Where he comes in from the ring road, and where he leaves again. */
export const ARRIVE = { x: 26, y: 254 } as const;

export type FrontId = 'marble' | 'valerian' | 'bakery' | 'arcade' | 'gallery' | 'palmyra' | 'club' | 'orchids' | 'nine' | 'one' | 'plot1' | 'plot2' | 'plot3';
export interface Front { x: number; w: number; door: number }

/** Every address on the avenue, from the gate to the far wall. `door` is where its path meets the pavement. */
export const FRONTS: Record<FrontId, Front> = {
  one: { x: 130, w: 98, door: 176 },
  marble: { x: 232, w: 144, door: 304 },
  valerian: { x: 384, w: 92, door: 430 },
  bakery: { x: 484, w: 92, door: 516 },
  arcade: { x: 584, w: 156, door: 662 },
  plot1: { x: 746, w: 58, door: 775 },
  gallery: { x: 810, w: 98, door: 859 },
  palmyra: { x: 916, w: 206, door: 1019 },
  orchids: { x: 1130, w: 124, door: 1172 },
  plot2: { x: 1260, w: 60, door: 1290 },
  nine: { x: 1326, w: 112, door: 1382 },
  plot3: { x: 1444, w: 64, door: 1476 },
  club: { x: 1516, w: 232, door: 1632 },
};

/** Where he stands at a door. */
export const doorAt = (id: FrontId): Spot => ({ x: FRONTS[id].door, y: ROWS.fronts + 6 });

/** Three plots with nothing on them but grass and a price. life/property.ts can build whatever it likes here one day. */
export const PLOTS = (['plot1', 'plot2', 'plot3'] as const).map((id, i) => ({
  id, name: `Plot ${[4, 8, 10][i]}`, rect: placeRect([FRONTS[id].x, 96, FRONTS[id].w, ROWS.fronts - 96]), door: place(doorAt(id)), curb: place({ x: FRONTS[id].door, y: ROWS.lanes[0] }),
}));

/** Along the south side, from the staff entrance to the stable. */
export const GREEN = {
  dogs: [356, 306, 176, 96],
  lawn: [552, 300, 230, 104],
  plaza: { x: 900, y: 344, r: 62 },
  pool: [1020, 318, 200, 62],
  walk: [1240, 300, 150, 104],
  golf: [1410, 300, 214, 104],
  paddock: [1644, 306, 138, 92],
} as const satisfies Record<string, Rect | { x: number; y: number; r: number }>;

export const FOUNTAIN = { x: GREEN.plaza.x, y: GREEN.plaza.y + 10 } as const;

/** Clipped hedges with their openings, from the service lane to the far wall. */
const HEDGE = { y: ROWS.green, h: 7 } as const;
const OPENINGS = [[316, 346], [430, 458], [640, 690], [808, 992], [1104, 1136], [1300, 1330], [1500, 1530], [1700, 1726]] as const;
const INSIDE = WALL.x + WALL.w;

export const HEDGES: readonly Rect[] = [
  [INSIDE, HEDGE.y, OPENINGS[0][0] - INSIDE, HEDGE.h],
  ...OPENINGS.map(([, right], i): Rect => [right, HEDGE.y, (OPENINGS[i + 1]?.[0] ?? SHEET.w - 14) - right, HEDGE.h]),
  [INSIDE, SERVICE.top - 12, SERVICE.turn - 14 - INSIDE, HEDGE.h],
  [SERVICE.turn + 16, HEDGE.y, 6, 114],
  [SERVICE.turn + 16, 408, SHEET.w - SERVICE.turn - 30, HEDGE.h],
];

/** What nobody walks through, apart from the gates, which open and close. */
export const SOLIDS: readonly Rect[] = [
  [0, 0, SHEET.w, ROWS.fronts - 4], [SHEET.w - 14, 0, 14, SHEET.h], [0, SHEET.h - 5, SHEET.w, 5],
  [WALL.x, ROWS.fronts - 4, WALL.w, GATE.top - ROWS.fronts + 4],
  [WALL.x, GATE.bottom, WALL.w, SERVICE.top - GATE.bottom],
  [WALL.x, SERVICE.bottom, WALL.w, SHEET.h - SERVICE.bottom],
  [0, SERVICE.bottom + 6, SERVICE.turn + 16, SHEET.h - SERVICE.bottom - 6],
  [FOUNTAIN.x - 27, FOUNTAIN.y - 16, 54, 20],
  [GREEN.pool[0] + 6, GREEN.pool[1] + 4, GREEN.pool[2] - 12, GREEN.pool[3] - 10],
  ...HEDGES,
];
export const CLOSED = {
  gate: [WALL.x, GATE.top, WALL.w, GATE.bottom - GATE.top], service: [WALL.x, SERVICE.top, WALL.w, SERVICE.bottom - SERVICE.top],
} as const satisfies Record<string, Rect>;
