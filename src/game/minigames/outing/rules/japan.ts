type Roll = () => number;
const clamp = (value: number, low = 0, high = 1): number => Math.max(low, Math.min(high, value));

// --- Two thousand people, one way across ---

export interface Stranger { x: number; y: number; way: 1 | -1; pace: number; sway: number; hit: number }
export const FIELD = { w: 400, top: 118, foot: 236, middle: 200, time: 30 } as const;
const ELBOW = 10;

/** From the left kerb to the right one while the light is green, with a photograph in the middle. */
export class Cross {
  x = 14;
  y = 180;
  left: number = FIELD.time;
  bumps = 0;
  /** Null until it has been taken; then how well it stood in the middle. */
  photo: number | null = null;
  readonly people: Stranger[];

  constructor(roll: Roll, count = 46) {
    this.people = Array.from({ length: count }, (_, i) => ({
      way: i % 5 < 3 ? -1 : 1, x: roll() * FIELD.w * 2 - (i % 5 < 3 ? 0 : FIELD.w), y: FIELD.top + roll() * (FIELD.foot - FIELD.top), pace: 20 + roll() * 22, sway: roll() * 6, hit: 0,
    }));
  }

  get over(): boolean { return this.left <= 0 || this.x >= FIELD.w - 12; }
  get arrived(): boolean { return this.x >= FIELD.w - 12; }

  step(dt: number, dx: number, dy: number): 'bump' | null {
    this.left = Math.max(0, this.left - dt);
    this.x = clamp(this.x + dx * 46 * dt, 8, FIELD.w);
    this.y = clamp(this.y + dy * 40 * dt, FIELD.top, FIELD.foot);
    let event: 'bump' | null = null;
    for (const one of this.people) {
      one.x += one.way * one.pace * dt;
      if (one.way < 0 ? one.x < -30 : one.x > FIELD.w + 30) one.x -= one.way * (FIELD.w + 60);
      one.y = clamp(one.y + Math.sin(this.left * 0.8 + one.sway) * 5 * dt, FIELD.top, FIELD.foot);
      one.hit = Math.max(0, one.hit - dt);
      if (one.hit || Math.abs(one.x - this.x) > ELBOW || Math.abs(one.y - this.y) > ELBOW * 0.55) continue;
      one.hit = 1.6;
      this.x = Math.max(8, this.x - 9);
      this.bumps++;
      event = 'bump';
    }
    return event;
  }

  shoot(): number | null {
    if (this.photo !== null) return null;
    return this.photo = clamp(1 - Math.abs(this.x - FIELD.middle) / 70);
  }

  get quality(): number {
    return clamp((this.arrived ? 0.5 : 0.5 * this.x / FIELD.w * 0.6) + 0.35 * (this.photo ?? 0) + 0.15 - this.bumps * 0.06);
  }
}

// --- The claw ---

export const CASE = { w: 190, edge: 56, start: 128, tries: 7 } as const;
export type Grip = 'miss' | 'grab' | 'nudge' | 'wrong' | 'won';

/** Whoever grabs loses. Whoever pushes at the far corner, again and again, goes home with a seal. */
export class Claw {
  prize: number = CASE.start;
  tries: number = CASE.tries;
  misses = 0;
  won = false;

  private readonly roll: Roll;

  constructor(roll: Roll) {
    this.roll = roll;
  }

  get over(): boolean { return this.won || this.tries <= 0; }

  /** One go with the claw at `x`. The prize is thirty wide. */
  drop(x: number): Grip {
    if (this.over) return 'miss';
    this.tries--;
    const off = x - this.prize;
    if (Math.abs(off) > 26) return this.lost('miss');
    if (off < -9) {
      this.prize = Math.min(CASE.w - 24, this.prize + 7);
      return this.lost('wrong');
    }
    if (off <= 9) {
      this.prize -= 3 + this.roll() * 4;
      return this.lost('grab');
    }
    // Best at the very corner
    this.prize -= 26 - Math.abs(off - 17) * 1.4;
    if (this.prize > CASE.edge) return 'nudge';
    this.won = true;
    return 'won';
  }

  private lost(grip: Grip): Grip {
    this.misses++;
    return grip;
  }

  get quality(): number {
    return this.won ? clamp(0.7 + 0.1 * this.tries) : clamp((CASE.start - this.prize) / (CASE.start - CASE.edge)) * 0.4;
  }
}

// --- Gravel ---

export const BED = { w: 10, h: 6 } as const;
/** Stones, as x and y, and the corner where he starts. Every garden can be raked to the last stone. */
const GARDENS = [
  { stones: [[1, 4], [6, 4], [5, 3], [4, 1]], from: [0, 0] },
  { stones: [[2, 3], [6, 4], [4, 3], [4, 4]], from: [0, 0] },
  { stones: [[8, 4], [1, 2], [3, 2], [8, 2]], from: [0, 0] },
] as const;
export type Way = readonly [dx: number, dy: number];

/** One line through the whole garden, backwards, without a foot on what is done. */
export class Gravel {
  readonly cells: (Way | 'stone' | null)[] = Array.from({ length: BED.w * BED.h }, () => null);
  x: number;
  y: number;
  steps = 0;
  readonly free: number;

  constructor(day: number) {
    const { stones, from } = GARDENS[day % GARDENS.length];
    for (const [x, y] of stones) this.cells[y * BED.w + x] = 'stone';
    [this.x, this.y] = from;
    this.free = this.cells.length - stones.length;
  }

  at(x: number, y: number): Way | 'stone' | null | undefined {
    return x < 0 || y < 0 || x >= BED.w || y >= BED.h ? undefined : this.cells[y * BED.w + x];
  }

  /** False when there is a stone, the edge, or something already done in the way. */
  go(dx: number, dy: number): boolean {
    if (this.at(this.x + dx, this.y + dy) !== null) return false;
    this.cells[this.y * BED.w + this.x] = [dx, dy];
    this.x += dx;
    this.y += dy;
    this.steps++;
    return true;
  }

  get done(): number { return (this.steps + 1) / this.free; }
  get stuck(): boolean { return ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).every(([dx, dy]) => this.at(this.x + dx, this.y + dy) !== null); }
  get quality(): number { return this.done >= 1 ? 1 : clamp((this.done - 0.25) / 0.75) * 0.9; }
}
