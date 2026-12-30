import type { Rect } from '../../map.ts';
import { PLACES, STAGES, stageAt } from '../../places.ts';

/** Lane No. 9 as three runs and two cuts, like stairs. Everything in this folder is measured from the lane's own corner. */
export const LANE = { w: STAGES.gali.rect[2], h: STAGES.gali.rect[3] } as const;

export const YARD: Rect = [20, 144, 70, 36];
export const INNER: Rect = [90, 148, 366, 30];
export const FIRST_CUT: Rect = [430, 178, 26, 166];
export const MIDDLE: Rect = [430, 344, 312, 36];
/** The one place where four people can stand and disagree. */
export const COURT: Rect = [540, 380, 84, 24];
export const SECOND_CUT: Rect = [712, 380, 30, 140];
export const FRONT: Rect = [712, 520, 252, 52];
export const MOUTH: Rect = [906, 572, 42, 48];

export const FLOORS: readonly Rect[] = [YARD, INNER, FIRST_CUT, MIDDLE, COURT, SECOND_CUT, FRONT, MOUTH];

/** Ground lines: whatever stands against the houses has its feet here. */
export const INNER_WALL = INNER[1];
export const MIDDLE_WALL = MIDDLE[1];
export const FRONT_WALL = FRONT[1];

/** Middle of each doorway, on its ground line. */
export const DOORS = {
  aman: { x: 118, y: INNER_WALL }, tailor: { x: 192, y: INNER_WALL }, parlour: { x: 262, y: INNER_WALL }, ashok: { x: 322, y: INNER_WALL }, alok: { x: 376, y: INNER_WALL },
  phones: { x: 474, y: MIDDLE_WALL }, kanta: { x: 516, y: MIDDLE_WALL }, pinky: { x: 664, y: MIDDLE_WALL },
  scrap: { x: 770, y: FRONT_WALL }, mill: { x: 836, y: FRONT_WALL }, hostel: { x: 892, y: FRONT_WALL },
} as const;
export type DoorId = keyof typeof DOORS;

/** Iron posts across the front lane. A rickshaw fits between them and a car never has. */
export const POSTS: ReadonlyArray<{ x: number; y: number }> = [{ x: 884, y: 535 }, { x: 884, y: 560 }];

/** Where he steps out of the house, and where he comes in from the road. */
export const GATE = { x: DOORS.aman.x, y: INNER_WALL + 15 };
export const ROAD_END = { x: MOUTH[0] + MOUTH[2] / 2, y: MOUTH[1] + 24 };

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
const FOLD = { x: 11, y: 316, across: 0.135, up: 0.42 } as const;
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

/** Down the middle of everything, from the buffalo to the main road. */
export const SPINE: readonly Spot[] = [{ x: 60, y: 164 }, { x: 443, y: 164 }, { x: 443, y: 362 }, { x: 727, y: 362 }, { x: 727, y: 545 }, { x: 927, y: 545 }, { x: 927, y: 612 }];

/** The nearest point of the middle of the lane, and how far along the lane that is, in whole legs and a share of one. */
function onSpine({ x, y }: Spot): Spot & { along: number } {
  const found = SPINE.slice(1).map((b, i) => {
    const a = SPINE[i];
    const t = Math.max(0, Math.min(1, ((x - a.x) * (b.x - a.x) + (y - a.y) * (b.y - a.y)) / ((b.x - a.x) ** 2 + (b.y - a.y) ** 2)));
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, along: i + t };
  });
  const away = (p: Spot): number => Math.hypot(p.x - x, p.y - y);
  return found.reduce((best, p) => away(p) < away(best) ? p : best);
}

/** Which way the road is, for somebody pushing a scooter towards it. */
export function wayOut(at: Spot): '→' | '↓' {
  const leg = Math.min(SPINE.length - 2, Math.floor(onSpine(at).along));
  return SPINE[leg + 1].x > SPINE[leg].x ? '→' : '↓';
}

/** The way anybody walks from one place in the lane to another: to the middle, round the corners, and out to the side again. */
export function route(from: Spot, to: Spot): Spot[] {
  const [a, b] = [onSpine(from), onSpine(to)];
  const step = b.along >= a.along ? 1 : -1;
  const corners = SPINE.filter((_, i) => step > 0 ? i > a.along && i < b.along : i < a.along && i > b.along);
  return [a, ...(step > 0 ? corners : corners.reverse()), b, to].map(({ x, y }) => ({ x, y }));
}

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
