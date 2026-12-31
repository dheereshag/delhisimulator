import { bump, clamp, Drill, ease, type Hands } from './drill.ts';

/** The way back up, in seconds, that a trainer nods at. */
export const SLOW = 1.5;

/** Longer than this and he is only hanging there. */
const HANGING = 2.7;

/** Everybody can pull it down. The exercise is letting go. */
export class Cable extends Drill {
  /** 0 with the arms up, 1 with the bar under his chin. */
  pull = 0;
  /** Seconds the stack has been on its way back. */
  since = 0;
  /** Seconds the last one took, for the chalk. */
  last = 0;
  phase: 'down' | 'back' = 'down';
  private speed = 0;
  private stuck = 0;

  protected move(dt: number, { held }: Hands): void {
    const pulls = held.has('down');
    const { strain } = this.setup;
    // On the way back the same key is only a brake.
    const power = this.phase === 'back' ? -0.2 : 1.7 - strain * (0.8 + 0.4 * bump(this.pull, 0.75, 0.35)) - this.tired;
    this.speed = ease(this.speed, pulls ? power : -(1.4 + 0.9 * strain), pulls ? 5 : 2.2, dt);
    this.pull = Math.min(1, this.pull + this.speed * dt);
    if (this.phase === 'down') this.goDown(dt, pulls);
    else this.goBack(dt);
    this.breath = ease(this.breath, this.phase === 'down' ? 0.15 : 0.95, 2.4, dt);
    this.strainNow = clamp(strain * (0.4 + 0.45 * this.pull) + this.tired + 0.15 * this.stuck);
  }

  private goDown(dt: number, pulls: boolean): void {
    if (this.pull <= 0) this.rest();
    this.stuck = pulls && this.speed < 0.05 && this.pull > 0.05 ? this.stuck + dt : 0;
    if (this.stuck > 2.4) this.end('That one stays up there');
    if (this.pull < 0.97) return;
    this.phase = 'back';
    this.since = 0;
    this.beat('tick', 0.6);
  }

  private goBack(dt: number): void {
    this.since += dt;
    if (this.pull > 0) return;
    const hard = clamp((-this.speed - 0.7) / 1.2);
    this.last = this.since;
    this.beat(hard > 0.25 ? 'clang' : 'thud', hard > 0.25 ? 0.4 + 0.6 * hard : 0.15);
    this.phase = 'down';
    this.rest();
    this.rep(clamp(this.last / (SLOW * (this.setup.coach ? 0.85 : 1))) * 1.05 - 0.5 * hard - 0.4 * clamp(this.last - HANGING));
  }

  private rest(): void {
    this.pull = 0;
    this.speed = Math.max(0, this.speed);
  }

  hint(): string {
    return this.phase === 'down' ? 'Hold ↓ and pull it to your chin' : 'Now let it up slowly. Tap ↓ to hold it back';
  }
}
