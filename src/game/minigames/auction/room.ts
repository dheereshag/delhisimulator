import { dayRoll } from '../../weather.ts';

/** What the hammer opens at, how much each bid adds, and how long Tara waits. */
const OPENING = 0.3;
const CALLS = 3;
const CALL_SECONDS = 1.35;
export const SEATS = 6;
/** His own chair, counted from the left. */
export const HIS = 3;
/** She looks along the row and back. */
const SWEEP = 3.4;
const SEEN = 0.62;
const ITCH = { rise: 0.105, rush: 0.05, relief: 0.62 } as const;
/** What a sneeze is worth, in steps. */
const SNEEZE = 3;

export interface Offered { name: string; story: string; worth: number }
export type Happening = 'bid' | 'scratch' | 'sneeze' | 'rival' | 'call' | 'sold' | 'passed' | 'broke' | 'quiet';
export interface Result { sold: boolean; his: boolean; price: number }

const round = (price: number): number => Math.round(price / 50) * 50;
export const stepOf = (worth: number): number => Math.max(50, round(worth * 0.08));

/** One lot: a price that goes up, a nose that itches, and a lady who sees everything in front of her. */
export class Bidding {
  price: number;
  /** A chair, or null while nobody has said anything. */
  leader: number | null = null;
  itch: number;
  clock = 0;
  calls = 0;
  result: Result | null = null;
  readonly step: number;
  /** How far each of the others will go. They have been told what it is worth, more or less. */
  readonly limits: readonly number[];
  private since = 0;
  private nextRival = 1.2;
  private rolls: number;

  readonly lot: Offered;
  private readonly cash: number;
  private readonly seed: number;
  private readonly nerves: number;

  constructor(lot: Offered, cash: number, seed: number, nerves = 0) {
    [this.lot, this.cash, this.seed, this.nerves] = [lot, cash, seed, nerves];
    this.rolls = Math.round(lot.worth);
    this.step = stepOf(lot.worth);
    this.price = round(lot.worth * OPENING);
    this.itch = 0.15 + nerves * 0.1;
    this.limits = Array.from({ length: SEATS }, (_, seat) => seat === HIS ? 0 : lot.worth * (0.45 + this.roll() * 0.58));
  }

  private roll(): number { return dayRoll(this.seed, 1500 + this.rolls++); }

  /** Where she is looking, in chairs, from the first to the last. */
  get gaze(): number { return (Math.sin(this.clock * Math.PI * 2 / SWEEP) + 1) / 2 * (SEATS - 1); }
  get watched(): boolean { return Math.abs(this.gaze - HIS) < SEEN; }
  get asking(): number { return this.leader === null ? this.price : this.price + this.step; }

  /** Nina stands behind her mother, and has never been able to keep a face straight. */
  get nina(): 'smiles' | 'waits' | 'winces' {
    const share = this.asking / this.lot.worth;
    return share < 0.72 ? 'smiles' : share < 1 ? 'waits' : 'winces';
  }

  private take(seat: number, steps = 1): void {
    this.price = this.leader === null ? this.price + this.step * (steps - 1) : this.price + this.step * steps;
    this.leader = seat;
    this.since = this.calls = 0;
    this.nextRival = 0.9 + this.roll() * 1.7;
  }

  bid(): Happening {
    if (this.result || this.leader === HIS) return 'quiet';
    if (this.asking > this.cash) return 'broke';
    this.take(HIS);
    return 'bid';
  }

  /** Free, as long as she is looking at somebody else. */
  scratch(): Happening {
    if (this.result || this.itch < 0.12) return 'quiet';
    this.itch = Math.max(0, this.itch - ITCH.relief);
    if (!this.watched || this.price + this.step > this.cash) return 'scratch';
    this.take(HIS);
    return 'bid';
  }

  private sneeze(): Happening {
    this.itch = 0;
    const steps = Math.min(SNEEZE, Math.floor((this.cash - this.price) / this.step));
    if (steps > 0) this.take(HIS, steps);
    return 'sneeze';
  }

  private rival(): Happening | null {
    const keen = this.limits.map((limit, seat) => ({ limit, seat })).filter(({ limit, seat }) => seat !== HIS && seat !== this.leader && limit >= this.asking);
    if (!keen.length) return null;
    this.take(keen[Math.floor(this.roll() * keen.length)].seat);
    return 'rival';
  }

  update(dt: number): Happening {
    if (this.result) return 'quiet';
    this.clock += dt;
    this.since += dt;
    this.itch += (ITCH.rise + this.nerves * ITCH.rush) * dt;
    if (this.itch >= 1) return this.sneeze();
    if (this.since > this.nextRival) {
      const bid = this.rival();
      if (bid) return bid;
      this.nextRival = Infinity;
    }
    if (this.since < (this.calls + 1) * CALL_SECONDS + 0.6) return 'quiet';
    return this.call();
  }

  private call(): Happening {
    if (++this.calls < CALLS) return 'call';
    const his = this.leader === HIS;
    this.result = { sold: this.leader !== null, his, price: this.price };
    return this.result.sold ? 'sold' : 'passed';
  }
}
