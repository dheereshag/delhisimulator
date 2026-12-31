import type { Rect } from '../../map.ts';
import type { Point } from '../world.ts';

/** Everything that takes up a place of its own in a room. Paint, curtains and the like change what is there already. */
export type FixtureId =
  | 'almanac' | 'cricketer' | 'poster' | 'mirror' | 'photos' | 'fairylights' | 'shirt' | 'plant' | 'broom' | 'rug' | 'beanbag' | 'bookshelf'
  | 'tv' | 'fridge' | 'cooler' | 'inverter' | 'geyser' | 'guitar' | 'dishes';

/** Where he stands to use something, and how near that has to be. */
export interface Standing extends Point { radius: number }

/** Where a thing hangs or stands, by the middle of its lower edge. */
export interface Place extends Point {
  /** Anything on a wall or flat on the floor is walked in front of. Leave it out for what stands on its feet. */
  depth?: number;
  /** What he bumps into. */
  wall?: Rect;
  spot?: Standing;
}

/** One home. Another one needs only another of these, and everything he owns finds its place in it. */
export interface Layout {
  places: Record<FixtureId, Place>;
  /** The painted wall and the floor. */
  wall: { x: number; y: number; w: number; h?: number };
  /** Glass in that wall which no painter goes near, measured from its left end. */
  glass?: { x: number; w: number };
  /** The floor was bare when he moved in: no books, sacks or tins to lay it around. */
  bare?: boolean;
  floor: { x: number; y: number; w: number; h: number };
  /** Where he sits down to the computer. */
  desk: Standing;
  lamp: Point;
  /** Its spout, and where he stands to fill it. */
  kettle: Point & { spot: Standing };
  /** Where dust settles, and where lizards and voices are to be found. */
  dust: readonly Point[];
  lizard: { left: number; right: number; top: number; bottom: number };
  neighbour: Point;
  /** Outside the door, one box after the other. */
  doorstep: readonly Point[];
}

/** Depths for what hangs on the wall and what lies on the floor. The map's own flat things are between them. */
const HUNG = 1.5;
const FLAT = 0.9;

export const ROOM_101: Layout = {
  wall: { x: 32, y: 64, w: 144 },
  floor: { x: 32, y: 96, w: 144, h: 64 },
  places: {
    cricketer: { x: 42, y: 86, depth: HUNG },
    poster: { x: 53, y: 86, depth: HUNG },
    mirror: { x: 71, y: 80, depth: HUNG, spot: { x: 71, y: 114, radius: 8 } },
    almanac: { x: 82, y: 85, depth: HUNG, spot: { x: 83, y: 102, radius: 10 } },
    fairylights: { x: 78, y: 75, depth: HUNG + 0.2 },
    shirt: { x: 98, y: 88, depth: HUNG + 0.1 },
    plant: { x: 104, y: 97, depth: HUNG + 0.3, spot: { x: 118, y: 112, radius: 9 } },
    photos: { x: 136, y: 73, depth: HUNG, spot: { x: 149, y: 119, radius: 6 } },
    tv: { x: 161, y: 80, depth: HUNG, spot: { x: 150, y: 128, radius: 10 } },
    bookshelf: { x: 104, y: 107, wall: [92, 98, 24, 8], spot: { x: 98, y: 113, radius: 9 } },
    rug: { x: 110, y: 141, depth: FLAT },
    broom: { x: 171, y: 125 },
    beanbag: { x: 149, y: 138, wall: [141, 131, 16, 5], spot: { x: 149, y: 138, radius: 13 } },
    fridge: { x: 123, y: 158, wall: [117, 148, 13, 9], spot: { x: 123, y: 147, radius: 11 } },
    guitar: { x: 140, y: 158, wall: [136, 151, 8, 6], spot: { x: 139, y: 151, radius: 8 } },
    cooler: { x: 161, y: 158, wall: [152, 149, 18, 8] },
    dishes: { x: 124, y: 117, depth: 117, spot: { x: 123, y: 121, radius: 7 } },
    inverter: { x: 139, y: 218, wall: [131, 208, 16, 9] },
    geyser: { x: 220, y: 111, depth: HUNG },
  },
  desk: { x: 72, y: 145, radius: 16 },
  lamp: { x: 60, y: 134 },
  kettle: { x: 148, y: 90, spot: { x: 132, y: 120, radius: 6 } },
  dust: [{ x: 88, y: 124 }, { x: 132, y: 134 }, { x: 68, y: 122 }, { x: 94, y: 144 }],
  lizard: { left: 50, right: 86, top: 67, bottom: 72 },
  neighbour: { x: 176, y: 92 },
  doorstep: [{ x: 122, y: 222 }, { x: 133, y: 232 }, { x: 119, y: 238 }, { x: 134, y: 246 }],
};
