import { clamp, type Point } from './flight.ts';

/** A line from a hand to a kite, as a curve through one bend. */
export interface Curve { from: Point; bend: Point; to: Point }

/** It sags under its own weight, more when it is loose, and the wind bellies it out. */
export function hang(from: Point, to: Point, slack: number, side = 0): Curve {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const sag = 6 + length * (0.05 + 0.34 * slack);
  return { from, to, bend: { x: (from.x + to.x) / 2 + side * (0.15 + 0.5 * slack), y: Math.min(from.y + 30, (from.y + to.y) / 2 + sag) } };
}

export function along({ from, bend, to }: Curve, share: number): Point {
  const rest = 1 - share;
  return {
    x: rest * rest * from.x + 2 * rest * share * bend.x + share * share * to.x,
    y: rest * rest * from.y + 2 * rest * share * bend.y + share * share * to.y,
  };
}

const PIECES = 12;
const points = (curve: Curve): Point[] => Array.from({ length: PIECES + 1 }, (_, i) => along(curve, i / PIECES));

function meet(a: Point, b: Point, c: Point, d: Point): Point | null {
  const [rx, ry, sx, sy] = [b.x - a.x, b.y - a.y, d.x - c.x, d.y - c.y];
  const cross = rx * sy - ry * sx;
  if (Math.abs(cross) < 1e-6) return null;
  const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / cross;
  const u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / cross;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { x: a.x + rx * t, y: a.y + ry * t } : null;
}

/** Where two lines touch, looking down from the kites. */
export function crossing(mine: Curve, other: Curve): Point | null {
  const [a, b] = [points(mine), points(other)];
  for (let i = PIECES; i > 0; i--) {
    for (let j = PIECES; j > 0; j--) {
      const at = meet(a[i], a[i - 1], b[j], b[j - 1]);
      if (at) return at;
    }
  }
  return null;
}

/** How near the line comes to a point. */
export function distanceTo(curve: Curve, { x, y }: Point): number {
  const line = points(curve);
  let least = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const share = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1));
    least = Math.min(least, Math.hypot(a.x + dx * share - x, a.y + dy * share - y));
  }
  return least;
}
