import { between, clamp, type Roll } from './shared.ts';

const TIME = 30;
/** Where each of them walks, and half the width of the umbrella, in shares of the pavement. */
export const [HIM, HER, COVER] = [-0.24, 0.24, 0.42];

/** One umbrella, two people, and wind. */
export class Umbrella {
  time = 0;
  at = 0;
  /** Which way it blows now, and which way it is about to. */
  wind = 0;
  next = 0;
  wet = { him: 0, her: 0 };
  private speed = 0;
  private change = 1.5;
  private readonly roll: Roll;

  constructor(roll: Roll) {
    this.roll = roll;
    this.next = between(roll, 0.4, 0.9) * (roll() < 0.5 ? -1 : 1);
  }

  /** `hand` is -1, 0 or 1. True when the wind has just turned. */
  step(dt: number, hand: number): boolean {
    if (this.over) return false;
    this.time += dt;
    this.change -= dt;
    const turned = this.change <= 0;
    if (turned) {
      this.wind = this.next;
      this.next = between(this.roll, 0.35, 1) * (this.roll() < 0.68 ? -Math.sign(this.wind) : Math.sign(this.wind));
      this.change = between(this.roll, 2, 3.4);
    }
    this.speed += (this.wind * 0.72 + hand * 1.15 - this.speed) * Math.min(1, dt * 3);
    this.at = clamp(this.at + this.speed * dt, -1, 1);
    if (Math.abs(this.at) === 1) this.speed = 0;
    for (const [who, x] of [['him', HIM], ['her', HER]] as const) if (!this.dry(x)) this.wet[who] = clamp(this.wet[who] + dt * 0.085);
    return turned;
  }

  dry(x: number): boolean { return Math.abs(x - this.at) < COVER; }
  get over(): boolean { return this.time >= TIME; }
  /** She does notice who got the dry half. */
  get quality(): number { return clamp(1 - this.wet.her * 1.15 - this.wet.him * 0.5); }
}
