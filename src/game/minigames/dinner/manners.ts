import { COURSES, SERVED, SPOONS, type Course } from './table.ts';

/** Seconds before the second hint, and before the whole table has noticed. */
export const SECOND = 4.5;
export const PATIENCE = 11;
export const POISE = 3;
/** The swing between two remarks, and how much of it is a good moment to eat. */
const PACE = 1.15;
export const QUIET = 0.22;

export type Phase = 'choose' | 'eat' | 'after' | 'over';
export type Verdict = 'perfect' | 'good' | 'copied' | 'wrong' | 'late';
export type Bite = 'neat' | 'heard';

/** Six courses, eleven spoons, three chances to be looked at. */
export class Manners {
  readonly courses: readonly Course[];
  /** What the lady opposite reaches for. She knows eight courses out of ten, and copies him for the others. */
  readonly neighbour: readonly (number | null)[];
  phase: Phase = 'choose';
  at = 0;
  hand = 5;
  clock = 0;
  poise = POISE;
  score = 0;
  last: Verdict | null = null;
  bite: Bite | null = null;
  tasted = 0;

  constructor(roll: () => number) {
    const deck = COURSES.map(course => ({ course, order: roll() })).sort((a, b) => a.order - b.order);
    this.courses = deck.slice(0, SERVED).map(({ course }) => course);
    this.neighbour = this.courses.map(({ spoon }) => {
      const mood = roll();
      return mood < 0.55 ? spoon : mood < 0.8 ? null : (spoon + 3) % SPOONS.length;
    });
  }

  get course(): Course { return this.courses[this.at]; }
  get won(): boolean { return this.phase === 'over' && this.poise > 0; }

  /** -1 to 1. Nobody hears a spoon at 0, because everybody is laughing. */
  get chatter(): number { return Math.sin(this.clock * Math.PI * PACE * (1 + this.at * 0.09)); }

  /** She lifts her hand once she is sure, and holds it still if she is waiting for him. */
  get herHand(): number | null {
    return this.phase === 'choose' && this.clock > 2.4 ? this.neighbour[this.at] : null;
  }

  move(way: -1 | 1): boolean {
    if (this.phase !== 'choose') return false;
    this.hand = (this.hand + way + SPOONS.length) % SPOONS.length;
    return true;
  }

  press(): void {
    if (this.phase === 'choose') this.choose();
    else if (this.phase === 'eat') this.eat();
  }

  private choose(): void {
    const right = this.hand === this.course.spoon;
    const copying = this.herHand === this.hand;
    this.last = !right ? 'wrong' : copying ? 'copied' : this.clock < SECOND ? 'perfect' : 'good';
    this.score += { perfect: 3, good: 2, copied: 1, wrong: 0, late: 0 }[this.last];
    if (!right) this.poise--;
    this.enter(this.poise > 0 ? 'eat' : 'after');
  }

  private eat(): void {
    this.bite = Math.abs(this.chatter) < QUIET ? 'neat' : 'heard';
    if (this.bite === 'neat') this.score++;
    this.tasted++;
    this.enter('after');
  }

  private enter(phase: Phase): void {
    this.phase = phase;
    this.clock = 0;
  }

  /** Returns true when something new begins. */
  step(dt: number): boolean {
    this.clock += dt;
    if (this.phase === 'choose' && this.clock > PATIENCE) {
      [this.last, this.bite] = ['late', null];
      this.poise--;
      this.enter('after');
      return true;
    }
    if (this.phase !== 'after' || this.clock < 1.9) return false;
    if (this.poise <= 0 || this.at + 1 >= this.courses.length) this.enter('over');
    else {
      this.at++;
      this.bite = null;
      this.enter('choose');
    }
    return true;
  }
}

/** The most that six courses can bring. */
export const BEST = SERVED * 4;
