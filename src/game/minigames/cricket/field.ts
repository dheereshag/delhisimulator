/** Metres. x runs right, y up, and z from the striker towards the bowler. */
export interface Vec { x: number; y: number; z: number }
export interface Flat { x: number; z: number }

export const PITCH = {
  /** Both sets of stumps, and the lines the batters must reach. */
  stumps: [0, 15], crease: [1.1, 13.9], halfWidth: 1.25,
  /** Half the width and the height of three stumps, near enough to a ball to count. */
  stumpReach: 0.17, stumpHeight: 0.74,
} as const;

/** The boundary: a wall on every side, and one behind the batter that keeps wicket. */
export const GROUND = { side: 19, front: 30, back: -3, wall: 1.9 } as const;

/** The window of 402, on the first floor at long on. Replaced eleven times. */
export const WINDOW = { x1: -13.4, x2: -10.2, y1: 3.4, y2: 5.5 } as const;
/** Houses that stand flush with the front wall. */
export const HOUSES = { left: { x1: -17.6, x2: -6.6, top: 10.4 }, right: { x1: 8.6, x2: 18.6, top: 8.4 } } as const;
export const CAR = { x1: 9.4, x2: 13.4, z1: 25.2, z2: 27, top: 1.5 } as const;
export const TREE = { x: 14.4, z: 18.5, trunk: 0.3, crown: 4.3, spread: 2.3 } as const;
/** Bedsheets on a line. */
export const WASHING = { x1: -16.6, x2: -9.8, z: 21.5, y1: 0.7, y2: 2.05 } as const;
export const DRAIN = { x1: 17.5, x2: 18.5, z1: 3, z2: 25 } as const;

/** Behind the batter and above his head, on top of the wall. The picture is moved over its plane and never turned. */
export const CAMERA = { y: 4.3, z: -8.6, zoom: 320 } as const;

export interface Seen { x: number; y: number; /** Pixels to a metre. */ scale: number }

/** Where a point is drawn. The horizon is y 0, and x 0 is straight ahead. */
export function project({ x, y, z }: Vec): Seen {
  const scale = CAMERA.zoom / Math.max(0.6, z - CAMERA.z);
  return { x: x * scale, y: (CAMERA.y - y) * scale, scale };
}

/** Height on the screen of the batter's feet: what the picture is lined up by. */
export const FEET_LINE = project({ x: 0, y: 0, z: PITCH.crease[0] }).y;

export const distance = (a: Flat, b: Flat): number => Math.hypot(a.x - b.x, a.z - b.z);
export const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value));
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

const FRONT = GROUND.front - CAMERA.z;
/** The houses along the lanes on both sides: how far out they stand and how tall they are. */
const ROW = { at: GROUND.side + 4, top: 9 } as const;

/** Has a ball that left the ground gone behind something? */
export function hidden({ x, y, z }: Vec): boolean {
  if (Math.abs(x) > ROW.at && y < ROW.top) return true;
  if (z <= GROUND.front) return Math.abs(x) > GROUND.side && y < GROUND.wall;
  // Where the line of sight passes the front wall.
  const share = FRONT / (z - CAMERA.z);
  const [across, high] = [x * share, CAMERA.y + (y - CAMERA.y) * share];
  const house = Object.values(HOUSES).find(({ x1, x2 }) => across > x1 && across < x2);
  return high < (house?.top ?? GROUND.wall);
}
