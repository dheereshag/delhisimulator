import type { Point, World } from '../world.ts';

/** A place, and perhaps how high up it is. */
type Perch = Point & { lift?: number };
/** Pixels at the end of a way that are jumped, when that end is higher up. */
const JUMP = 17;

/** Nothing solid between two places, for somebody ten inches tall. What it jumps onto or off does not count. */
export function clearPath({ scene }: World, from: Perch, to: Perch): boolean {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.max(1, Math.ceil(far / 6));
  for (let i = 1; i <= steps; i++) {
    if ((from.lift && far * i / steps < JUMP) || (to.lift && far * (1 - i / steps) < JUMP)) continue;
    const [x, y] = [from.x + (to.x - from.x) * i / steps, from.y + (to.y - from.y) * i / steps];
    if (scene.physics.overlapRect(x - 4, y - 4, 8, 5, false, true).length) return false;
  }
  return true;
}

export const apart = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
