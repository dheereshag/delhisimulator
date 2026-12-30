import { between, clamp, type Roll } from './shared.ts';

const TIME = 34;
/** Where the string is tight enough to climb and not yet singing. */
export const HAPPY = [0.4, 0.72] as const;
export type KiteEvent = 'gust' | 'lull' | 'snap';

/** She steers. He has the reel: hold it and the string tightens, let go and it runs. */
export class Kite {
  time = 0;
  pull = 0.5;
  height = 0.15;
  wind = 0;
  snaps = 0;
  /** Seconds during which there is no kite. */
  gone = 0;
  private speed = 0;
  private change = 2.5;
  private strain = 0;
  private sum = 0;
  private readonly roll: Roll;

  constructor(roll: Roll) { this.roll = roll; }

  step(dt: number, held: boolean): KiteEvent | null {
    if (this.over) return null;
    this.time += dt;
    this.sum += this.height * dt;
    if (this.gone > 0) {
      this.gone -= dt;
      if (this.gone <= 0) Object.assign(this, { pull: 0.5, speed: 0, height: 0.15, wind: 0 });
      return null;
    }
    const event = this.weather(dt);
    this.speed += ((held ? 0.62 : -0.58) + this.wind - this.speed) * Math.min(1, dt * 2.6);
    this.pull = clamp(this.pull + this.speed * dt);
    const good = this.pull >= HAPPY[0] && this.pull <= HAPPY[1];
    this.height = clamp(this.height + (good ? 0.11 : this.pull < HAPPY[0] ? -0.13 : -0.02) * dt);
    this.strain = this.pull > 0.92 ? this.strain + dt : Math.max(0, this.strain - dt);
    if (this.strain < 1) return event;
    Object.assign(this, { strain: 0, gone: 2.2, height: 0 });
    this.snaps++;
    return 'snap';
  }

  private weather(dt: number): KiteEvent | null {
    this.change -= dt;
    if (this.change > 0) return null;
    this.change = between(this.roll, 1.8, 3.4);
    this.wind = between(this.roll, -0.32, 0.36);
    return this.wind > 0.16 ? 'gust' : this.wind < -0.16 ? 'lull' : null;
  }

  get over(): boolean { return this.time >= TIME; }
  /** How high it flew over the whole afternoon, for somebody who holds it well. */
  get quality(): number { return clamp(this.sum / TIME / 0.68 - this.snaps * 0.05); }
}
