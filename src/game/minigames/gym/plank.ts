import { clamp, Drill, ease, spent, type Hands } from './drill.ts';

/** Seconds a plank lasts in this gym, which is not the number on the wall. */
export const lasts = (seconds: number): number => 13 + seconds / 6;
const RINGS = [0.3, 0.68] as const;
const RINGING = 4.5;

/** Nothing happens, for as long as possible. */
export class Plank extends Drill {
  /** -1 is a hammock, 1 is a tent, 0 is a plank. */
  hips = 0;
  /** Somebody is calling, and how far the conversation has got. */
  ringing = false;
  answered = false;
  talk = 0;
  private speed = 0;
  private wobble = 0;
  private second = 0;

  /** The share of the time that is over. The trainer has his own opinion about it. */
  get done(): number {
    return clamp(this.time / lasts(this.setup.load));
  }

  protected move(dt: number, { held, pressed }: Hands): void {
    const { strain, coach, roll } = this.setup;
    this.phone(dt, pressed.includes('space'));
    const shaking = (0.5 + 1.9 * strain * this.done) * (coach ? 0.75 : 1) * (this.ringing ? 1.6 : 1) * (this.answered && this.talk < 6 ? 0.6 : 1);
    this.wobble = ease(this.wobble, (roll() * 2 - 1) * shaking * 3.2, 5, dt);
    this.speed += (this.wobble - 0.3 - 0.45 * strain * this.done - 3.2 * spent(this.setup, this.done) + 2.9 * (Number(held.has('up')) - Number(held.has('down')))) * dt;
    this.speed *= Math.exp(-2.6 * dt);
    this.hips = clamp(this.hips + this.speed * dt, -1.05, 1);
    this.breath = 0.5 + 0.5 * Math.sin(this.time * (2 + 3 * this.done));
    this.strainNow = clamp(0.2 + strain * this.done);
    this.judge(dt);
    this.reps = Math.floor(this.done * this.setup.load);
    if (this.hips <= -1) this.end('Knees');
    else if (this.done >= 1) this.end();
  }

  private phone(dt: number, picksUp: boolean): void {
    const due = RINGS.some(at => this.done >= at && (this.done - at) * lasts(this.setup.load) < RINGING);
    if (due && !this.ringing && !this.answered) this.beat('buzz');
    this.ringing = due && !this.answered;
    if (this.ringing && picksUp) this.answered = true;
    if (this.answered) this.talk += dt;
  }

  private judge(dt: number): void {
    this.second += dt;
    if (this.second < 0.5) return;
    this.second = 0;
    this.marks.push(clamp(1.35 - 1.5 * Math.abs(this.hips)));
  }

  override get share(): number {
    return this.done;
  }

  hint(): string {
    if (this.ringing) return 'Your phone is ringing. Hold still, or Space to answer on speaker';
    return this.hips < -0.3 ? 'Sagging. ↑' : this.hips > 0.3 ? 'You are not a tent. ↓' : 'Hold it there. Tap ↑ ↓ to stay flat';
  }
}
