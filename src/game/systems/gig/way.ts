import { local, place, ROAD_END, route as alley } from '../../art/gali/plan.ts';
import { WORLD_HEIGHT } from '../../config.ts';
import type { Start } from '../../life/gig/orders.ts';
import { lengthOf, route } from '../../life/gig/roads.ts';
import { stageAt } from '../../places.ts';
import { OPENING } from '../gali/doors.ts';
import type { Point } from '../world.ts';

/** The two sides of the place where his lane meets the main road. */
const OUTSIDE: Point = { x: OPENING.x, y: OPENING.y + 9 };
const INSIDE = place(ROAD_END);
/** He can see it from here, so the road no longer matters. */
const CLOSE = 150;

/** The lane he lives in is drawn far below the city. */
export const inLane = ({ x, y }: Point): boolean => stageAt(x, y) === 'gali';

/** Where the phone finds customers: in the city and in his lane, but on no roof and in no other place. */
export const covered = (at: Point): boolean => at.y < WORLD_HEIGHT || inLane(at);

/** As far as one can go from here towards something: all the way, or to the mouth of the lane. */
export function wayTo(from: Point, to: Point): Point[] {
  if (!inLane(from)) return route(from, inLane(to) ? OUTSIDE : to);
  return [from, ...alley(local(from), local(inLane(to) ? to : INSIDE)).map(place)];
}

/** Pixels to go, on both sides of the mouth if need be. */
export function distanceTo(from: Point, to: Point): number {
  const straight = Math.hypot(to.x - from.x, to.y - from.y);
  if (straight < CLOSE) return straight;
  const first = lengthOf(wayTo(from, to));
  return inLane(from) === inLane(to) ? first : first + lengthOf(wayTo(inLane(from) ? OUTSIDE : INSIDE, to));
}

/** Where he joins the roads that orders are measured on. */
export function startFrom(at: Point): Start {
  return inLane(at) ? { ...OUTSIDE, lead: lengthOf(wayTo(at, OUTSIDE)) } : { x: at.x, y: at.y };
}
