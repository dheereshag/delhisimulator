import type { Rect } from '../../map.ts';
import { STAGES } from '../../places.ts';

const [LEFT, TOP, W, H] = STAGES.airport.rect;
export const HALL = { w: W, h: H, wall: 112, foot: 288 } as const;

/** From the picture into the world. */
export const place = <T extends { x: number; y: number }>(at: T): T => ({ ...at, x: LEFT + at.x, y: TOP + at.y });
export const placeRect = ([x, y, w, h]: Rect): Rect => [LEFT + x, TOP + y, w, h];
export const inHall = (x: number, y: number): { x: number; y: number } => ({ x: x - LEFT, y: y - TOP });

/** The rooms of the departures hall, from the road to the plane. */
export const ROOMS = {
  kerb: { from: 0, to: 216 },
  desk: { from: 216, to: 640 },
  border: { from: 640, to: 862 },
  trays: { from: 862, to: 1016 },
  gate: { from: 1016, to: 1700 },
} as const;
export type RoomId = keyof typeof ROOMS;

/** Openings in the walls between them, all at the same height so that people can walk straight on. */
export const DOOR = { top: 182, bottom: 232 } as const;
export const doorY = (DOOR.top + DOOR.bottom) / 2 + 8;

export const DESKS = [292, 366, 440, 514, 588] as const;
/** The one of the five that is open. */
export const OPEN_DESK = 440;
export const DESK_Y = 146;

export const LANES = [168, 208, 248] as const;
export const BOOTH_X = 806;

export const ARCH = { x: 962, y: 226 } as const;
export const BELT = { x: 884, y: 152, w: 106 } as const;

export const STALLS = { dosa: 1066, books: 1144, duty: 1236, lounge: 1346 } as const;
export const GATE = { desk: 1560, door: 1650, y: 146 } as const;
export const SEATS = [
  { x: 1070, y: 226 }, { x: 1150, y: 226 }, { x: 1070, y: 270 }, { x: 1150, y: 270 },
  { x: 1438, y: 268 }, { x: 1518, y: 268 },
] as const;

/** The hall where one gets out again, wherever that is. */
/** Pixels of pavement behind the last door, before the road begins. */
export const FORECOURT = { pavement: 74 } as const;
export const ARRIVALS = {
  passport: { from: 0, to: 300, booth: 214 },
  belt: { from: 300, to: 760, x: 392, y: 178, w: 276, h: 62 },
  customs: { from: 760, to: 930 },
  outside: { from: 930, to: 1290 },
} as const;
