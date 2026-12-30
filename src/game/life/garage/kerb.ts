import { ROAD, roadsUnder } from '../../surface.ts';

interface Point { x: number; y: number }
interface Way { door: Point; curb: Point }

/** From the middle of a well parked car in to the edge of the road. Less than nothing: two wheels on the pavement, so that a bus can pass. */
export const FROM_EDGE = -2;

/** Beside the road on the same side as the door, and the way something stands there. `slot` counts places along it. */
export function kerbBeside({ door, curb }: Way, slot = 0): Point & { heading: number } {
  const road = roadsUnder(curb.x, curb.y)[0];
  if (!road) return { x: curb.x + slot * 56, y: curb.y, heading: 0 };
  const [cos, sin] = [Math.cos(road.along), Math.sin(road.along)];
  const side = Math.sign((door.y - curb.y) * cos - (door.x - curb.x) * sin) || 1;
  const across = side * (ROAD.half - FROM_EDGE) - road.across;
  return { x: Math.round(curb.x - sin * across + cos * slot * 56), y: Math.round(curb.y + cos * across + sin * slot * 56), heading: road.along };
}
