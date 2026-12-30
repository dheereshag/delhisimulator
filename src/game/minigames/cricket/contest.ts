import type { Weather } from './ball.ts';
import { Bowling, FOLLOW_THROUGH, runUpFor, type Planned, type Roll } from './bowler.ts';
import type { Flat } from './field.ts';
import { astray, LENGTHS, type Delivery, type DeliveryId } from './delivery.ts';
import { FIELDS, newFielder, type FieldId, type Fielder, type FieldSkill } from './fielding.ts';
import { lineup, type Player } from './players.ts';
import { Rally, type Outcome } from './rally.ts';
import type { RuleId } from './rules.ts';
import { newRunner } from './running.ts';
import { Innings, margin, OVER, OVERS, plural, type Tally } from './score.ts';
import { sideAt, type Side } from './teams.ts';

export type Mode = 'match' | 'cup' | 'chase' | 'practice';

/** What whoever starts the game asks for. */
export interface CricketOptions {
  mode: Mode;
  /** Whom he plays, by place on the ladder. */
  tier: number;
  rules: readonly RuleId[];
  /** Somebody explains everything as it comes. */
  lesson: boolean;
  /** 0 to 1: what the gym has done for his hitting. */
  strength: number;
  /** What his friends call him. */
  name: string;
}

const OURS: FieldSkill = { legs: 0.55, hands: 0.6, arm: 0.55 };
/** Everybody runs faster in whatever he has on than in pads, which nobody has. */
const NO_PADS = 1.12;
/** How far back the opponents remember. */
const MEMORY = 4;
/** In a lesson and in practice nobody bowls at full tilt. */
const LESSON: readonly Delivery[] = [
  { kind: 'slower', line: 0.1, length: LENGTHS.full, pace: 0.82 },
  { kind: 'slower', line: 0.05, length: LENGTHS.full, pace: 0.85 },
  { kind: 'slower', line: 0.25, length: LENGTHS.good, pace: 0.88 },
  { kind: 'slower', line: 0.1, length: LENGTHS.short, pace: 0.95 },
  { kind: 'pace', line: 0.05, length: LENGTHS.full, pace: 0.75 },
  { kind: 'offbreak', line: -0.3, length: LENGTHS.full, pace: 0.9 },
];
const PRACTICE: readonly DeliveryId[] = ['pace', 'slower', 'offbreak', 'legbreak', 'outswing', 'inswing', 'moon'];

/** A match from the toss to the argument: who bats, what counts and who has won. */
export class Contest {
  readonly options: CricketOptions;
  readonly side: Side;
  readonly rules: ReadonlySet<RuleId>;
  readonly us: readonly Player[];
  readonly weather: Weather;
  innings: Innings;
  /** The innings before this one, to be beaten. */
  before: Innings | null = null;
  usBatting = true;
  /** Lane No. 9's total over the whole match, without deciders. */
  ourRuns = 0;
  /** Balls he has batted or bowled so far. */
  played = 0;
  /** Practice: runs since he was last out, and the most of them. */
  streak = 0;
  bestStreak = 0;
  field: FieldId = 'spread';
  recent: Delivery[] = [];
  private bowling: Bowling;
  private readonly roll: Roll;

  constructor(options: CricketOptions, weather: Weather, roll: Roll) {
    this.options = options;
    this.side = sideAt(options.tier);
    this.rules = new Set(options.rules);
    this.us = lineup(this.side.id).map((player, i) => i ? player : { ...player, name: options.name, power: player.power + 0.1 * options.strength });
    this.weather = weather;
    this.roll = roll;
    this.bowling = new Bowling(this.side, this.rules, roll, weather.wet);
    this.innings = this.start();
  }

  private start(): Innings {
    const { mode, tier } = this.options;
    const names = this.batting.map(({ name }) => name);
    if (mode === 'practice') return new Innings({ names, limit: Infinity, wickets: Infinity });
    if (mode === 'chase') return new Innings({ names, limit: OVER, target: 7 + tier + Math.floor(this.roll() * 4) });
    return new Innings({ names });
  }

  /** After the toss. */
  open(usBatting: boolean): void {
    this.usBatting = usBatting;
    this.innings = this.start();
  }

  get batting(): readonly Player[] {
    return this.usBatting ? this.us : this.side.batters;
  }

  get striker(): Player {
    return this.batting[this.innings.striker];
  }

  get partner(): Player | null {
    return this.innings.partner === null ? null : this.batting[this.innings.partner];
  }

  get over(): boolean {
    return this.innings.over(this.rules);
  }

  /** The ball the other side bowls next. */
  plan(): Planned {
    const { mode, lesson } = this.options;
    if (mode === 'practice') return this.training();
    if (lesson && this.played < LESSON.length) return { delivery: LESSON[this.played], runUp: runUpFor(LESSON[this.played].kind) };
    return this.bowling.next(this.innings.balls);
  }

  /** Six slow ones first, then a little of everything, faster as the streak grows. */
  private training(): Planned {
    const { roll, played } = this;
    if (played < LESSON.length && this.options.lesson) return { delivery: LESSON[played], runUp: runUpFor(LESSON[played].kind) };
    const kind = PRACTICE[Math.floor(roll() * PRACTICE.length)];
    const lengths = Object.values(LENGTHS);
    const wanted = { kind, line: (roll() - 0.45) * 0.6, length: lengths[Math.floor(roll() * lengths.length)], pace: 0.82 + Math.min(0.3, this.streak * 0.008) };
    return { delivery: astray(wanted, roll() * 0.15, 1, -1), runUp: runUpFor(kind) };
  }

  fielders(): Fielder[] {
    if (this.usBatting) return this.bowling.fielders(this.innings.balls % (OVER * OVERS));
    return [...FIELDS[this.field].map(([x, z], id) => newFielder(id, { x, z }, OURS)), newFielder(FIELDS[this.field].length, FOLLOW_THROUGH, OURS)];
  }

  /** The attack of the over, for how the bowler looks. */
  get attack() {
    return this.bowling.attack(this.innings.balls);
  }

  rally(delivery: Delivery, dogAt: Flat): Rally {
    const { innings, batting, rules, weather, roll } = this;
    const pair = [innings.striker, ...(innings.partner === null ? [] : [innings.partner])];
    return new Rally({
      delivery, weather, rules, roll, fielders: this.fielders(), handy: !this.usBatting, dogAt, dogAwake: rules.has('dog') || roll() < 0.4,
      runners: pair.map((who, end) => newRunner(who, end as 0 | 1, batting[who].pace * NO_PADS)),
    });
  }

  /** Writes the ball down. */
  settle(delivery: Delivery, outcome: Outcome): Tally {
    this.played++;
    this.recent = [...this.recent, delivery].slice(-MEMORY);
    if (this.options.mode === 'practice') return this.count(outcome);
    if (this.usBatting) this.bowling.watch.remember(outcome);
    if (this.usBatting) this.ourRuns += this.innings.limit >= OVER ? outcome.runs : 0;
    return this.innings.add(outcome, this.rules);
  }

  /** Nobody is ever out in practice, but it is noticed. */
  private count(outcome: Outcome): Tally {
    const tally = this.innings.add({ ...outcome, out: null, who: null }, this.rules);
    this.streak = outcome.out ? 0 : this.streak + outcome.runs;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    return { ...tally, out: outcome.out };
  }

  /** The other captain has just moved somebody to where the ball keeps going. */
  get noticed(): boolean {
    return this.usBatting && this.bowling.watch.moved;
  }

  /** The other side's turn. False when there is a result. */
  changeOver(): boolean {
    const { innings, before } = this;
    const { mode } = this.options;
    if (mode === 'chase' || (before && innings.runs !== before.runs)) return false;
    const level = !!before;
    // Whoever batted second goes first in a decider: one ball each.
    if (!level) this.usBatting = !this.usBatting;
    const names = this.batting.map(({ name }) => name);
    const decider = level || innings.limit === 1;
    this.before = level ? null : innings;
    this.innings = new Innings({ names, limit: decider ? 1 : OVERS * OVER, target: level ? null : innings.runs + 1 });
    this.recent = [];
    this.bowling = new Bowling(this.side, this.rules, this.roll, this.weather.wet);
    return true;
  }

  /** Is this the one ball that settles a tie? */
  get decider(): boolean {
    return this.innings.limit === 1;
  }

  get won(): boolean {
    if (this.options.mode === 'chase') return this.innings.won;
    return !!this.before && (this.usBatting ? this.innings.runs > this.before.runs : this.before.runs > this.innings.runs);
  }

  /** 'by 7 runs', from the winner's side. */
  get by(): string {
    if (this.options.mode === 'chase') return this.innings.won ? `with ${plural(this.innings.left, 'ball')} to spare` : `short by ${plural(this.innings.need, 'run')}`;
    return margin(this.before!, this.innings);
  }
}
