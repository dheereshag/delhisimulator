const KETTLE = 10;
const BREW = 8.5;
const RISE = 2.7;
/** Foam must stand this high before the chai is worth lifting, and this high for people to talk about it. */
const READY = 0.3;
const LATE = 0.72;
const POT = 6;
/** Cups that taste of a pan caught at the rim. */
const FRESH = 6;
const MESS = 3;

export type Lift = 'early' | 'caught' | 'rim';

/** One pan that wants to boil over, and the kettle it fills. */
export class Stove {
  cups = 8;
  /** Cups left of the good batch. */
  fresh = 0;
  private readonly brew: number;
  private time = 0;

  constructor(speed = 1) {
    this.brew = BREW / speed;
  }

  static readonly KETTLE = KETTLE;

  /** How far the pan has got: 0 cold, 1 about to rise. */
  get heat(): number {
    return Math.max(0, Math.min(1, this.time / this.brew));
  }

  /** How high the foam stands: 1 is over the rim. */
  get foam(): number {
    return Math.max(0, (this.time - this.brew) / RISE);
  }

  /** True when it has just boiled over. */
  step(dt: number): boolean {
    this.time += dt;
    if (this.foam < 1) return false;
    this.time = -MESS;
    return true;
  }

  lift(): Lift {
    const { foam } = this;
    if (foam < READY) return 'early';
    this.time = 0;
    this.cups = Math.min(KETTLE, this.cups + POT);
    if (foam < LATE) return 'caught';
    this.fresh = FRESH;
    return 'rim';
  }

  /** Takes tea from the kettle. False when it is dry. */
  pour(cups: number): boolean {
    if (this.cups <= 0) return false;
    this.cups = Math.max(0, this.cups - cups);
    return true;
  }
}
