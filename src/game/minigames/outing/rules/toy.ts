export const SHOTS = 5;
export const FIELD = 400;
export type ToyEvent = 'snap' | 'launch' | 'caught' | 'lost' | 'end';

const PULLS = 0.95;
/** Past this the rubber band wins. */
const TOO_FAR = 1.12;
const TOP = 176;
const HANDS = 14;
const FALLS = 34;
const RUNS = 92;
const REACH = 13;

/** A light on a rubber band. Up is easy. */
export class Toy {
  private readonly roll: () => number;
  phase: 'ready' | 'pull' | 'fly' | 'rest' = 'ready';
  pull = 0;
  /** Of the toy, and of the man under it. */
  x = FIELD / 2;
  height = HANDS;
  man = FIELD / 2;
  wind = 0;
  shots = 0;
  caught = 0;
  highest = 0;
  private rising = 0;
  private drift = 0;
  private sway = 0;
  private wait = 0;
  private sum = 0;

  constructor(roll: () => number) {
    this.roll = roll;
    this.breeze();
  }

  private breeze(): void {
    this.wind = Math.round((this.roll() * 2 - 1) * (14 + this.shots * 5));
  }

  step(dt: number, hold: boolean, run: number): ToyEvent[] {
    if (this.phase !== 'pull' && this.phase !== 'rest') this.man = Math.max(12, Math.min(FIELD - 12, this.man + run * RUNS * dt));
    if (this.phase === 'fly') return this.fly(dt);
    if (this.phase === 'rest') return this.rest(dt);
    this.x = this.man;
    this.height = HANDS;
    if (hold && this.phase === 'ready') this.phase = 'pull';
    if (this.phase !== 'pull') return [];
    if (hold) {
      this.pull += dt * PULLS;
      return this.pull > TOO_FAR ? this.down('snap') : [];
    }
    return this.launch();
  }

  private launch(): ToyEvent[] {
    if (this.pull < 0.15) {
      this.phase = 'ready';
      this.pull = 0;
      return [];
    }
    this.phase = 'fly';
    this.rising = HANDS + this.pull * TOP;
    this.drift = this.wind;
    this.sway = this.roll() * 6;
    this.highest = Math.max(this.highest, Math.round(this.rising / 6));
    return ['launch'];
  }

  private fly(dt: number): ToyEvent[] {
    if (this.rising) {
      this.height += Math.max(26, (this.rising - this.height) * 5) * dt;
      if (this.height >= this.rising) this.rising = 0;
      return [];
    }
    this.sway += dt * 2.6;
    this.height -= FALLS * dt;
    this.x = Math.max(8, Math.min(FIELD - 8, this.x + (this.drift + Math.sin(this.sway) * 34) * dt));
    if (this.height > HANDS + 6) return [];
    if (Math.abs(this.x - this.man) > REACH) return this.height > 2 ? [] : this.down('lost');
    this.caught++;
    this.sum += 0.45 + 0.55 * Math.min(1, this.pull);
    return this.down('caught');
  }

  private down(event: ToyEvent): ToyEvent[] {
    this.shots++;
    this.phase = 'rest';
    this.wait = 0.9;
    return [event];
  }

  private rest(dt: number): ToyEvent[] {
    if ((this.wait -= dt) > 0) return [];
    if (this.over) return ['end'];
    this.phase = 'ready';
    this.pull = 0;
    this.breeze();
    return [];
  }

  get over(): boolean {
    return this.shots >= SHOTS;
  }

  get quality(): number {
    return Math.min(1, this.sum / (SHOTS * 0.9));
  }
}
