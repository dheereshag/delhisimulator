export type Key = 'left' | 'right' | 'up' | 'down' | 'space' | 'help';

export interface Hands { held: ReadonlySet<Key>; pressed: readonly Key[] }

/** Something that happened, for the ears, the camera and whoever is counting. */
export interface Beat {
  type: 'rep' | 'half' | 'clang' | 'thud' | 'step' | 'spot' | 'bell' | 'whip' | 'trip' | 'buzz' | 'tick' | 'breath' | 'jerk' | 'hill' | 'end';
  /** 0 to 1: how hard, or for a rep how clean. */
  force: number;
  words?: string;
}

export interface Setup {
  load: number;
  /** The load as a share of the most he could manage. */
  strain: number;
  goal: number;
  /** An hour with a trainer makes everything a little steadier. */
  coach: boolean;
  /** Plates that say 20 and are not. -1 to 1, towards the heavier side. */
  wonky: number;
  roll: () => number;
}

export const clamp = (value: number, min = 0, max = 1): number => Math.max(min, Math.min(max, value));
/** Moves a value towards another one, the same at any frame rate. */
export const ease = (value: number, to: number, rate: number, dt: number): number => value + (to - value) * (1 - Math.exp(-rate * dt));
export const bump = (x: number, middle: number, width: number): number => Math.max(0, 1 - ((x - middle) / width) ** 2);

/** One set at one station: physics and judgement, and nothing that draws. */
export abstract class Drill {
  time = 0;
  reps = 0;
  over = false;
  spotted = false;
  /** 0 fresh to 1 finished, for the face. */
  strainNow = 0;
  /** 0 empty to 1 full. */
  breath = 0.3;
  beats: Beat[] = [];
  readonly setup: Setup;
  /** How clean each one was, for whoever is making the strokes on the board. */
  readonly strokes: number[] = [];
  protected readonly marks: number[] = [];
  /** Longest it can take, in seconds. */
  protected readonly limit: number = 48;

  constructor(setup: Setup) {
    this.setup = setup;
  }

  step(dt: number, hands: Hands): void {
    if (this.over) return;
    this.time += dt;
    this.move(dt, hands);
    if (this.time > this.limit) this.end('Time');
  }

  protected abstract move(dt: number, hands: Hands): void;
  /** What to do next, in one line. */
  abstract hint(): string;

  /** How it was done so far. Nothing at all is not good form. */
  get form(): number {
    return this.marks.length ? this.marks.reduce((sum, mark) => sum + mark, 0) / this.marks.length : 0;
  }

  get share(): number {
    return clamp(this.reps / this.setup.goal);
  }

  protected beat(type: Beat['type'], force = 1, words?: string): void {
    this.beats.push({ type, force, words });
  }

  protected rep(mark: number): void {
    this.reps++;
    this.marks.push(clamp(mark));
    this.strokes.push(clamp(mark));
    this.beat('rep', clamp(mark));
    if (this.reps >= this.setup.goal) this.end();
  }

  protected end(words?: string): void {
    if (this.over) return;
    this.over = true;
    this.beat('end', this.share, words);
  }

  /** Arms and legs get heavier with every one. */
  protected get tired(): number {
    return 0.22 * this.setup.strain * this.reps / this.setup.goal;
  }
}

/** What is missing from his legs and lungs after so much of a set, 0 to 1, once it was more than he is ready for. */
export const spent = ({ strain }: Setup, share: number): number => clamp(Math.max(0, strain - 0.82) * share * 1.15);

/** A bar that would rather be level some other time. */
export class Balance {
  /** -1 to 1. Positive leans to the right. */
  at = 0;
  private speed = 0;
  private nextKick = 0.8;
  private sum = 0;
  private seconds = 0;
  private readonly setup: Setup;

  constructor(setup: Setup) {
    this.setup = setup;
  }

  step(dt: number, push: number, loose = 1): void {
    const { strain, coach, wonky, roll } = this.setup;
    const calm = coach ? 0.7 : 1;
    this.nextKick -= dt;
    if (this.nextKick <= 0) {
      this.nextKick = 0.7 + 0.8 * roll();
      this.speed += (roll() < 0.5 ? -1 : 1) * (0.35 + 0.5 * strain) * loose * calm * (0.6 + 0.6 * roll());
    }
    this.speed += (wonky * 0.5 * loose + this.at * 0.5 * loose * calm + push * 3.2) * dt;
    this.speed *= Math.exp(-2.1 * dt);
    this.at = clamp(this.at + this.speed * dt, -1, 1);
    if (Math.abs(this.at) === 1) this.speed = 0;
    this.sum += Math.abs(this.at) * dt;
    this.seconds += dt;
  }

  /** The average lean since the last time somebody asked. */
  take(): number {
    const mean = this.seconds ? this.sum / this.seconds : 0;
    this.sum = this.seconds = 0;
    return mean;
  }
}

/** Two hands under the bar, an inch away from it, for as long as they are not needed. */
export class Spotter {
  /** 0 is standing by and 1 is lifting. */
  at = 0;
  helped = 0;
  private stuck = 0;
  private helping = false;

  /** True in the moment his hands close on the bar. */
  step(dt: number, asked: boolean, stalled: boolean): boolean {
    this.stuck = stalled ? this.stuck + dt : 0;
    const starts = !this.helping && (asked || this.stuck > 2.4);
    if (starts) {
      this.helping = true;
      this.helped++;
    }
    this.at = ease(this.at, this.helping ? 1 : clamp(this.stuck / 3), 7, dt);
    return starts;
  }

  get lift(): number {
    return this.helping ? 0.75 : 0;
  }

  release(): void {
    this.helping = false;
    this.stuck = 0;
  }
}
