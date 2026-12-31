import type { Point } from './systems/world.ts';

/** A clean way through a row of cones so far. */
export interface Weave { next: number; step: 1 | -1; side: number; passed: number; seconds: number }

/** Further out than this he is going past the row, not through it. */
const REACH = 42;

/** Which side of a cone he went past between two points, or 0 if he did not. The row's own direction decides what is past. */
function passes(row: readonly Point[], i: number, from: Point, to: Point): number {
  const [a, b] = [row[Math.max(0, i - 1)], row[Math.min(row.length - 1, i + 1)]];
  const size = Math.hypot(b.x - a.x, b.y - a.y);
  const [tx, ty] = [(b.x - a.x) / size, (b.y - a.y) / size];
  const [before, after] = [from, to].map(({ x, y }) => (x - row[i].x) * tx + (y - row[i].y) * ty);
  const across = (to.y - row[i].y) * tx - (to.x - row[i].x) * ty;
  return Math.sign(before) === Math.sign(after) || Math.abs(across) > REACH || Math.abs(before - after) > REACH * 2 ? 0 : Math.sign(across);
}

/** Follows him along a row. Every cone has to be passed on the other side than the one before, from either end. */
export function weave(run: Weave | null, row: readonly Point[], from: Point, to: Point, dt: number): Weave | null {
  const i = row.findIndex((_, n) => passes(row, n, from, to) !== 0);
  if (i < 0) return run && run.seconds < 20 ? { ...run, seconds: run.seconds + dt } : null;
  const side = passes(row, i, from, to);
  if (run && i === run.next && side === -run.side) return { ...run, next: i + run.step, side, passed: run.passed + 1, seconds: run.seconds + dt };
  if (i > 0 && i < row.length - 1) return null;
  return { next: i ? i - 1 : 1, step: i ? -1 : 1, side, passed: 1, seconds: 0 };
}
