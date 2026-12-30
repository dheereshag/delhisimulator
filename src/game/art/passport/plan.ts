import type { Rect } from '../../map.ts';
import { PLACES, STAGES } from '../../places.ts';

interface Spot { x: number; y: number }

// --- Outside, on the map of the city ---

export const PLOT: Rect = [40, 1112, 276, 228];
const [doorX, doorY] = [PLACES.permit.door.x, PLACES.permit.door.y];

/** Middle of the feet of everything on the plot. */
export const YARD = {
  house: { x: doorX, y: doorY - 14 }, kiosk: { x: 64, y: doorY - 6 }, worldwide: { x: 262, y: doorY - 16 },
  cell: { x: 72, y: 1328 }, tree: { x: 232, y: 1330 }, bench: { x: 176, y: 1334 },
} as const;

/** Where one stands to talk to somebody there. */
export const AT = {
  gate: { x: doorX, y: doorY }, records: { x: doorX - 52, y: doorY }, copies: { x: 64, y: doorY + 6 }, worldwide: { x: 262, y: doorY - 4 },
  cell: { x: 72, y: 1338 }, tout: { x: 208, y: 1326 },
} as const;

export const BACK: Spot = { x: doorX, y: doorY + 12 };

// --- Inside, on a stage of its own ---

const [LEFT, TOP, W, H] = STAGES.passport.rect;
export const ROOM = { w: W, h: H, wall: 108 } as const;
export const place = ({ x, y }: Spot): Spot => ({ x: LEFT + x, y: TOP + y });
export const placeRect = ([x, y, w, h]: Rect): Rect => [LEFT + x, TOP + y, w, h];

export const EXIT: Spot = { x: 44, y: 126 };

/** Middle of each window. Mrs. Sahay has a room, because somebody once thought that she would like one. */
export const WINDOWS = { A: { x: 190, y: 124 }, B: { x: 330, y: 124 }, C: { x: 592, y: 150 } } as const;
export const DESK_C: Rect = [556, 140, 72, 16];
export const PARTITION: Rect = [474, 0, 8, 196];

/** Rows of three plastic chairs, by the middle of their feet. */
export const CHAIRS: readonly Spot[] = [{ x: 170, y: 196 }, { x: 236, y: 196 }, { x: 302, y: 196 }, { x: 368, y: 196 }, { x: 170, y: 238 }, { x: 236, y: 238 }, { x: 302, y: 238 }, { x: 368, y: 238 }];
/** Seats a chair apart. */
export const SEAT = 17;

export const FITTINGS = {
  cooler: { x: 106, y: 130 }, plant: { x: 432, y: 128 }, cabinet: { x: 520, y: 124 }, files: { x: 260, y: 130 }, files2: { x: 408, y: 130 }, bench: { x: 430, y: 236 },
} as const;

/** People who are always there, and where they stand. */
export const STAND = {
  rana: { x: 78, y: 168 }, corridor: { x: 452, y: 186 }, plate: { x: 540, y: 124 }, sneha: 0, kamla: 5, grover: { x: 430, y: 230 },
} as const;

// --- The carpeted one ---

export const DESKS: readonly Spot[] = [{ x: 150, y: 150 }, { x: 262, y: 150 }, { x: 374, y: 150 }, { x: 486, y: 150 }, { x: 598, y: 150 }];
