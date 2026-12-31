type Roll = () => number;
const clamp = (value: number, low = 0, high = 1): number => Math.max(low, Math.min(high, value));

// --- Six bowls of soup ---

export const HALL = { long: 620, fast: 34, slow: 15 } as const;
interface Shove { at: number; way: 1 | -1; told: boolean; done: boolean }

/** A tray that wants to be somewhere else, through four hundred people who are hungry. */
export class Tray {
  x = 0;
  lean = 0;
  push = 0;
  soup = 6;
  time = 0;
  readonly shoves: Shove[];

  private readonly roll: Roll;

  constructor(roll: Roll) {
    this.roll = roll;
    this.shoves = Array.from({ length: 9 }, (_, i) => ({ at: 60 + i * 60 + roll() * 24, way: roll() < 0.5 ? 1 : -1, told: false, done: false }));
  }

  get over(): boolean { return this.x >= HALL.long || this.soup <= 0 || this.time > 60; }
  /** Somebody is about to get up without looking, and on which side. */
  get warning(): 1 | -1 | 0 { return this.shoves.find(({ told, done }) => told && !done)?.way ?? 0; }

  step(dt: number, steer: number, slow: boolean): 'shove' | 'spill' | null {
    this.time += dt;
    const pace = slow ? HALL.slow : HALL.fast;
    this.x += pace * dt;
    // It falls the way it leans, and faster the faster he walks
    this.push += (this.lean * (2.2 + pace * 0.03) + steer * 3.4 + (this.roll() - 0.5) * pace * 0.09) * dt;
    this.push *= 1 - Math.min(1, dt * 0.9);
    this.lean = clamp(this.lean + this.push * dt, -1, 1);
    let event: 'shove' | 'spill' | null = null;
    for (const shove of this.shoves) {
      if (!shove.told && this.x > shove.at - 26) shove.told = true;
      if (shove.done || this.x < shove.at) continue;
      shove.done = true;
      this.push += shove.way * (slow ? 0.45 : 0.85);
      event = 'shove';
    }
    if (Math.abs(this.lean) < 0.72) return event;
    this.soup--;
    this.push = -this.lean * 0.6;
    this.lean *= 0.45;
    return 'spill';
  }

  get quality(): number {
    return clamp(this.soup / 6 * 0.85 * Math.min(1, this.x / HALL.long) + (this.x >= HALL.long ? 0.15 * clamp((34 - this.time) / 12) : 0));
  }
}

// --- The big pan ---

export const STOVE = { w: 220, pan: 27, fire: 110, floor: 150, tosses: 10 } as const;
/** How differently two pieces of one toss may fly, in pixels a second. */
const SCATTER = 36;
export interface Clump { x: number; y: number; vx: number; vy: number; seared: number; gone: boolean }

/** Up, through the flame, and down into the pan, which should be there by then. */
export class Wok {
  pan: number = STOVE.w / 2;
  flying: Clump[] = [];
  tossed = 0;
  caught = 0;
  lost = 0;
  smoke = 0;

  private readonly roll: Roll;

  constructor(roll: Roll) {
    this.roll = roll;
  }

  get over(): boolean { return this.tossed >= STOVE.tosses && !this.flying.length; }

  toss(): boolean {
    if (this.flying.length || this.tossed >= STOVE.tosses) return false;
    this.tossed++;
    const pieces = 1 + Math.floor(this.tossed / 4);
    // One arm, one direction: the pieces drift together and come down one after the other, so that a quick pan can have them all.
    const drift = (this.roll() - 0.5) * (50 + this.tossed * 7);
    const lift = 185 + this.roll() * 45;
    for (let i = 0; i < pieces; i++) this.flying.push({ x: this.pan, y: STOVE.floor - 6, vx: drift + (this.roll() - 0.5) * SCATTER, vy: -lift - i * 45, seared: 0, gone: false });
    return true;
  }

  step(dt: number, dx: number): ('caught' | 'lost')[] {
    this.pan = clamp(this.pan + dx * 150 * dt, 30, STOVE.w - 30);
    const events: ('caught' | 'lost')[] = [];
    for (const clump of this.flying) {
      clump.vy += 250 * dt;
      clump.x = clamp(clump.x + clump.vx * dt, 8, STOVE.w - 8);
      clump.y += clump.vy * dt;
      if (Math.abs(clump.x - STOVE.fire) < 34) clump.seared += dt;
      if (clump.vy < 0 || clump.y < STOVE.floor) continue;
      clump.gone = true;
      const good = Math.abs(clump.x - this.pan) < STOVE.pan;
      if (good) this.smoke += Math.min(1, clump.seared);
      this[good ? 'caught' : 'lost']++;
      events.push(good ? 'caught' : 'lost');
    }
    this.flying = this.flying.filter(({ gone }) => !gone);
    return events;
  }

  get quality(): number {
    const all = this.caught + this.lost;
    return all ? clamp(this.caught / all * 0.8 + Math.min(0.2, this.smoke / all * 0.3)) * Math.min(1, this.tossed / STOVE.tosses) : 0;
  }
}

// --- Cargo ---

export type Goods = 'fridge' | 'sack' | 'tyre' | 'fan' | 'biscuits' | 'teapots';
export const GOODS: Readonly<Record<Goods, { name: string; weight: number; frail?: boolean }>> = {
  fridge: { name: 'A fridge', weight: 5 }, sack: { name: 'Rice, fifty kilos', weight: 4 }, tyre: { name: 'Tyres', weight: 3 }, fan: { name: 'A fan', weight: 1 },
  biscuits: { name: 'Biscuits', weight: 1, frail: true }, teapots: { name: 'Teapots', weight: 2, frail: true },
};
export const DECK = { slots: 6, high: 3, most: 14 } as const;

/** What goes left must also go right, and nobody puts a fridge on the teapots. */
export class Cargo {
  readonly queue: Goods[];
  readonly piles: Goods[][] = Array.from({ length: DECK.slots }, () => []);
  slot = 2;
  broken = 0;
  sunk = false;

  constructor(roll: Roll) {
    const kinds: Goods[] = ['fridge', 'fridge', 'sack', 'sack', 'tyre', 'tyre', 'teapots', 'fan', 'biscuits', 'sack', 'teapots', 'fridge', 'fan', 'biscuits'];
    this.queue = kinds.map((kind, i) => ({ kind, at: i + roll() * 5 })).sort((a, b) => a.at - b.at).map(({ kind }) => kind);
  }

  get next(): Goods | undefined { return this.queue[0]; }
  get over(): boolean { return this.sunk || !this.queue.length; }
  /** −1 to 1: how far she leans, and to which side. */
  get lean(): number {
    const turn = this.piles.reduce((sum, pile, i) => sum + (i - (DECK.slots - 1) / 2) * pile.reduce((all, kind) => all + GOODS[kind].weight, 0), 0);
    return clamp(turn / 26, -1, 1);
  }

  move(by: 1 | -1): void { this.slot = clamp(this.slot + by, 0, DECK.slots - 1); }

  drop(): 'full' | 'crack' | 'ok' | 'sunk' {
    const pile = this.piles[this.slot];
    if (pile.length >= DECK.high || !this.queue.length) return 'full';
    const kind = this.queue.shift()!;
    const crack = pile.length > 0 && !!GOODS[pile[pile.length - 1]].frail && GOODS[kind].weight > 2;
    pile.push(kind);
    if (crack) this.broken++;
    if (Math.abs(this.lean) >= 1) this.sunk = true;
    return this.sunk ? 'sunk' : crack ? 'crack' : 'ok';
  }

  get quality(): number {
    const share = 1 - this.queue.length / DECK.most;
    return this.sunk ? share * 0.3 : clamp(1 - Math.abs(this.lean) * 0.9 - this.broken * 0.16) * share;
  }
}

// --- The falcon ---

export const PASSES = 6;
/** Seconds before she is there within which the lure has to go. */
export const LURE = { early: 0.42, late: 0.05, flight: 3 } as const;
export type Pass = 'early' | 'clean' | 'taken' | 'landed';

/** Five times he pulls it away under her feet. The sixth time he lets her have it. */
export class Lure {
  round = 0;
  clean = 0;
  landed = false;
  /** Seconds until she is there. */
  eta: number = LURE.flight;
  private answered = false;

  private readonly roll: Roll;

  constructor(roll: Roll) {
    this.roll = roll;
  }

  get last(): boolean { return this.round === PASSES - 1; }
  get over(): boolean { return this.round >= PASSES; }

  /** Space: pulls the lure away. The last time: holds out the glove. */
  pull(): Pass | null {
    if (this.answered || this.over) return null;
    this.answered = true;
    if (this.eta > LURE.early) return 'early';
    if (this.last) {
      this.landed = true;
      return 'landed';
    }
    this.clean++;
    return 'clean';
  }

  step(dt: number): Pass | null {
    this.eta -= dt;
    if (this.eta > -0.7) {
      if (this.eta > LURE.late || this.answered) return null;
      this.answered = true;
      return 'taken';
    }
    this.round++;
    this.answered = false;
    this.eta = LURE.flight - this.round * 0.26 + this.roll() * 0.9;
    return null;
  }

  get quality(): number { return clamp(this.clean / (PASSES - 1) * 0.7 + (this.landed ? 0.3 : 0)); }
}
