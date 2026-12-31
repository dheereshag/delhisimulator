import type { Rect } from '../../map.ts';
import { PLACES, STAGES, stageAt } from '../../places.ts';

/** Lane No. 9: one straight run past every door, and one turning to the main road. Everything in this folder is measured from the lane's own corner. */
export const LANE = { w: STAGES.gali.rect[2], h: STAGES.gali.rect[3] } as const;

export const YARD: Rect = [20, 144, 70, 64];
export const RUN: Rect = [90, 148, 874, 60];
/** The part of it where four people can stand and disagree. */
export const COURT: Rect = [540, 184, 84, 24];
/** Down to the main road's own footpath. */
export const MOUTH: Rect = [712, 208, 68, 84];

export const FLOORS: readonly Rect[] = [YARD, RUN, MOUTH];

/** Ground line: whatever stands against the houses has its feet here. */
export const WALL = RUN[1];
/** The same line by the names it has near his gate and by the tap. */
export const [INNER_WALL, MIDDLE_WALL] = [WALL, WALL];
/** Where the main road begins, which is only a picture from in here. */
export const PAVEMENT = 274;

/** Middle of each doorway, on its ground line. */
export const DOORS = {
  aman: { x: 118, y: WALL }, tailor: { x: 192, y: WALL }, parlour: { x: 262, y: WALL }, ashok: { x: 322, y: WALL }, alok: { x: 376, y: WALL },
  phones: { x: 474, y: WALL }, kanta: { x: 516, y: WALL }, pinky: { x: 664, y: WALL },
  scrap: { x: 770, y: WALL }, mill: { x: 836, y: WALL }, hostel: { x: 892, y: WALL },
} as const;
export type DoorId = keyof typeof DOORS;

/** Iron posts across the turning. A rickshaw fits between them and a car never has. */
export const POSTS: ReadonlyArray<{ x: number; y: number }> = [{ x: 725, y: 232 }, { x: 767, y: 232 }];

/** Where he steps out of the house, and where he comes in from the road. */
export const GATE = { x: DOORS.aman.x, y: WALL + 15 };
export const ROAD_END = { x: MOUTH[0] + MOUTH[2] / 2, y: PAVEMENT - 14 };

const [LEFT, TOP] = STAGES.gali.rect;

/** From the lane's own corner to the map everything stands on. */
export const place = ({ x, y }: { x: number; y: number }): { x: number; y: number } => ({ x: LEFT + x, y: TOP + y });
export const placeRect = ([x, y, w, h]: Rect): Rect => [LEFT + x, TOP + y, w, h];
export const local = ({ x, y }: { x: number; y: number }): { x: number; y: number } => ({ x: x - LEFT, y: y - TOP });

/** Everything inside `bounds` that is not floor, as few rectangles as rows of the plan need. */
export function wallsAround(floors: readonly Rect[], [left, top, w, h]: Rect): Rect[] {
  const edges = [...new Set([top, top + h, ...floors.flatMap(([, y, , tall]) => [y, y + tall])])].filter(y => y >= top && y <= top + h).sort((a, b) => a - b);
  return edges.slice(1).flatMap((bottom, i) => {
    const from = edges[i];
    const open = floors.filter(([, y, , tall]) => y <= from && y + tall >= bottom).map(([x, , wide]) => [x, x + wide] as const).sort((a, b) => a[0] - b[0]);
    const walls: Rect[] = [];
    let x = left;
    for (const [start, end] of [...open, [left + w, left + w] as const]) {
      if (start > x) walls.push([x, from, start - x, bottom - from]);
      x = Math.max(x, end);
    }
    return walls;
  });
}

/** The lane is drawn far below the city. On a map of the city it folds up between his room and the road. */
const FOLD = { x: 11, y: 316, across: 0.1676, up: 0.6 } as const;
/** Orchid Enclave is drawn far below as well, and takes up its own plot at the end of the ring. */
function shrunk({ x, y }: { x: number; y: number }): { x: number; y: number } {
  const [left, top, w, h] = PLACES.enclave.rect;
  const [fromX, fromY, width, height] = STAGES.enclave.rect;
  return { x: left + (x - fromX) / width * w, y: top + (y - fromY) / height * h };
}

/** The day trips are off the map. On it he is wherever the train left from. */
const BY_METRO: readonly (string | null)[] = ['chandni', 'indiagate', 'cp', 'hauzkhas', 'dillihaat'];

export function onCityMap(at: { x: number; y: number }): { x: number; y: number } {
  const stage = stageAt(at.x, at.y);
  if (BY_METRO.includes(stage)) return PLACES.station.door;
  if (stage === 'passport') return PLACES.permit.door;
  if (stage === 'enclave') return shrunk(at);
  if (stage !== 'gali') return at;
  const { x, y } = local(at);
  return { x: FOLD.x + x * FOLD.across, y: FOLD.y - (ROAD_END.y - y) * FOLD.up };
}

type Spot = Readonly<{ x: number; y: number }>;

/** The middle of the lane, where people walk. */
const MIDDLE = 180;
/** Down the middle of everything, from the buffalo to the main road. */
export const SPINE: readonly Spot[] = [{ x: 60, y: MIDDLE }, { x: ROAD_END.x, y: MIDDLE }, { x: ROAD_END.x, y: MOUTH[1] + MOUTH[3] - 8 }];

/** Below the houses on the south side, there is only the turning. */
const turned = ({ y }: Spot): boolean => y > MOUTH[1];
const clamp = (value: number, from: number, to: number): number => Math.max(from, Math.min(to, value));
/** The nearest point of the middle of the lane, or of the turning. */
const onSpine = (at: Spot): Spot => turned(at) ? { x: ROAD_END.x, y: at.y } : { x: clamp(at.x, SPINE[0].x, RUN[0] + RUN[2] - 14), y: MIDDLE };

/** Which way the road is, for somebody pushing a scooter towards it. */
export function wayOut(at: Spot): '→' | '←' | '↓' {
  const across = ROAD_END.x - at.x;
  if (turned(at) || Math.abs(across) < 20) return '↓';
  return across > 0 ? '→' : '←';
}

/** The way anybody walks from one place in the lane to another: to the middle, round the turning, and out to the side again. */
export function route(from: Spot, to: Spot): Spot[] {
  const corner = turned(from) === turned(to) ? [] : [{ x: ROAD_END.x, y: MIDDLE }];
  return [onSpine(from), ...corner, onSpine(to), { x: to.x, y: to.y }];
}

/** Pixels to walk from his gate to the main road. */
export const LENGTH = ROAD_END.x - GATE.x + ROAD_END.y - GATE.y;

/** How far he will shift over for a corner, and how much room has to open up behind it. */
const [ASIDE, AHEAD] = [14, 4];
/** Bodies that only touch are not in each other's way, and one that is leaning in a little can still step aside. */
const [TOUCH, LEANING] = [0.05, 1];

const fits = ([x, y, w, h]: Rect, solids: readonly Rect[], give: number = TOUCH): boolean =>
  !solids.some(([l, t, wide, tall]) => x + give < l + wide && x + w - give > l && y + give < t + tall && y + h - give > t);

/** The shorter way round whatever he is pressing against, when there is one: a step to the side. */
export function sidestep([x, y, w, h]: Rect, want: Spot, solids: readonly Rect[]): Spot {
  const still = { x: 0, y: 0 };
  if (!want.x === !want.y) return still;
  const moved = (aside: number, ahead: number): Rect => [x + (want.x ? want.x * ahead : aside), y + (want.y ? want.y * ahead : aside), w, h];
  if (fits(moved(0, AHEAD), solids)) return still;
  const open = [1, -1].filter(side => fits(moved(side, 0), solids, LEANING));
  for (let by = 1; by <= ASIDE; by++) {
    const side = open.find(each => fits(moved(each * by, AHEAD), solids));
    if (side) return want.x ? { x: 0, y: side } : { x: side, y: 0 };
  }
  return still;
}

export const inLane = ({ x, y }: Spot): boolean => FLOORS.some(([left, top, w, h]) => x >= left && x <= left + w && y >= top && y <= top + h);
