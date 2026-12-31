import type { Rect } from '../../map.ts';
import { STAGES } from '../../places.ts';
import { FLOORS, place, ROAD_END } from './plan.ts';

type Spot = Readonly<{ x: number; y: number }>;

/** The lane used to be three runs and two cuts, like stairs, on a taller plot. Saves from then remember places in it. */
const [LEFT, TOP, WIDE] = STAGES.gali.rect;
const PLOT = 620;
/** Where the first, the second and the third run ended, and how far each of them has moved up. */
const RUNS = [{ until: 182, up: 0 }, { until: 404, up: 196 }, { until: 572, up: 372 }] as const;
const EDGE = 9;

export const inOldLane = ({ x, y }: Spot): boolean => x >= LEFT && x <= LEFT + WIDE && y >= TOP && y <= TOP + PLOT;

function inside({ x, y }: Spot, [left, top, w, h]: Rect): Spot {
  return { x: Math.max(left + EDGE, Math.min(left + w - EDGE, x)), y: Math.max(top + EDGE, Math.min(top + h - EDGE / 2, y)) };
}

/** The same place in the lane as it is now, or the nearest one to it where anybody can stand. */
export function rehoused(at: Spot): Spot {
  if (!inOldLane(at)) return at;
  const [x, y] = [at.x - LEFT, at.y - TOP];
  const run = RUNS.find(({ until }) => y <= until);
  if (!run) return place({ x: ROAD_END.x, y: ROAD_END.y - 8 });
  const now = { x, y: y - run.up };
  const near = FLOORS.map(floor => inside(now, floor)).sort((a, b) => Math.hypot(a.x - now.x, a.y - now.y) - Math.hypot(b.x - now.x, b.y - now.y));
  return place(near[0]);
}
