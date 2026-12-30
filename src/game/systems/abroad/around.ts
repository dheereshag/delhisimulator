import type { Rect } from '../../map.ts';

/** Nobody walks above the first line, where the houses stand, or below the second, where the picture ends. */
const HIGHEST = 172;
const LOWEST = 290;
const MARGIN = 4;
/** Pixels to the side for every pixel forward. */
const SLANT = 1.3;

const between = (value: number, from: number, long: number, margin = 0): boolean => value > from - margin && value < from + long + margin;

export const blocked = (solid: readonly Rect[], x: number, y: number): boolean =>
  solid.some(([left, top, w, h]) => between(x, left, w, MARGIN) && between(y, top, h, MARGIN - 1));

/** The height at which somebody gets past what is in front of him, 'shut' if nobody does, or null if nothing is in the way. */
export function wayRound(solid: readonly Rect[], x: number, y: number, way: 1 | -1): number | 'shut' | null {
  for (const [left, top, w, h] of solid) {
    const far = way > 0 ? left - x : x - left - w;
    if (far < -w || !between(y, top, h, MARGIN - 1)) continue;
    const sides = [top - MARGIN, top + h + MARGIN].filter(side => side >= HIGHEST && side <= LOWEST);
    const side = sides.sort((a, b) => Math.abs(a - y) - Math.abs(b - y))[0];
    if (far > 10 + Math.abs((side ?? y) - y) * SLANT) continue;
    return side ?? (top + h < HIGHEST ? top + h + MARGIN : 'shut');
  }
  return null;
}
