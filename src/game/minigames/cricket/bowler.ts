import { astray, DELIVERIES, LENGTHS, type Delivery, type DeliveryId, type LengthId } from './delivery.ts';
import type { Flat } from './field.ts';
import { FIELDS, newFielder, type Fielder } from './fielding.ts';
import type { Agreed } from './rules.ts';
import { OVER } from './score.ts';
import type { Attack, Side, Trick } from './teams.ts';
import { Watch } from './watch.ts';

export type Roll = () => number;

/** The run to the wicket. It gives something away, for whoever is watching. */
export interface RunUp {
  seconds: number;
  /** Metres behind the bowling crease. */
  from: number;
  /** The band has left out a beat: the slower ball is coming. */
  missedBeat: boolean;
}

export interface Planned { delivery: Delivery; runUp: RunUp }

const SLOW: readonly DeliveryId[] = ['offbreak', 'legbreak', 'moon'];

/** Spinners stroll in from close by. The slower ball comes from as far away as the quick one, which is the point of it. */
export function runUpFor(kind: DeliveryId, missedBeat = false): RunUp {
  return SLOW.includes(kind) ? { seconds: 1.15, from: 4.2, missedBeat } : { seconds: 1.35, from: 9, missedBeat };
}

export function pick<T extends string>(weights: Partial<Record<T, number>>, roll: Roll): T {
  const entries = Object.entries(weights) as [T, number][];
  let left = roll() * entries.reduce((sum, [, weight]) => sum + weight, 0);
  return (entries.find(([, weight]) => (left -= weight) < 0) ?? entries[0])[0];
}

const USUAL: Partial<Record<LengthId, number>> = { yorker: 1.2, full: 3, good: 4, short: 1.8 };
const AT_THE_TOES: Partial<Record<LengthId, number>> = { yorker: 5, full: 3, good: 1, short: 0.6 };
/** The turn has to have somewhere to go. */
const STARTS: Partial<Record<DeliveryId, number>> = { offbreak: -0.35, legbreak: 0.6, outswing: -0.1, inswing: 0.3 };

/** Pitched further away than this, in metres, a slow ball bounces twice. Water brings that nearer. */
const LONGEST = 7.4;

/** How often he has to be hit to the same place before he does something about it. Children have other things on their minds. */
const PATIENCE: Partial<Record<Trick, number>> = { moon: 3, plan: 1 };

/** Decides what the other side bowls, one ball after the other. */
export class Bowling {
  private readonly side: Side;
  private readonly rules: Agreed;
  private readonly roll: Roll;
  private last: Delivery | null = null;
  readonly watch: Watch;
  private readonly longest: number;

  /** `wet` is how much water lies about, from 0 to 1. */
  constructor(side: Side, rules: Agreed, roll: Roll, wet: number) {
    this.side = side;
    this.longest = LONGEST - 2.5 * wet;
    this.rules = rules;
    this.roll = roll;
    this.watch = new Watch(PATIENCE[side.trick] ?? 2);
  }

  attack(ball: number): Attack {
    return this.side.attack[Math.floor(ball / OVER) % 2];
  }

  next(ball: number): Planned {
    const attack = this.attack(ball);
    const wanted = this.wanted(attack, ball);
    const missed = this.side.trick === 'beat' && this.roll() < 0.35;
    if (missed) Object.assign(wanted, { kind: 'slower' });
    this.last = wanted;
    const error = Math.max(0, this.roll() * 1.15 - attack.control) * 0.9;
    const bowled = astray(wanted, error, this.roll() < 0.4 ? -1 : 1, this.roll() < 0.5 ? -1 : 1);
    if (DELIVERIES[bowled.kind].speed < 13) bowled.length = Math.min(bowled.length, this.longest);
    return { delivery: bowled, runUp: runUpFor(bowled.kind, missed) };
  }

  private wanted(attack: Attack, ball: number): Delivery {
    const { trick } = this.side;
    if (trick === 'syllabus' && this.last && ball % 4) return ball % 4 === 3 ? this.surprise(attack) : { ...this.last };
    if (trick === 'moon' && ball % 3 === 2) return { kind: 'moon', line: 0.1, length: 2.6, pace: 1 };
    let kind = pick(attack.kinds, this.roll);
    if (trick === 'plan' && kind === this.last?.kind) kind = pick(attack.kinds, this.roll);
    const length = LENGTHS[pick(trick === 'order' ? AT_THE_TOES : USUAL, this.roll)];
    return { kind, length, line: this.line(kind), pace: attack.pace };
  }

  /** Off stump, mostly, unless there is a side on which nothing counts. */
  private line(kind: DeliveryId): number {
    const drift = (this.roll() - 0.4) * 0.5 + (this.rules.has('leg') ? -0.12 : 0);
    return drift + (STARTS[kind] ?? 0);
  }

  private surprise(attack: Attack): Delivery {
    const others = (Object.keys(DELIVERIES) as DeliveryId[]).filter(kind => kind !== this.last!.kind && kind !== 'moon');
    const kind = others[Math.floor(this.roll() * others.length)];
    return { kind, length: this.last!.length > 4 ? LENGTHS.yorker : LENGTHS.short, line: this.line(kind), pace: attack.pace };
  }

  /** The people in the field for the next ball, with the bowler last. */
  fielders(ball: number): Fielder[] {
    const { side } = this;
    const spots = this.watch.place(FIELDS[side.field].map(([x, z]) => ({ x, z })));
    if (side.trick === 'order' && ball >= OVER) spots.splice(1, 1);
    return [...spots.map((spot, id) => newFielder(id, spot, side.skill)), newFielder(spots.length, FOLLOW_THROUGH, side.skill)];
  }
}

/** Where a bowler ends up after letting go. */
export const FOLLOW_THROUGH: Flat = { x: 0.2, z: 12.4 };
