import { Balance, bump, clamp, Drill, ease, Spotter, type Hands } from './drill.ts';

const HELD = 6;

/** A breath, a line to reach, and the long way back up. */
export class Squat extends Drill {
  /** 0 standing, 1 on the line, a little more in the hole. */
  depth = 0;
  /** How far his back has given up. */
  fold = 0;
  readonly balance = new Balance(this.setup);
  readonly spotter = new Spotter();
  private speed = 0;
  private deepest = 0;
  private folded = 0;
  private holding = 0;

  protected move(dt: number, { held, pressed }: Hands): void {
    this.breathe(dt, held.has('space'));
    // The key is where he leans to, and not, as on the bench, the hand that pushes.
    this.balance.step(dt, Number(held.has('right')) - Number(held.has('left')), 0.55 + 0.45 * this.depth);
    const [up, down] = [held.has('up'), held.has('down')];
    this.speed = ease(this.speed, this.wanted(up, down), up ? 6 : 4, dt);
    const stalled = this.depth > 0.12 && this.speed > -0.06;
    if (this.spotter.step(dt, pressed.includes('help') && this.depth > 0.3, stalled && up)) this.beat('spot');
    this.depth += this.speed * dt;
    this.deepest = Math.max(this.deepest, this.depth);
    if (this.depth > 1.14) [this.depth, this.speed] = [1.14, 0];
    this.fold = ease(this.fold, this.depth > 0.3 ? clamp(0.75 - this.brace) * (0.5 + this.setup.strain) : 0, 5, dt);
    this.folded = Math.max(this.folded, this.fold);
    if (this.depth <= 0) this.stand();
    this.strainNow = clamp(this.setup.strain * (0.35 + 0.6 * this.depth) + (stalled && up ? 0.4 : 0) + this.tired);
  }

  /** The tightest hour of a man's life lasts four seconds. After that even air is heavy. */
  get brace(): number {
    return this.breath * (this.stale ? 0.5 : 1);
  }

  get stale(): boolean {
    return this.holding > HELD;
  }

  private breathe(dt: number, holds: boolean): void {
    this.holding = holds ? this.holding + dt : 0;
    const before = this.breath;
    this.breath = ease(this.breath, holds ? 1 : 0.05, holds ? 3.2 : 4.5, dt);
    if (before > 0.6 && this.breath <= 0.6) this.beat('breath');
  }

  private wanted(up: boolean, down: boolean): number {
    const { strain } = this.setup;
    const power = 1.3 + this.spotter.lift - strain * (0.66 + 0.42 * bump(this.depth, 0.62, 0.4)) - this.tired - 0.4 * (1 - this.brace) - 0.3 * Math.abs(this.balance.at);
    if (up) return -Math.min(1.5, power);
    return down ? 0.6 + 0.5 * strain : 0.09 * strain * Number(this.depth > 0);
  }

  private stand(): void {
    const deep = this.deepest;
    [this.depth, this.speed, this.deepest] = [0, Math.max(0, this.speed), 0];
    if (deep < 0.12) return;
    const mark = 1.08 - 1.4 * this.balance.take() - 1.1 * this.folded;
    this.folded = 0;
    const helped = this.spotter.lift > 0;
    this.spotter.release();
    if (deep < 0.97) return this.beat('half', 1, 'Above the line');
    this.spotted ||= helped;
    this.rep(helped ? Math.min(0.55, mark) : mark);
    if (this.spotter.helped >= 3) this.end('That is enough');
  }

  hint(): string {
    if (this.stale) return this.depth < 0.06 ? 'That air is old. Let go of Space, then fill up again' : 'Up. You have run out of air';
    if (this.depth < 0.06 && this.brace < 0.6) return 'Hold Space to fill up with air, and keep it';
    if (Math.abs(this.balance.at) > 0.34) return this.balance.at > 0 ? 'Leaning to the right. ← brings it back' : 'Leaning to the left. → brings it back';
    if (this.deepest < 0.97) return 'Keep Space. Hold ↓ until your hips reach the chalk line';
    return this.speed > -0.08 && this.depth > 0.2 ? 'Hold ↑. Stuck? E asks for a hand' : 'Hold ↑. Breathe out at the top';
  }
}
