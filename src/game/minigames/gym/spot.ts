import { bump, clamp, Drill, ease, type Hands } from './drill.ts';

/** Somebody else's squat, and two hands that should not be noticed. */
export class Spot extends Drill {
  depth = 0;
  /** How much of the bar is on his hands. */
  help = 0;
  fold = 0;
  private speed = 0;
  private goingUp = false;
  private wait = 1.2;
  private stuck = 0;
  private carried = 0;
  private hurt = 0;
  private stickAt = 0.6;

  protected move(dt: number, { held }: Hands): void {
    this.help = ease(this.help, held.has('up') ? 1 : 0, 7, dt);
    this.wait -= dt;
    if (this.wait <= 0) this.goingUp ? this.rise(dt) : this.sink(dt);
    this.breath = this.goingUp ? 0.95 : 0.6;
    this.strainNow = clamp(0.35 + 0.4 * this.depth + 0.2 * this.stuck);
  }

  private sink(dt: number): void {
    this.speed = ease(this.speed, 0.75, 4, dt);
    this.depth = Math.min(1.05, this.depth + this.speed * dt);
    if (this.help > 0.5) this.carried += dt;
    if (this.depth < 1.05) return;
    [this.goingUp, this.wait, this.speed, this.stickAt] = [true, 0.25, 0, 0.4 + 0.4 * this.setup.roll()];
  }

  private rise(dt: number): void {
    const heavy = 0.92 + 0.09 * this.reps;
    const power = 0.95 - heavy * bump(this.depth, this.stickAt, 0.24) + 0.95 * this.help;
    this.speed = ease(this.speed, power, 5, dt);
    this.depth -= this.speed * dt;
    const stalled = this.speed < 0.08;
    this.stuck = stalled ? this.stuck + dt : 0;
    this.fold = ease(this.fold, clamp(this.stuck / 3), 4, dt);
    this.hurt = Math.max(this.hurt, this.stuck);
    if (!stalled && this.help > 0.5 && this.speed > 0.9) this.carried += dt;
    if (this.stuck > 2.6) this.drop();
    else if (this.depth <= 0) this.stand();
  }

  /** The pins are there so that this is only loud. */
  private drop(): void {
    this.beat('clang', 1, 'On the pins. Loud, and nothing else');
    this.marks.push(0);
    this.reset();
  }

  private stand(): void {
    const mark = 1.1 - 0.9 * this.carried - 0.18 * Math.max(0, this.hurt - 0.5);
    if (this.carried > 0.6) this.beat('tick', 0.5, 'Was that me?');
    this.reset();
    this.rep(mark);
  }

  private reset(): void {
    [this.depth, this.speed, this.goingUp, this.wait, this.stuck, this.carried, this.hurt, this.fold] = [0, 0, false, 0.7, 0, 0, 0, 0];
  }

  hint(): string {
    if (this.stuck > 0.15) return 'Now. Hold ↑, only until it moves';
    return this.help > 0.5 && this.speed > 0.6 ? 'Let go. He must do it himself' : 'Hands near the bar, not on it';
  }
}
