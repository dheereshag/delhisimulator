/** How far off a doorway may be missed and still be walked through. */
const SLACK = 6;
const AHEAD = 2;
/** A gap that ends sooner than this is a niche, and nobody means to walk into a niche. */
const DEEP = 8;

/**
 * Which way to slip round a corner that is caught by a few pixels: -1, 1, or 0 when nothing is in the way or
 * there is no gap close by. Only for somebody walking straight up, down, left or right. `free` says whether he
 * would fit that far from where he stands.
 */
export function aroundCorner(way: { x: number; y: number }, free: (dx: number, dy: number) => boolean): -1 | 0 | 1 {
  if (!way.x === !way.y) return 0;
  const ahead = (far: number, side: number): boolean => way.x ? free(Math.sign(way.x) * far, side) : free(side, Math.sign(way.y) * far);
  if (ahead(AHEAD, 0)) return 0;
  const fits = (side: number): boolean => [0, AHEAD, DEEP].every(far => ahead(far, side));
  for (let step = 1; step <= SLACK; step++) {
    if (fits(step)) return 1;
    if (fits(-step)) return -1;
  }
  return 0;
}
