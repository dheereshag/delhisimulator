import { counter, effective, type Hand } from './duel.ts';
import { clamp, heightOf, SKY, turnTo, UP, type Craft, type LineMove, type Point, type Random, type Stick } from './flight.ts';

/** How somebody flies. */
export interface Temper {
  /** Chance that a move answers yours instead of being his habit, and the seconds he needs to see what yours is. */
  read: number;
  react: number;
  /** Weights of what he does when he is not thinking. */
  habit: Readonly<Record<LineMove, number>>;
  /** Shortest and longest a move lasts, in seconds. */
  beat: readonly [short: number, long: number];
  /** Seconds a move can be seen coming. */
  tell: number;
  /** Height he likes, 0 at the roofs and 1 at the top. */
  height: number;
  /** Seconds between attacks. */
  patience: number;
  /** Share of his line left when he pulls out of a fight. */
  nerve: number;
  /** Now and then his mind is elsewhere and his hands stop. */
  lapse?: { every: number; lasts: number };
}

type Mode = 'climb' | 'wait' | 'attack' | 'flee';

/** What he sees of the other one. */
export interface Sight {
  me: Hand;
  /** Where he flies from, and how much of his line is left. */
  left: number;
  foe: Hand | null;
  touching: boolean;
}

const MOVES: readonly LineMove[] = ['pull', 'run', 'hold'];

/** Turns the nose towards a point and pulls once it is about right. */
function headFor(craft: Craft, to: Point): Stick {
  const off = turnTo(craft.heading, Math.atan2(to.y - craft.y, to.x - craft.x));
  return { turn: Math.abs(off) < 0.2 ? 0 : Math.sign(off), line: Math.abs(off) < 0.75 ? 'pull' : 'hold' };
}

/** The other flier's hands. Uses the same sticks as the player and knows nothing the player cannot see. */
export class Brain {
  /** What he is about to do. Shown on his roof before it happens. */
  coming: LineMove | null = null;
  /** His mind is elsewhere. */
  away = false;
  private readonly temper: Temper;
  private readonly random: Random;
  private mode: Mode = 'climb';
  private clock = 0;
  private attackIn: number;
  private move: LineMove = 'hold';
  private moveFor = 0;
  /** The foe's moves as he remembers them, newest last. */
  private seen: { at: number; hand: LineMove }[] = [];
  /** When the foe changed his grip, and to what. */
  private changes: { at: number; hand: LineMove }[] = [];
  private lapseIn: number;
  private wobble = 0;

  constructor(temper: Temper, random: Random) {
    this.temper = temper;
    this.random = random;
    this.attackIn = temper.patience * (0.5 + random() * 0.5);
    this.lapseIn = temper.lapse ? temper.lapse.every * (0.6 + random() * 0.6) : Infinity;
  }

  think(dt: number, sight: Sight): Stick {
    this.clock += dt;
    this.attackIn -= dt;
    this.wobble += (this.random() - 0.5) * dt * 6 - this.wobble * dt;
    this.drift(dt);
    this.remember(sight.foe);
    if (sight.touching && sight.foe) return this.fight(dt, sight, sight.foe);
    this.coming = null;
    this.moveFor = 0;
    if (this.away) return { turn: 0, line: 'hold' };
    return this.roam(sight);
  }

  private drift(dt: number): void {
    this.lapseIn -= dt;
    this.away = this.lapseIn < 0;
    const { lapse } = this.temper;
    if (lapse && this.lapseIn < -lapse.lasts) this.lapseIn = lapse.every * (0.7 + this.random() * 0.6);
  }

  private remember(foe: Hand | null): void {
    while (this.seen.length && this.seen[0].at < this.clock - 1) this.seen.shift();
    if (!foe) return;
    if (this.seen.at(-1)?.hand !== foe.line) this.notice(foe.line);
    this.seen.push({ at: this.clock, hand: foe.line });
  }

  /** Somebody who reads others drops his own plan soon after theirs has changed. */
  private notice(hand: LineMove): void {
    const { read, react, tell } = this.temper;
    this.changes = [...this.changes.slice(-3), { at: this.clock, hand }];
    if (this.random() < read) this.moveFor = Math.min(this.moveFor, react + tell);
  }

  /** What the foe is about to do, if his hands go to and fro like a clock. */
  private get rhythm(): LineMove | null {
    const [a, b, c, d] = this.changes;
    if (!d || a.hand !== c.hand || b.hand !== d.hand) return null;
    const [first, second] = [c.at - b.at, d.at - c.at];
    const steady = Math.abs(first - second) < 0.35 * Math.max(first, second);
    return steady && this.clock + this.temper.tell > d.at + second ? c.hand : null;
  }

  // --- In a tangle ---

  private fight(dt: number, { me, left }: Sight, foe: Hand): Stick {
    if (left < this.temper.nerve && this.mode !== 'flee' && this.random() < dt * 1.5) this.start('flee', 2.2);
    if (this.mode === 'flee' && this.attackIn > 0) return this.flee(me.craft);
    this.moveFor -= dt;
    if (this.moveFor <= this.temper.tell && !this.coming) this.coming = this.rested(me, this.choose(foe));
    if (this.moveFor <= 0) {
      const [short, long] = this.temper.beat;
      this.move = this.coming ?? this.move;
      this.coming = null;
      this.moveFor = short + this.random() * (long - short);
    }
    const line = this.away ? 'hold' : this.move;
    return { turn: this.holdNose(me.craft, foe.craft), line };
  }

  /** Nobody pulls with arms that have nothing left. He gives them a moment, and that is the moment to pull. */
  private rested(me: Hand, line: LineMove): LineMove {
    return effective({ ...me, line });
  }

  /** Leans over the other line, so that a pull does not come free of it. */
  private holdNose(mine: Craft, his: Craft): number {
    const over = Math.sign(his.anchor.x - mine.anchor.x) * 0.3;
    const off = turnTo(mine.heading, UP + over + this.wobble * 0.4);
    return Math.abs(off) < 0.25 ? 0 : Math.sign(off);
  }

  private choose(foe: Hand): LineMove {
    const { read, react, habit } = this.temper;
    if (this.random() < read) {
      const old = this.seen.find(({ at }) => at >= this.clock - react);
      return counter({ ...foe, line: this.rhythm ?? old?.hand ?? foe.line });
    }
    let roll = this.random() * MOVES.reduce((sum, move) => sum + habit[move], 0);
    return MOVES.find(move => (roll -= habit[move]) < 0) ?? 'hold';
  }

  // --- In open sky ---

  private start(mode: Mode, seconds: number): void {
    this.mode = mode;
    this.attackIn = seconds;
  }

  private roam({ me: { craft }, foe }: Sight): Stick {
    if (this.mode === 'flee' && this.attackIn > 0) return this.flee(craft);
    if (this.mode === 'climb' && heightOf(craft.y) > this.temper.height - 0.08) this.start('wait', this.temper.patience * (0.4 + this.random() * 0.6));
    if (this.mode === 'attack' && (this.attackIn < 0 || !foe)) this.start('wait', this.temper.patience);
    if (this.mode === 'wait' && this.attackIn < 0 && foe) this.start('attack', 7);
    if (this.mode === 'flee') this.start('climb', 0);
    if (this.mode === 'attack' && foe) return this.strike(craft, foe.craft);
    return this.linger(craft);
  }

  /** Crosses the other line a little below the kite, coming from above when he can. */
  private strike(mine: Craft, his: Craft): Stick {
    const side = Math.sign(his.anchor.x - mine.anchor.x) || 1;
    const target = { x: his.x + side * (52 + this.wobble * 20), y: clamp(his.y - 14, 60, SKY.floor - 120) };
    return headFor(mine, target);
  }

  private flee(craft: Craft): Stick {
    const away = Math.sign(craft.anchor.x - SKY.w / 2) || 1;
    return headFor(craft, { x: craft.anchor.x + away * 90, y: craft.y - 30 });
  }

  /** Drifts about his favourite height with the odd tug. */
  private linger(craft: Craft): Stick {
    const home = { x: craft.anchor.x + Math.sin(this.clock * 0.6) * 46 + this.wobble * 30, y: SKY.floor * (1 - this.temper.height) + Math.cos(this.clock * 0.9) * 22 };
    const far = Math.hypot(home.x - craft.x, home.y - craft.y);
    if (far > 46) return headFor(craft, home);
    return { turn: 0, line: craft.y > home.y + 12 ? 'pull' : 'hold' };
  }
}
