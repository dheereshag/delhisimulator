import { actsFor, weddingActs, type Act } from './acts.ts';
import { Dare, PRIZE, type DareId } from './dare.ts';
import { CRUSHES, Guest, LEAVING, type Blow, type Poured } from './guest.ts';
import { billFor, EXTRAS, GUESTS, orderFor, pick, type Extra, type GuestId, type Order, type Pantry } from './orders.ts';
import { Stove, type Lift } from './stove.ts';
import { Tray, TRAY } from './tray.ts';

export const SLOTS = 4;
const QUEUE = 6;
/** Seconds of last orders, and seconds a coin takes to roll off the counter. */
const LAST = 9;
export const ROLLS = 7;
const REMIND = 2.6;
const REACH = 3;

export interface RushOptions {
  pantry?: Pantry;
  /** How often he has done this: more people, sooner. */
  level?: number;
  /** Longer patience and a quicker stove, from what the stall has. */
  calm?: number;
  heat?: number;
  tray?: boolean;
  /** Two hundred cups: a tray before every act, each one quicker. */
  wedding?: boolean;
  dare?: DareId;
  random?: () => number;
}

export interface Coin { id: number; slot: number; value: number; age: number }

export type RushEvent =
  | { type: 'act'; name: string }
  | { type: 'arrive'; guest: Guest }
  | { type: 'spill'; guest: Guest }
  | { type: 'left'; guest: Guest }
  | { type: 'walks'; guest: Guest }
  | { type: 'reminded'; guest: Guest }
  | { type: 'forgiven'; guest: Guest }
  | { type: 'served'; guest: Guest; points: number; tip: number }
  | { type: 'poured'; guest: Guest; how: Poured }
  | { type: 'add'; guest: Guest; extra: Extra; blow?: Blow }
  | { type: 'wrong'; guest: Guest; extra: Extra }
  | { type: 'paid'; coin: Coin }
  | { type: 'rolled'; coin: Coin }
  | { type: 'swept'; coins: Coin[]; value: number }
  | { type: 'lift'; how: Lift }
  | { type: 'over' }
  | { type: 'dry' }
  | { type: 'tray' }
  | { type: 'last' }
  | { type: 'end' }
  | { type: 'filled'; glass: number; well: boolean }
  | { type: 'dribble' }
  | { type: 'tray-done'; filled: number; points: number }
  | { type: 'dare' };

/** One rush behind the counter: who comes, what they want, and what becomes of it. Knows nothing of pictures. */
export class Service {
  readonly stove: Stove;
  readonly pantry: Pantry;
  readonly acts: Act[];
  readonly slots: (Guest | null)[] = Array.from({ length: SLOTS }, () => null);
  /** People behind the ones at the counter. */
  readonly queue: GuestId[] = [];
  coins: Coin[] = [];
  tray: Tray | null = null;
  chosen = 0;
  points = 0;
  tin = 0;
  tips = 0;
  combo = 0;
  bestCombo = 0;
  served = 0;
  missed = 0;
  perfect = 0;
  trayFilled = 0;
  over = false;
  /** Seconds of service, not counting the tray. */
  clock = 0;
  readonly dare: Dare | null;
  readonly regular: { who: GuestId; order: Order };
  private readonly random: () => number;
  private readonly calm: number;
  private act = -1;
  private actEnds = 0;
  private nextIn = 0.4;
  private pouring = false;
  private regularSeen = 0;
  private regularIn = 7;
  private policeIn: number;
  /** Acts that begin with a tray, and how many have been filled so far. */
  private readonly trayBefore: Set<number>;
  private trays = 0;
  private closing = false;
  private coinIds = 0;
  private events: RushEvent[] = [];

  constructor({ pantry = EXTRAS, level = 0, calm = 1, heat = 1, tray = true, wedding = false, dare, random = Math.random }: RushOptions = {}) {
    this.random = random;
    this.pantry = pantry;
    this.calm = calm;
    this.stove = new Stove(heat);
    this.dare = dare ? new Dare(dare) : null;
    this.acts = wedding ? weddingActs() : actsFor(level, random);
    this.trayBefore = new Set(!tray ? [] : wedding ? [0, 1, 2] : [2]);
    this.policeIn = 26 + random() * 24;
    const who = pick(random, Object.keys(GUESTS).filter(id => id !== 'police')) as GuestId;
    this.regular = { who, order: { ...orderFor(who, 3, pantry, () => 0.1 + random() * 0.4) } };
  }

  get secondsLeft(): number {
    return Math.max(0, Math.ceil(this.acts.reduce((sum, { lasts }) => sum + lasts, 0) - this.clock));
  }

  get guest(): Guest | null {
    const guest = this.slots[this.chosen];
    return guest?.state === 'waiting' ? guest : null;
  }

  /** Whether tea is coming out of the kettle. */
  get pours(): boolean {
    return this.pouring;
  }

  /** The one who turned to go without paying, while he can still be called back. */
  get walker(): Guest | null {
    return this.slots.find(guest => guest?.state === 'served' && guest.forgets) ?? null;
  }

  step(dt: number): RushEvent[] {
    if (!this.over) {
      if (this.tray) this.stepTray(dt, this.tray);
      else this.stepCounter(dt);
    }
    const { events } = this;
    this.events = [];
    if (this.dare?.watch(events, this)) events.push(this.winDare());
    return events;
  }

  private winDare(): RushEvent {
    this.points += PRIZE.points;
    this.tips += PRIZE.tip;
    this.tin += PRIZE.tip;
    return { type: 'dare' };
  }

  // --- What he does ---

  choose(slot: number): void {
    if (slot === this.chosen || slot < 0 || slot >= SLOTS || this.tray) return;
    this.release();
    this.chosen = slot;
  }

  /** The next person that way, skipping gaps. */
  move(way: 1 | -1): void {
    for (let i = 1; i <= SLOTS; i++) {
      const slot = (this.chosen + way * i + SLOTS * i) % SLOTS;
      if (this.slots[slot]?.state === 'waiting') return this.choose(slot);
    }
  }

  press(): void {
    this.pouring = Boolean(this.tray || this.guest && this.guest.quality === null);
  }

  release(): void {
    if (!this.pouring) return;
    this.pouring = false;
    const { guest } = this;
    const how = this.tray ? null : guest?.stop();
    if (!guest || !how) return;
    this.events.push({ type: 'poured', guest, how });
    if (how === 'perfect') this.perfect++;
    this.serveIfReady(guest);
  }

  add(extra: Extra): void {
    const { guest } = this;
    if (!guest || this.tray || !this.pantry.includes(extra)) return;
    if (guest.left(extra) <= 0) return this.mistake(guest, extra);
    if (extra === 'ginger') this.events.push({ type: 'add', guest, extra, blow: guest.crush() });
    else {
      guest.add(extra);
      this.events.push({ type: 'add', guest, extra });
    }
    this.serveIfReady(guest);
  }

  lift(): void {
    if (this.tray) return;
    this.events.push({ type: 'lift', how: this.stove.lift() });
  }

  /** Everything on the counter into the tin. Several coins at once ring louder and count for more. */
  sweep(slot?: number): void {
    const coins = this.coins.filter(coin => slot === undefined || coin.slot === slot);
    if (!coins.length) return;
    this.coins = this.coins.filter(coin => !coins.includes(coin));
    const value = coins.reduce((sum, coin) => sum + coin.value, 0);
    this.tin += value;
    this.points += 2 * coins.length ** 2;
    this.events.push({ type: 'swept', coins, value });
  }

  /** A finger on the price list, with the whole queue looking. */
  remind(): void {
    const { walker } = this;
    if (!walker) return;
    this.points += 15;
    this.events.push({ type: 'reminded', guest: walker });
    this.pay(walker, billFor(walker.order));
    this.leave(walker);
  }

  // --- What happens ---

  private stepCounter(dt: number): void {
    this.clock += dt;
    this.policeIn -= dt;
    this.regularIn -= dt;
    if (this.stove.step(dt)) {
      this.combo = 0;
      this.events.push({ type: 'over' });
    }
    this.turnPage();
    if (this.tray) return;
    this.arrivals(dt);
    this.pour(dt);
    this.slots.forEach(guest => guest && this.stepGuest(dt, guest));
    this.rollCoins(dt);
    this.closeUp();
  }

  /** The next act, with the office tray before the last one. */
  private turnPage(): void {
    if (this.clock < this.actEnds || this.act >= this.acts.length - 1) return;
    if (this.trayBefore.delete(this.act + 1)) {
      this.release();
      this.tray = new Tray(1 + this.trays++ * 0.14);
      this.events.push({ type: 'tray' });
      return;
    }
    this.act++;
    const act = this.acts[this.act];
    this.actEnds += act.lasts;
    this.nextIn = Math.min(this.nextIn, 0.6);
    this.events.push({ type: 'act', name: act.name });
  }

  private arrivals(dt: number): void {
    const { lasts } = this.acts[this.act];
    const open = this.act < this.acts.length - 1 || this.clock < this.actEnds;
    this.nextIn -= dt;
    if (open && this.nextIn <= 0 && lasts) {
      this.nextIn = this.acts[this.act].every * (0.75 + this.random() * 0.5);
      if (this.queue.length < QUEUE) this.queue.push(this.nextFace());
    }
    const free = this.slots.findIndex(guest => !guest);
    if (free >= 0 && this.queue.length) this.seat(this.queue.shift()!, free);
  }

  private nextFace(): GuestId {
    if (this.policeIn <= 0) {
      this.policeIn = Infinity;
      return 'police';
    }
    if (this.regularIn <= 0) {
      this.regularIn = 19;
      return this.regular.who;
    }
    const known = [...this.queue, ...this.slots.map(guest => guest?.who)];
    const others = this.acts[this.act].who.filter(id => !known.includes(id) && id !== this.regular.who);
    return pick(this.random, others.length ? others : this.acts[this.act].who);
  }

  private seat(who: GuestId, slot: number): void {
    const { fuss } = this.acts[this.act];
    const regular = who === this.regular.who;
    if (regular) this.regularSeen++;
    const order = regular ? this.regular.order : orderFor(who, fuss, this.pantry, this.random);
    const options = { calm: this.calm, usual: regular && this.regularSeen > 1, forgets: who === 'police' && this.random() < 0.65 };
    const guest = new Guest(who, order, slot, options);
    this.slots[slot] = guest;
    if (!this.slots[this.chosen] || this.slots[this.chosen]!.state !== 'waiting') this.chosen = slot;
    this.events.push({ type: 'arrive', guest });
  }

  private pour(dt: number): void {
    const { guest } = this;
    if (!this.pouring || !guest || guest.quality) return;
    if (!this.stove.cups) {
      this.release();
      this.events.push({ type: 'dry' });
      return;
    }
    this.stove.pour(guest.flow(dt));
    if (guest.fill < 1.04) return;
    this.pouring = false;
    guest.spill();
    this.combo = 0;
    this.events.push({ type: 'spill', guest });
  }

  private stepGuest(dt: number, guest: Guest): void {
    const fedUp = guest.step(dt);
    if (fedUp) {
      this.combo = 0;
      this.missed++;
      if (guest === this.slots[this.chosen]) this.pouring = false;
      this.leave(guest);
      this.events.push({ type: 'left', guest });
    }
    if (guest.state === 'served' && guest.time > (guest.forgets ? REMIND : 0.15)) {
      if (guest.forgets) this.events.push({ type: 'forgiven', guest });
      this.leave(guest);
    }
    if (guest.state === 'gone' && guest.time > LEAVING) this.slots[guest.slot] = null;
  }

  private leave(guest: Guest): void {
    guest.become('gone');
    if (guest === this.slots[this.chosen]) this.lookUp();
  }

  /** On to whoever has the least patience left. */
  private lookUp(): void {
    const waiting = this.slots.filter(guest => guest?.state === 'waiting').sort((a, b) => a!.patience - b!.patience);
    if (waiting.length) this.chosen = waiting[0]!.slot;
  }

  private mistake(guest: Guest, extra: Extra): void {
    this.combo = 0;
    guest.patience = Math.max(0.05, guest.patience - 0.12);
    this.events.push({ type: 'wrong', guest, extra });
  }

  private serveIfReady(guest: Guest): void {
    if (!guest.ready) return;
    const perfect = guest.quality === 'perfect';
    const quick = guest.patience > 0.6;
    const crisp = guest.crisp >= CRUSHES;
    const fresh = this.stove.fresh > 0;
    if (fresh) this.stove.fresh--;
    this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.served++;
    const worth = 10 + (perfect ? 5 : 0) + (quick ? 3 : 0) + (crisp ? 3 : 0) + (fresh ? 2 : 0) - (guest.quality === 'brim' ? 4 : 0);
    const points = Math.round(worth * (1 + Math.min(10, this.combo - 1) * 0.1));
    const tip = [perfect, quick, crisp, fresh].filter(Boolean).length + (this.combo >= 5 ? 1 : 0);
    this.points += points;
    guest.become('served');
    this.events.push({ type: 'served', guest, points, tip });
    if (guest.forgets) this.events.push({ type: 'walks', guest });
    else this.pay(guest, billFor(guest.order) + tip, tip);
    this.lookUp();
  }

  private pay({ slot }: Guest, value: number, tip = 0): void {
    const coin = { id: this.coinIds++, slot, value, age: 0 };
    this.tips += tip;
    this.coins.push(coin);
    this.events.push({ type: 'paid', coin });
  }

  private rollCoins(dt: number): void {
    for (const coin of this.coins) {
      coin.age += dt;
      if (coin.age >= ROLLS) this.events.push({ type: 'rolled', coin });
    }
    this.coins = this.coins.filter(coin => coin.age < ROLLS);
  }

  private stepTray(dt: number, tray: Tray): void {
    this.events.push(...tray.step(dt, this.pouring));
    if (!tray.over) return;
    this.pouring = false;
    this.trayFilled += tray.filled;
    const points = tray.filled * REACH + (tray.filled === TRAY ? 24 : 0) + (tray.filled === TRAY && !tray.dribbles ? 20 : 0);
    this.points += points;
    this.tin += tray.filled * 10;
    this.combo += Math.floor(tray.filled / 6);
    this.tray = null;
    this.events.push({ type: 'tray-done', filled: tray.filled, points });
  }

  /** Last orders: whoever stands at the counter is still served, for a while. */
  private closeUp(): void {
    if (this.act < this.acts.length - 1 || this.clock < this.actEnds) return;
    if (!this.closing) {
      this.closing = true;
      this.queue.length = 0;
      this.events.push({ type: 'last' });
    }
    const empty = this.slots.every(guest => !guest);
    if (!empty && this.clock < this.actEnds + LAST) return;
    this.sweep();
    this.over = true;
    this.events.push({ type: 'end' });
  }
}

/** Points for one, two and three stars. */
export const STARS = { rush: [160, 380, 670], wedding: [150, 340, 520] } as const;
export const starsFor = (points: number, wedding = false): number => STARS[wedding ? 'wedding' : 'rush'].filter(least => points >= least).length;
