import type { Rival } from './rivals.ts';

/** Three pots of water, from left to right. */
export const POTS = {
  sweet: { name: 'Tamarind', points: 1, heat: -0.13, color: '#8a4a22' },
  mint: { name: 'Mint', points: 1, heat: 0.075, color: '#4f8f3a' },
  chilli: { name: 'Chilli', points: 2, heat: 0.21, color: '#c4311f' },
} as const;
export type PotId = keyof typeof POTS;
export const POT_IDS = Object.keys(POTS) as PotId[];

export const LENGTH = 60;
/** In the last seconds everything counts twice. */
const LAST_CALL = 12;
/** Filled at least this far it is a proper one, and past 1 it is on his shirt. */
export const FULL = 0.72;
const POUR = 1.05;
/** Seconds a wet shell holds. */
const HOLDS = 2.1;
export const PLATE = 4;
const [FIRST_GAP, LAST_GAP] = [1.75, 0.95];
/** Every so many good ones in a row, the seller brings out the big one. */
const STREAK = 5;
const BIG = 3;
const FREEZE = 3.2;
const FANNED = 0.24;
const DRINK = 1.1;

export type Hand =
  | { doing: 'empty' }
  | { doing: 'holding' }
  | { doing: 'dipping'; pot: PotId }
  | { doing: 'ready'; pot: PotId }
  | { doing: 'chewing'; left: number };

export type Moment = 'served' | 'missed' | 'take' | 'splash' | 'lift' | 'bite' | 'full' | 'burst' | 'freeze' | 'cooled' | 'drink' | 'big' | 'last' | 'end';

/** One person at the counter: him, or whoever is beside him. */
export interface Eater {
  hand: Hand;
  /** 0 to a little over 1: the water in the shell he is holding, and how soft that has made it. */
  fill: number;
  soft: number;
  big: boolean;
  /** Shells waiting on the leaf. */
  plate: number;
  heat: number;
  /** Seconds until he can do anything but fan his mouth. */
  frozen: number;
  score: number;
  eaten: number;
}

const newEater = (): Eater => ({ hand: { doing: 'empty' }, fill: 0, soft: 0, big: false, plate: 1, heat: 0, frozen: 0, score: 0, eaten: 0 });

export interface Moves {
  /** Takes the next shell, or eats the one that is ready. */
  bite: boolean;
  /** Held under water for as long as it is asked for. */
  dip: PotId | null;
  fan: boolean;
  drink: boolean;
}
export const STILL: Moves = { bite: false, dip: null, fan: false, drink: false };

export interface Setup {
  rival: Rival;
  /** 0 to 100, from years of ordering it hot. */
  heat: number;
  roll: () => number;
}

/** What a shell is worth: twice as much when it was full, and twice that at the end. */
export function worthOf(pot: PotId, fill: number, big: boolean, last: boolean): number {
  return (POTS[pot].points + Number(fill >= FULL)) * (big ? BIG : 1) * (last ? 2 : 1);
}

/** A minute at the counter: rules and clocks, and nothing that draws. */
export class Contest {
  readonly me = newEater();
  readonly them = newEater();
  time = 0;
  streak = 0;
  best = 0;
  /** The glass of buttermilk, once. */
  glass = true;
  moments: { who: 'me' | 'them'; what: Moment; points?: number }[] = [];
  private next = 1.2;
  private wait = 1;
  private drinking = 0;
  /** The next one he takes is the big one. */
  private treat = false;
  private readonly setup: Setup;

  constructor(setup: Setup) {
    this.setup = setup;
  }

  get left(): number {
    return Math.max(0, LENGTH - this.time);
  }

  get over(): boolean {
    return this.time >= LENGTH;
  }

  get last(): boolean {
    return this.left <= LAST_CALL;
  }

  get offered(): boolean {
    return this.treat;
  }

  private say(who: 'me' | 'them', what: Moment, points?: number): void {
    this.moments.push({ who, what, points });
  }

  step(dt: number, moves: Moves): void {
    if (this.over) return;
    const early = !this.last;
    this.time += dt;
    if (early && this.last) this.say('me', 'last');
    this.serve(dt);
    this.mine(dt, moves);
    this.theirs(dt);
    if (this.over) this.say('me', 'end');
  }

  /** Faster and faster. What does not fit on his leaf goes next door. */
  private serve(dt: number): void {
    this.next -= dt;
    if (this.next > 0) return;
    this.next += FIRST_GAP + (LAST_GAP - FIRST_GAP) * Math.min(1, this.time / (LENGTH - LAST_CALL));
    if (this.me.plate < PLATE) {
      this.me.plate++;
      return this.say('me', 'served');
    }
    this.them.score += 1;
    this.say('me', 'missed');
  }

  // --- His own two hands ---

  private mine(dt: number, moves: Moves): void {
    const { me } = this;
    me.heat = Math.max(0, me.heat - 0.018 * dt);
    if (me.frozen > 0) return this.suffer(dt, moves.fan);
    if (this.drinking > 0) {
      this.drinking -= dt;
      return;
    }
    if (moves.drink && this.glass) return this.drink();
    this.handle(dt, moves);
  }

  private suffer(dt: number, fan: boolean): void {
    const { me } = this;
    me.frozen -= dt + (fan ? FANNED : 0);
    if (me.frozen > 0) return;
    [me.frozen, me.heat] = [0, 0.45];
    this.say('me', 'cooled');
  }

  private drink(): void {
    this.glass = false;
    this.drinking = DRINK;
    this.me.heat = Math.max(0, this.me.heat - 0.6);
    this.say('me', 'drink');
  }

  private handle(dt: number, { bite, dip }: Moves): void {
    const { me } = this;
    const { hand } = me;
    if (hand.doing === 'chewing') {
      const left = hand.left - dt;
      me.hand = left > 0 ? { doing: 'chewing', left } : { doing: 'empty' };
    } else if (hand.doing === 'empty') {
      if ((bite || dip) && me.plate > 0) this.take();
    } else if (hand.doing === 'holding') {
      if (dip) this.wet(dip);
    } else this.wetShell(dt, hand, bite, dip);
  }

  private take(): void {
    const { me } = this;
    me.plate--;
    [me.fill, me.soft, me.big] = [0, 0, this.treat];
    this.treat = false;
    me.hand = { doing: 'holding' };
    this.say('me', 'take');
  }

  private wet(pot: PotId): void {
    this.me.hand = { doing: 'dipping', pot };
    this.say('me', 'splash');
  }

  private wetShell(dt: number, hand: { doing: 'dipping' | 'ready'; pot: PotId }, bite: boolean, dip: PotId | null): void {
    const { me } = this;
    me.soft += dt / HOLDS;
    const under = dip === hand.pot;
    // A hand that hurts also shakes.
    if (under) me.fill += dt * (me.big ? 0.7 : 1) * POUR * (1 + (me.heat > 0.7 ? 0.7 * (this.setup.roll() - 0.4) : 0));
    if (me.fill > 1.02 || me.soft > 1) return this.burst();
    if (hand.doing === 'dipping' && !under) {
      me.hand = { doing: 'ready', pot: hand.pot };
      this.say('me', 'lift');
    } else if (hand.doing === 'ready' && under) me.hand = { doing: 'dipping', pot: hand.pot };
    if (bite) this.eat(hand.pot);
  }

  private burst(): void {
    this.streak = 0;
    this.me.hand = { doing: 'chewing', left: 0.35 };
    this.say('me', 'burst');
  }

  private eat(pot: PotId): void {
    const { me } = this;
    const full = me.fill >= FULL;
    const points = worthOf(pot, me.fill, me.big, this.last);
    me.score += points;
    me.eaten++;
    me.hand = { doing: 'chewing', left: 0.2 };
    this.streak = full ? this.streak + 1 : 0;
    this.best = Math.max(this.best, this.streak);
    this.say('me', full ? 'full' : 'bite', points);
    if (full && this.streak % STREAK === 0) {
      this.treat = true;
      this.say('me', 'big');
    }
    this.warm(me, pot, 1.15 - 0.55 * this.setup.heat / 100, 'me');
  }

  private warm(eater: Eater, pot: PotId, burns: number, who: 'me' | 'them'): void {
    const { heat } = POTS[pot];
    eater.heat = Math.max(0, eater.heat + (heat > 0 ? heat * burns : heat));
    if (eater.heat < 1) return;
    [eater.heat, eater.frozen] = [1, FREEZE];
    eater.hand = { doing: 'empty' };
    if (who === 'me') this.streak = 0;
    this.say(who, 'freeze');
  }

  // --- The other pair of hands ---

  /** One motion for each puff: down to the pot, up, and gone. */
  private theirs(dt: number): void {
    const { them, setup: { rival, roll } } = this;
    them.heat = Math.max(0, them.heat - 0.03 * dt);
    if (them.frozen > 0) {
      them.frozen -= dt * 1.15;
      if (them.frozen <= 0) [them.frozen, them.heat] = [0, 0.4];
      return;
    }
    const cycle = rival.pace * (1.12 - 0.24 * Math.min(1, this.time / LENGTH));
    this.wait -= dt / cycle;
    const { hand } = them;
    if (this.wait > 0.72) them.hand = { doing: 'holding' };
    else if (this.wait > 0.32) {
      if (hand.doing !== 'dipping') {
        them.hand = { doing: 'dipping', pot: this.choose(roll()) };
        them.big = false;
        them.fill = roll() < rival.full ? 0.85 : 0.5;
      }
    } else if (this.wait > 0) {
      if (hand.doing === 'dipping') them.hand = { doing: 'ready', pot: hand.pot };
    } else this.theyEat(hand.doing === 'ready' || hand.doing === 'dipping' ? hand.pot : 'mint');
  }

  private choose(roll: number): PotId {
    const { them, setup: { rival } } = this;
    if (them.heat > 0.75) return 'sweet';
    return roll < rival.chilli ? 'chilli' : roll < rival.chilli + (1 - rival.chilli) * 0.7 ? 'mint' : 'sweet';
  }

  private theyEat(pot: PotId): void {
    const { them } = this;
    const points = worthOf(pot, them.fill, false, this.last);
    them.score += points;
    them.eaten++;
    them.hand = { doing: 'chewing', left: 0.2 };
    this.wait += 1;
    this.say('them', them.fill >= FULL ? 'full' : 'bite', points);
    this.warm(them, pot, this.setup.rival.burns, 'them');
  }
}
