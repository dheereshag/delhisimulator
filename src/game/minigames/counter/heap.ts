/** Seconds of pulling before the file is out, for somebody who never has to stop. */
const PULLS = 7;
export const FILES = 13;
/** His is the third from the bottom. */
export const HIS = 2;

export type HeapEvent = 'creak' | 'fell' | 'out';

/** Eleven years of other people on top of one brown folder. */
export class Heap {
  /** -1 to 1, and at either end it is a floor. */
  lean = 0.06;
  pull = 0;
  falls = 0;
  out = false;
  /** Seconds in which everybody looks at the floor. */
  pause = 0;
  private speed = 0;
  private creak = 0;

  private readonly roll: () => number;

  constructor(roll: () => number) {
    this.roll = roll;
  }

  step(dt: number, push: number, pulling: boolean): HeapEvent[] {
    if (this.out) return [];
    if (this.pause > 0) {
      this.pause -= dt;
      return [];
    }
    // Eleven years it has stood like this. It only starts to lean once somebody touches it.
    if (!this.pull && !pulling) return [];
    const events: HeapEvent[] = [];
    this.speed += (this.lean * 2.6 + push * 3.6) * dt;
    if (pulling) {
      this.pull = Math.min(1, this.pull + dt / PULLS);
      this.creak -= dt;
      if (this.creak <= 0) {
        this.creak = 0.45 + this.roll() * 0.5;
        this.speed += (this.roll() < 0.5 ? -1 : 1) * (0.28 + 0.4 * this.pull + this.roll() * 0.25);
        events.push('creak');
      }
    }
    this.speed *= Math.exp(-1.5 * dt);
    this.lean += this.speed * dt;
    if (Math.abs(this.lean) >= 1) return [...events, this.fall()];
    if (this.pull >= 1) {
      this.out = true;
      events.push('out');
    }
    return events;
  }

  /** On the floor they are at least in alphabetical order for nobody. He keeps half of what he had pulled. */
  private fall(): HeapEvent {
    this.falls++;
    this.lean = this.speed = 0;
    this.pull = Math.min(0.9, this.pull * 0.5 + 0.2 * this.falls);
    this.pause = 1.8;
    return 'fell';
  }
}
