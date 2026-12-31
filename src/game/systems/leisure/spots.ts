import type { Pitch } from '../../life/treats/bazaar.ts';
import { PLACES } from '../../places.ts';
import type { Point } from '../world.ts';

/** Where he stands for each of these. */
export const COACH_AT = { x: 1736, y: 1346 } as const;

const [TEMPLE_LEFT, TEMPLE_TOP] = PLACES.gurudwara.rect;
export const TEMPLE_AT = {
  rack: { x: TEMPLE_LEFT + 82, y: TEMPLE_TOP + 130 },
  /** South of the pool, with the dome in the water in front of him. */
  water: { x: 1252, y: 1962 },
  kitchen: { x: 1384, y: 1888 },
} as const;
/** Everything inside the low wall, where nobody wears shoes. */
export const TEMPLE_YARD = { left: TEMPLE_LEFT - 21, right: TEMPLE_LEFT + 262, top: TEMPLE_TOP - 10, bottom: TEMPLE_TOP + 228 } as const;
/** The mat where everybody eats, with his place in the middle. */
export const MAT = { y: 1910, xs: [1340, 1356, 1388, 1404], his: 1372 } as const;

export const GARDEN_AT = {
  club: { x: 1254, y: 1328 }, bench: { x: 1574, y: 1396 }, pond: { x: 1535, y: 1374 }, tree: { x: 1590, y: 1270 }, listener: { x: 1376, y: 1376 },
} as const;
export const SINGERS = { x: 1376, y: 1322 } as const;
/** Round the pavilion and the fountain, stone by stone. */
export const GATES: readonly Point[] = [[1326, 1316], [1326, 1256], [1500, 1252], [1500, 1300], [1458, 1376], [1326, 1380]].map(([x, y]) => ({ x, y }));

/** Where he sits down with a pencil, and what is in front of him there. */
export const EASELS = {
  pavilion: { stand: { x: 1420, y: 1312 }, look: { x: 1420, y: 1254 } },
  fountain: { stand: { x: 1420, y: 1374 }, look: { x: 1420, y: 1340 } },
  pond: { stand: { x: 1494, y: 1376 }, look: { x: 1535, y: 1338 } },
  club: { stand: { x: 1296, y: 1330 }, look: { x: 1254, y: 1296 } },
  dome: { stand: { x: 1290, y: 1964 }, look: { x: 1240, y: 1924 } },
} as const;

const [PARK_LEFT, PARK_TOP] = PLACES.park.rect;
const inPark = (x: number, y: number): Point => ({ x: PARK_LEFT + x, y: PARK_TOP + y });
/** The end of the seesaw that somebody has to get off for him. */
export const PLANK = inPark(48, 83);
export const PARK_AT = { swing: inPark(32, 61), seesaw: inPark(30, 92), story: inPark(88, 118) } as const;
/** Where they stand when somebody has kicked it over the fence again, and where it can have gone. */
export const THROWER = inPark(74, 104);
export const LOST_BALLS: readonly Point[] = [inPark(70, 128), inPark(128, 126), inPark(-12, 24)];

/** In front of the stalls that have a seller of ours behind them. */
export const PITCHES: Record<Pitch, Point> = { clothes: { x: 1190, y: 774 }, season: { x: 1247, y: 774 }, old: { x: 1347, y: 776 } };
