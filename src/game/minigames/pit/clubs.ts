import { clamp } from '../gym/drill.ts';

export type Side = 'left' | 'right';
export type Beat = 'perfect' | 'good' | 'miss' | 'tempo' | 'end';

/** Circles in a full set, and how many he may lose before the coach takes the clubs away. */
export const GOAL = 40;
export const DROPS = 4;
/** Seconds either side of the moment. */
const [PERFECT, GOOD] = [0.065, 0.15];
const [SLOWEST, FASTEST] = [1.95, 1.18];
/** Every so many circles the coach wants it another way. */
const PHRASE = 10;
const PHRASES = [1, 0.86, 1.2, 0.8] as const;

export interface Setup { /** Share of the usual hurry, from strong shoulders. */ ease: number }

/** Two heavy clubs going round behind a head, one after the other. Each wants a pull exactly when it is out of sight. */
export class Clubs {
  time = 0;
  /** Turns the left club has made. The right one is half a turn behind. */
  turn = 0;
  circles = 0;
  drops = 0;
  streak = 0;
  best = 0;
  /** 0 steady to 1 all over the place. */
  wobble = 0;
  over = false;
  beats: { beat: Beat; side: Side }[] = [];
  private readonly marks: number[] = [];
  private readonly setup: Setup;

  constructor(setup: Setup) {
    this.setup = setup;
  }

  /** Seconds for one turn just now. */
  get period(): number {
    const pace = SLOWEST + (FASTEST - SLOWEST) * Math.min(1, this.circles / GOAL);
    return pace * PHRASES[Math.floor(this.circles / PHRASE) % PHRASES.length] * this.setup.ease;
  }

  get form(): number {
    return this.marks.length ? this.marks.reduce((sum, mark) => sum + mark, 0) / this.marks.length : 0;
  }

  /** Which club wants him next. The moment of each comes once in every turn, half a turn apart. */
  get next(): Side {
    return Math.floor(this.turn * 2 + 1e-9) % 2 ? 'right' : 'left';
  }

  /** 0 at the last moment to 1 at the next one. */
  get near(): number {
    return this.turn * 2 % 1;
  }

  step(dt: number, pressed: readonly Side[]): void {
    if (this.over) return;
    this.time += dt;
    this.wobble = clamp(this.wobble - 0.6 * dt);
    for (const side of pressed) this.pull(side);
    if (this.over) return;
    const late = (this.near * this.period / 2) + dt;
    this.turn += dt / this.period;
    // The moment is in the middle of its half turn. Past it by too much, the club has gone without him.
    if (!this.pulled && late > this.period / 4 + GOOD) this.count('miss', this.next);
    if (Math.floor(this.turn * 2) !== this.half) {
      this.half = Math.floor(this.turn * 2);
      this.pulled = false;
    }
  }
  private half = 0;
  private pulled = false;

  private pull(side: Side): void {
    if (this.pulled) return;
    const off = Math.abs(this.near - 0.5) * this.period / 2;
    if (side !== this.next || off > GOOD) {
      // A pull in the first quarter is only nerves. Close to the moment it is a mistake.
      if (side === this.next && this.near < 0.2) return;
      return this.count('miss', side);
    }
    this.count(off < PERFECT ? 'perfect' : 'good', side);
  }

  private count(beat: 'perfect' | 'good' | 'miss', side: Side): void {
    this.pulled = true;
    this.beats.push({ beat, side });
    this.marks.push(beat === 'perfect' ? 1 : beat === 'good' ? 0.7 : 0);
    if (beat === 'miss') {
      this.streak = 0;
      this.wobble = 1;
      if (++this.drops >= DROPS) this.end();
      return;
    }
    this.circles++;
    this.best = Math.max(this.best, ++this.streak);
    if (this.circles >= GOAL) this.end();
    else if (this.circles % PHRASE === 0) this.beats.push({ beat: 'tempo', side });
  }

  private end(): void {
    this.over = true;
    this.beats.push({ beat: 'end', side: 'left' });
  }
}
