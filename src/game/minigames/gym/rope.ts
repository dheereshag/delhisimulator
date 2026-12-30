import { clamp, Drill, ease, spent, type Hands } from './drill.ts';

const AIR = 0.4;
const PERIODS = [0, 1.02, 0.86, 0.74, 0.64, 0.56] as const;

/** The shadow comes first. Jump when it reaches the toes. */
export class Rope extends Drill {
  /** Where the rope is, in turns. It passes under his feet on every whole one. */
  angle = 0.35;
  /** 0 on the floor, 1 at the top of a jump. */
  hop = 0;
  /** In a row, without a mistake. */
  run = 0;
  tempo = 1;
  best = 0;
  private air = -1;
  private cleared = false;
  private stopped = 0;

  get period(): number {
    return PERIODS[this.setup.load] / this.tempo;
  }

  get tripped(): boolean {
    return this.stopped > 0;
  }

  protected move(dt: number, { pressed }: Hands): void {
    this.jump(dt, pressed.includes('space') || pressed.includes('up'));
    this.breath = 0.5 + 0.5 * Math.sin(this.time * 5);
    this.strainNow = clamp(this.setup.strain * (0.3 + 0.6 * this.share));
    if (this.stopped > 0) {
      this.stopped -= dt;
      if (this.stopped <= 0) this.angle = 0.3;
      return;
    }
    // Eight at one speed, then four a little quicker, as the trainer claps.
    this.tempo = ease(this.tempo, this.reps % 12 >= 8 ? 1.16 : 1, 3, dt);
    const before = Math.floor(this.angle);
    this.angle += dt / this.period;
    if (Math.floor(this.angle) > before) this.pass();
  }

  private jump(dt: number, asked: boolean): void {
    if (asked && this.air < 0) [this.air, this.cleared] = [0, false];
    if (this.air < 0) return;
    this.air += dt;
    this.hop = Math.max(0, 1 - (2 * this.air / AIR - 1) ** 2) * (1 - spent(this.setup, this.share));
    if (this.air < AIR) return;
    this.air = -1;
    this.hop = 0;
    // A jump over nothing is still a jump, and legs count them.
    if (!this.cleared && !this.tripped) this.marks.push(0.15);
    this.beat('step', 0.4);
  }

  private pass(): void {
    if (this.hop < (this.setup.coach ? 0.2 : 0.3)) {
      this.marks.push(0);
      this.stopped = 0.9;
      this.run = 0;
      return this.beat('trip', 0.7);
    }
    this.cleared = true;
    this.run++;
    this.best = Math.max(this.best, this.run);
    this.beat('whip', this.hop);
    this.rep(0.55 + 0.5 * this.hop);
  }

  hint(): string {
    if (this.tripped) return 'Again. Everybody hits their toes';
    return this.tempo > 1.05 ? 'Quicker now' : 'Space as the rope comes down in front of you';
  }
}
