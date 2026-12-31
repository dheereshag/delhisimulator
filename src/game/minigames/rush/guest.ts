import { EXTRAS, GLASSES, GUESTS, type Extra, type GuestId, type Order } from './orders.ts';

export type Mood = 'happy' | 'waiting' | 'worried' | 'cross';
export type Quality = 'perfect' | 'good' | 'brim';
export type Poured = Quality | 'short';

/** How far from the line is still perfect, and still fine. */
export const NEAR = 0.055;
const FINE = 0.11;
const FLOW = { from: 0.3, to: 0.74, over: 0.45 } as const;
export const CRUSHES = 3;
/** Seconds between two blows that sound right. Quicker ones only slide off. */
const BEAT = { from: 0.2, to: 0.52 } as const;
const COMING = 0.55;
export const LEAVING = 0.7;
const STANDS = 15;

export type Blow = 'slip' | 'dull' | 'crisp';

/** Somebody at the counter, with a glass in front of them. */
export class Guest {
  readonly who: GuestId;
  readonly order: Order;
  readonly slot: number;
  /** Says "the usual" instead of what he wants. */
  readonly usual: boolean;
  /** Turns to go without paying. */
  readonly forgets: boolean;
  state: 'coming' | 'waiting' | 'served' | 'gone' = 'coming';
  /** Seconds in this state. */
  time = 0;
  patience = 1;
  fill = 0;
  pours = 0;
  quality: Quality | null = null;
  crisp = 0;
  readonly added: Partial<Record<Extra, number>> = {};
  private readonly stands: number;
  private flowing = 0;
  private lastBlow = -1;

  constructor(who: GuestId, order: Order, slot: number, options: { calm?: number; usual?: boolean; forgets?: boolean } = {}) {
    this.who = who;
    this.order = order;
    this.slot = slot;
    this.usual = options.usual ?? false;
    this.forgets = options.forgets ?? false;
    this.stands = (STANDS + GUESTS[who].calm) * (options.calm ?? 1);
  }

  get mood(): Mood {
    return this.patience > 0.62 ? 'happy' : this.patience > 0.36 ? 'waiting' : this.patience > 0.16 ? 'worried' : 'cross';
  }

  get line(): number {
    return GLASSES[this.order.glass].line;
  }

  left(extra: Extra): number {
    const wanted = extra === 'ginger' ? (this.order.needs.ginger ?? 0) * CRUSHES : this.order.needs[extra] ?? 0;
    return wanted - (this.added[extra] ?? 0);
  }

  get ready(): boolean {
    return this.quality !== null && EXTRAS.every(extra => this.left(extra) <= 0);
  }

  become(state: Guest['state']): void {
    this.state = state;
    this.time = 0;
  }

  /** True when they have had enough. */
  step(dt: number): boolean {
    this.time += dt;
    if (this.state === 'coming' && this.time > COMING) this.become('waiting');
    if (this.state !== 'waiting') return false;
    this.patience = Math.max(0, this.patience - dt / this.stands);
    return this.patience === 0;
  }

  /** Tea into the glass, slowly at first. Returns how much. */
  flow(dt: number): number {
    if (this.flowing === 0) this.pours++;
    this.flowing += dt;
    const tea = dt * (FLOW.from + (FLOW.to - FLOW.from) * Math.min(1, this.flowing / FLOW.over));
    this.fill += tea;
    return tea;
  }

  /** The kettle goes up again. Too little can be topped up. */
  stop(): Poured | null {
    if (this.flowing === 0) return null;
    this.flowing = 0;
    const off = this.fill - this.line;
    if (off < -FINE) return 'short';
    this.quality = Math.abs(off) <= NEAR && this.pours === 1 ? 'perfect' : off <= FINE ? 'good' : 'brim';
    return this.quality;
  }

  /** All over the counter. He starts again with a clean glass. */
  spill(): void {
    Object.assign(this, { fill: 0, pours: 0, flowing: 0 });
  }

  /** One blow of the pestle. Steady ones count, frantic ones slide off. */
  crush(): Blow {
    const gap = this.time - this.lastBlow;
    const first = !this.added.ginger;
    if (!first && gap < BEAT.from) return 'slip';
    this.lastBlow = this.time;
    this.add('ginger');
    if (!first && gap > BEAT.to) return 'dull';
    this.crisp++;
    return 'crisp';
  }

  add(extra: Extra): void {
    this.added[extra] = (this.added[extra] ?? 0) + 1;
  }
}
