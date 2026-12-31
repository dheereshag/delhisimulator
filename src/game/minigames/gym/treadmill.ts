import { clamp, Drill, ease, spent, type Hands } from './drill.ts';

const RUN = 27;
const STRIDE = 0.12;

/** Left, right, left, right, at the speed of the belt and not of the television. */
export class Treadmill extends Drill {
  /** -1 is the end of the belt, 1 is the handrail. */
  at = 0;
  /** Turns of his legs, two footfalls each. */
  stride = 0;
  belt = 0;
  foot: 'left' | 'right' = 'right';
  /** What the belt has done, for its stripes. */
  rolled = 0;
  private since = 0.5;
  private slips = 0;

  /** Seconds between footfalls that keep him where he is. */
  get beatLength(): number {
    return (0.6 - 0.02 * this.setup.load) / clamp(this.belt, 0.55, 1.2);
  }

  protected move(dt: number, { pressed }: Hands): void {
    this.since += dt;
    const surge = this.time > 9 && this.time < 13 ? 1.13 : this.time > 18 && this.time < 22 ? 1.17 : 1;
    this.belt = ease(this.belt, this.time < 2.2 ? 0.6 : surge * (0.8 + 0.2 * clamp(this.time / 12)), 1.6, dt);
    for (const key of pressed) if (key === 'left' || key === 'right') this.fall(key);
    if (this.time > 1.6) this.at -= STRIDE / this.beatLength * dt;
    this.stride = ease(this.stride, this.strides / 2, 13, dt);
    this.rolled += this.belt * this.setup.load * dt * 9;
    if (this.at < -1) this.end('The belt won');
    if (this.at > 1) this.bump();
    this.breath = 0.5 + 0.5 * Math.sin(this.time * (3 + 4 * this.strainNow));
    this.strainNow = clamp(this.setup.strain * (0.3 + 0.6 * this.time / RUN) + 0.25 * Math.max(0, -this.at));
    if (this.time >= RUN) this.end();
  }

  private strides = 0;

  private fall(key: 'left' | 'right'): void {
    if (key === this.foot && this.strides) {
      this.at -= 0.14;
      this.marks.push(0.1);
      return this.beat('trip', 0.4);
    }
    this.foot = key;
    this.strides++;
    // Tired legs take shorter steps, and the belt does not.
    this.at += STRIDE * (1 - spent(this.setup, this.time / RUN));
    if (this.strides > 2) this.marks.push(clamp(1.12 - 1.5 * Math.abs(this.since - this.beatLength) / this.beatLength - 0.35 * Math.max(0, Math.abs(this.at) - 0.55)));
    this.since = 0;
    this.reps++;
    this.beat('step', 0.5);
  }

  private bump(): void {
    this.at = 0.82;
    this.marks.push(0.2);
    if (this.slips++ % 3 === 0) this.beat('clang', 0.25, 'There is nothing in front');
  }

  /** The share of the run he stayed on for. Strides are only counted. */
  override get share(): number {
    return clamp(this.time / RUN);
  }

  hint(): string {
    if (!this.strides) return 'One foot after the other: ← → ← →';
    return this.at < -0.45 ? 'You are drifting back. Quicker: ← → ← →' : this.at > 0.6 ? 'Slower. The rail is not a finishing line' : 'Stay in the middle of the belt';
  }
}
