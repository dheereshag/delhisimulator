import { clamp, oneOf, shuffled, type Roll } from './shared.ts';

export const WATERS = ['mint', 'tamarind', 'garlic', 'lemon'] as const;
export type Water = typeof WATERS[number];
const ROUNDS = [3, 4, 5] as const;
const SAYS = 1.15;
/** Seconds before a filled shell gives way. */
const HOLDS = [4.2, 3.6, 3.1] as const;

/** She says what she would like, once, in order. Then it is all in his hands, and leaking. */
export class Puri {
  round = 0;
  phase: 'told' | 'pass' = 'told';
  order: Water[] = [];
  index = 0;
  plate: Water[] = [];
  chosen = 1;
  /** How much longer the shells hold, 1 to 0. */
  crisp = 1;
  right = 0;
  asked = 0;
  private clock = 0;
  private readonly roll: Roll;

  constructor(roll: Roll) {
    this.roll = roll;
    this.begin();
  }

  private begin(): void {
    this.order = [];
    while (this.order.length < ROUNDS[this.round]) {
      const next = oneOf(this.roll, WATERS);
      if (next !== this.order.at(-1)) this.order.push(next);
    }
    Object.assign(this, { phase: 'told', index: 0, clock: 0 });
  }

  /** Which of them she is naming now, or null before and after. */
  get naming(): number | null {
    const index = Math.floor(this.clock / SAYS - 0.4);
    return this.phase === 'told' && index >= 0 && index < this.order.length ? index : null;
  }

  private fill(): void {
    const other = shuffled(this.roll, WATERS.filter(water => water !== this.order[this.index])).slice(0, 2);
    this.plate = shuffled(this.roll, [this.order[this.index], ...other]);
    Object.assign(this, { crisp: 1, chosen: 1 });
  }

  step(dt: number): 'pass' | 'broken' | null {
    if (this.over) return null;
    this.clock += dt;
    if (this.phase === 'told') {
      if (this.clock < SAYS * (this.order.length + 0.9)) return null;
      this.phase = 'pass';
      this.fill();
      return 'pass';
    }
    this.crisp = clamp(this.crisp - dt / HOLDS[this.round]);
    if (this.crisp > 0) return null;
    this.next(false);
    return 'broken';
  }

  move(by: number): void { this.chosen = clamp(this.chosen + by, 0, 2); }

  /** Null while she is still talking. */
  pass(): boolean | null {
    if (this.phase !== 'pass' || this.over) return null;
    const good = this.plate[this.chosen] === this.order[this.index];
    this.next(good);
    return good;
  }

  private next(good: boolean): void {
    this.asked++;
    this.right += Number(good);
    if (++this.index < this.order.length) return this.fill();
    this.round++;
    if (!this.over) this.begin();
  }

  get over(): boolean { return this.round >= ROUNDS.length; }
  get quality(): number { return this.right / ROUNDS.reduce((sum, count) => sum + count, 0); }
}
