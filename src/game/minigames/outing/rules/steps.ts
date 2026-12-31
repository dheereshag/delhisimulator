export type Step = 'up' | 'down' | 'left' | 'right';
export const STEPS: readonly Step[] = ['left', 'right', 'up', 'down'];
const ROUNDS = [3, 4, 4, 5, 6] as const;
const TEMPO = [0.62, 0.6, 0.55, 0.52, 0.48] as const;
/** Seconds either side of the beat, as shares of it. */
const LOOSE = 0.42;
const REST = 2;
export type StepEvent = { type: 'show' | 'turn' | 'missed' | 'round'; index: number };

/** They dance it once. Then everybody looks at him. */
export class Steps {
  private readonly roll: () => number;
  round = 0;
  phase: 'show' | 'answer' = 'show';
  figure: Step[] = [];
  readonly given: (boolean | null)[] = [];
  right = 0;
  asked = 0;
  private beats = 0;
  private last = -1;

  constructor(roll: () => number) {
    this.roll = roll;
    this.compose();
  }

  get beat(): number {
    return TEMPO[Math.min(this.round, TEMPO.length - 1)];
  }

  /** Which beat of the figure it is, and how far into it. Negative while they are getting ready. */
  get now(): number {
    return this.beats - REST;
  }

  private compose(): void {
    const steps: Step[] = [];
    while (steps.length < ROUNDS[this.round]) {
      const step = STEPS[Math.floor(this.roll() * STEPS.length)];
      if (step !== steps.at(-1) || this.roll() < 0.3) steps.push(step);
    }
    this.figure = steps;
    this.given.splice(0, this.given.length, ...steps.map(() => null));
    this.beats = 0;
    this.last = -1;
  }

  step(dt: number): StepEvent[] {
    if (this.over) return [];
    this.beats += dt / this.beat;
    return this.phase === 'show' ? this.show() : this.wait();
  }

  private show(): StepEvent[] {
    const index = Math.floor(this.now);
    if (this.now >= this.figure.length) {
      this.phase = 'answer';
      this.beats = 0;
      return [{ type: 'turn', index: 0 }];
    }
    if (index === this.last || index < 0) return [];
    this.last = index;
    return [{ type: 'show', index }];
  }

  private wait(): StepEvent[] {
    const late = this.given.findIndex((given, i) => given === null && this.now > i + LOOSE);
    const events: StepEvent[] = [];
    if (late >= 0) {
      this.given[late] = false;
      this.asked++;
      events.push({ type: 'missed', index: late });
    }
    if (this.now < this.figure.length + 0.3 || this.given.includes(null)) return events;
    this.round++;
    this.phase = 'show';
    if (!this.over) this.compose();
    return [...events, { type: 'round', index: this.round }];
  }

  /** Null when it was nobody’s beat. */
  dance(step: Step): boolean | null {
    if (this.phase !== 'answer' || this.over) return null;
    const index = this.given.findIndex((given, i) => given === null && Math.abs(this.now - i) <= LOOSE);
    if (index < 0) return null;
    const good = this.figure[index] === step;
    this.given[index] = good;
    this.asked++;
    if (good) this.right++;
    return good;
  }

  get over(): boolean {
    return this.round >= ROUNDS.length;
  }

  get quality(): number {
    return this.right / ROUNDS.reduce((sum, count) => sum + count, 0);
  }
}
