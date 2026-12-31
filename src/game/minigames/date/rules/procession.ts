import { between, clamp, type Roll } from './shared.ts';

export const LENGTH = 620;
/** Pixels between the horse's nose and the last trombone: too near, comfortable, too far. The band waits before it is out of the picture. */
export const GAP = { bite: 10, near: 26, far: 74, lost: 104 } as const;
export type ParadeEvent = 'bite' | 'stop' | 'go' | 'lost';

/** The band goes when it likes and stops to dance. The horse has two speeds, and he has the reins. */
export class Procession {
  band = 50;
  at = 0;
  speed = 0;
  bites = 0;
  time = 0;
  marching = true;
  private left = 3;
  private good = 0;
  private sore = 0;
  private readonly roll: Roll;

  constructor(roll: Roll) { this.roll = roll; }

  get gap(): number { return this.band - this.at; }

  step(dt: number, go: boolean): ParadeEvent | null {
    if (this.over) return null;
    this.time += dt;
    this.left -= dt;
    this.sore = Math.max(0, this.sore - dt);
    let event: ParadeEvent | null = null;
    if (this.left <= 0) {
      this.marching = !this.marching;
      this.left = this.marching ? between(this.roll, 2, 4.2) : between(this.roll, 1.1, 2.4);
      event = this.marching ? 'go' : 'stop';
    }
    this.band += (this.marching ? 28 : 0) * dt;
    this.speed += ((go ? 44 : 0) - this.speed) * Math.min(1, dt * 2.4);
    this.at += this.speed * dt;
    if (this.gap > GAP.lost) this.at = this.band - GAP.lost;
    if (this.gap >= GAP.near && this.gap <= GAP.far) this.good += dt;
    if (this.gap > GAP.bite || this.sore) return event;
    Object.assign(this, { sore: 1.5, speed: 0, at: this.band - GAP.bite - 12 });
    this.bites++;
    return 'bite';
  }

  get over(): boolean { return this.band >= LENGTH; }
  get quality(): number { return clamp(this.good / Math.max(1, this.time) * 1.15 - this.bites * 0.07); }
}
