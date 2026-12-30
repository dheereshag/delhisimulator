import { Balance, bump, clamp, Drill, ease, Spotter, type Hands } from './drill.ts';

/** Lower it, let it touch, press it, and keep it level while it argues. */
export class Bench extends Drill {
  /** 0 on the chest, 1 with straight arms. */
  height = 1;
  readonly balance = new Balance(this.setup);
  readonly spotter = new Spotter();
  private speed = 0;
  private lowest = 1;
  private fault = 0;

  protected move(dt: number, { held, pressed }: Hands): void {
    this.balance.step(dt, Number(held.has('left')) - Number(held.has('right')));
    const pushing = held.has('up');
    this.speed = ease(this.speed, this.wanted(pushing, held.has('down')), pushing ? 6 : 3.4, dt);
    const stalled = this.touched && this.height < 0.9 && this.speed < 0.06;
    if (this.spotter.step(dt, pressed.includes('help') && this.touched, stalled && pushing)) this.beat('spot');
    this.height += this.speed * dt;
    this.lowest = Math.min(this.lowest, this.height);
    if (this.height <= 0) this.land();
    if (this.height >= 1) this.top();
    this.breath = ease(this.breath, this.speed < -0.05 ? 1 : this.speed > 0.05 ? 0.1 : this.breath, 2.4, dt);
    this.strainNow = clamp(this.setup.strain * (0.5 + 0.5 * bump(this.height, 0.45, 0.6)) + (stalled ? 0.4 : 0) + this.tired);
  }

  get touched(): boolean {
    return this.lowest < 0.06;
  }

  private wanted(up: boolean, down: boolean): number {
    const { strain } = this.setup;
    if (up) return Math.min(1.5, 1.3 + this.spotter.lift - strain * (0.7 + 0.38 * bump(this.height, 0.42, 0.34)) - this.tired - 0.4 * Math.abs(this.balance.at));
    return down ? -(0.75 + 0.8 * strain) : -0.1 * strain;
  }

  private land(): void {
    const hard = -this.speed;
    if (hard > 0.3) this.beat('thud', clamp(hard / 1.6), hard > 1.15 ? 'It is a chest, not a drum. Slower down' : undefined);
    this.fault += 0.32 * clamp((hard - 0.95) / 0.5);
    this.height = 0;
    this.speed = Math.max(0, this.speed);
  }

  private top(): void {
    const went = this.lowest;
    this.height = 1;
    this.speed = Math.min(0, this.speed);
    if (went > 0.92) return;
    this.lowest = 1;
    const mark = 1.1 - 1.2 * this.balance.take() - this.fault;
    this.fault = 0;
    const helped = this.spotter.lift > 0;
    this.spotter.release();
    if (went > 0.06) return this.beat('half', 1, 'Half');
    this.spotted ||= helped;
    this.rep(helped ? Math.min(0.55, mark) : mark);
    if (this.spotter.helped >= 3) this.end('That is enough');
  }

  hint(): string {
    if (Math.abs(this.balance.at) > 0.3) return this.balance.at > 0 ? 'The right side is low. → pushes it up' : 'The left side is low. ← pushes it up';
    if (!this.touched) return 'Hold ↓ and let it down slowly. Let go to brake';
    return this.speed < 0.08 && this.height > 0.08 ? 'Stuck? E asks for a hand' : 'Hold ↑ and press';
  }
}
