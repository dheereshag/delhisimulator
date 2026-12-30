import { between, clamp, type Roll } from './shared.ts';

export const LENGTH = 1500;
const [FASTEST, PULL, BRAKE, DRAG] = [92, 34, 46, 11];
/** Any change of speed quicker than this reaches the cups. */
const GENTLE = 24;
/** Above this a bump does. */
const BUMP_SPEED = 50;
const [TIME, GIVES_UP] = [38, 80];
/** Something in the road that has to be waited for. */
export interface Cow { at: number; patience: number }
export type RideEvent = 'bump' | 'splash' | 'cow' | 'clear';

/** Two paper cups on the back of a scooter. The speed is easy; it is the changing of it. */
export class Ride {
  at = 0;
  speed = 0;
  tea = 1;
  /** How far the tea leans in the cups, -1 to 1. */
  slosh = 0;
  time = 0;
  readonly bumps: number[] = [];
  readonly cow: Cow;
  private push = 0;
  private over_ = 0;

  constructor(roll: Roll) {
    for (let at = 240; at < LENGTH - 120; at += between(roll, 170, 290)) this.bumps.push(Math.round(at));
    this.cow = { at: this.bumps[2] + 90, patience: 2.4 };
  }

  get arrived(): boolean { return this.at >= LENGTH || this.cold; }
  /** Somebody who never sets off has cold tea in the end. */
  get cold(): boolean { return this.time > GIVES_UP; }
  get cowGone(): boolean { return this.cow.patience <= 0; }

  step(dt: number, gas: boolean, brake: boolean): RideEvent[] {
    if (this.arrived) return [];
    const events: RideEvent[] = [];
    this.time += dt;
    const wanted = (gas ? PULL * (1 - this.speed / FASTEST) : 0) - (brake ? BRAKE : 0) - DRAG;
    // The throttle takes a moment, so tapping it is smoother than holding it.
    this.push += (wanted - this.push) * Math.min(1, dt * 3.2);
    const before = this.speed;
    this.speed = clamp(this.speed + this.push * dt, 0, FASTEST);
    if (this.speed === 0) this.push = Math.max(0, this.push);
    this.cross(this.speed * dt, events);
    this.spill(dt, (this.speed - before) / dt, events);
    return events;
  }

  private cross(far: number, events: RideEvent[]): void {
    const { cow } = this;
    const next = this.at + far;
    for (const bump of this.bumps) if (this.at < bump && next >= bump) {
      this.over_ = Math.max(0, (this.speed - BUMP_SPEED) / 40);
      events.push('bump');
      if (this.over_ > 0.1) events.push('splash');
    }
    if (!this.cowGone && next > cow.at - 34) {
      if (this.speed > 30) { this.over_ = 0.9; events.push('cow', 'splash'); }
      this.speed = 0;
      this.push = 0;
      return;
    }
    this.at = next;
  }

  private spill(dt: number, change: number, events: RideEvent[]): void {
    if (this.cow.patience > 0 && this.at > this.cow.at - 60 && this.speed < 14) {
      this.cow.patience -= dt;
      if (this.cow.patience <= 0) events.push('clear');
    }
    this.slosh += (clamp(-change / 60, -1, 1) - this.slosh) * Math.min(1, dt * 6);
    this.tea = clamp(this.tea - Math.max(0, Math.abs(change) - GENTLE) * 0.0045 * dt - this.over_ * 0.22);
    this.over_ = 0;
  }

  /** Cold tea is also a kind of failure. */
  get quality(): number { return clamp(this.tea * 1.08 - Math.max(0, this.time - TIME) * 0.02); }
}
