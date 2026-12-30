import type { Point } from '../world.ts';

const STEP = 4;
/** Further than this at once, and he has gone through a door. */
const JUMP = 70;

/** Walks in somebody's footsteps, and so can never end up inside a wall. */
export class Trail implements Point {
  x: number;
  y: number;
  /** Pixels between the two, along the way he went. */
  behind = 0;
  private steps: Point[] = [];

  constructor({ x, y }: Point) {
    this.x = x;
    this.y = y;
  }

  /** Notes where he has got to. False when nobody could have followed him there. */
  lead({ x, y }: Point): boolean {
    const last = this.steps.at(-1) ?? this;
    const far = Math.hypot(x - last.x, y - last.y);
    if (far > JUMP) return false;
    if (far < STEP) return true;
    this.steps.push({ x, y });
    this.behind += far;
    return true;
  }

  /** Takes so many pixels of it, and says which way that was. */
  advance(px: number): Point {
    const from = { x: this.x, y: this.y };
    while (px > 0 && this.steps.length) {
      const [next] = this.steps;
      const far = Math.hypot(next.x - this.x, next.y - this.y);
      const share = far > px ? px / far : 1;
      this.x += (next.x - this.x) * share;
      this.y += (next.y - this.y) * share;
      if (share === 1) this.steps.shift();
      this.behind = Math.max(0, this.behind - Math.min(px, far));
      px -= far;
    }
    return { x: this.x - from.x, y: this.y - from.y };
  }

  jump({ x, y }: Point): void {
    [this.x, this.y, this.behind, this.steps] = [x, y, 0, []];
  }
}
