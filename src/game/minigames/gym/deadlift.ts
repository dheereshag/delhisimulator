import { bump, clamp, Drill, ease, type Hands } from './drill.ts';

/** The bar goes on straightening while he decides, and that is not his fault. */
const GRACE = 0.1;
type Phase = 'set' | 'pull' | 'top' | 'down';

/** Take the slack out before you pull. Then put it back down as if the baby were asleep. */
export class Deadlift extends Drill {
  /** 0 on the floor, 1 standing. */
  height = 0;
  /** How much of the weight is in his hands before anything has moved. */
  tension = 0;
  /** How far the bar has wandered away from his legs. */
  drift = 0;
  phase: Phase = 'set';
  private speed = 0;
  private fault = 0;
  private held = 0;
  private stuck = 0;
  private drifted = 0;

  /** The mark the tension has to reach. */
  get need(): number {
    return clamp(0.42 + 0.34 * this.setup.strain, 0.45, 0.8) - (this.setup.coach ? 0.06 : 0);
  }

  protected move(dt: number, hands: Hands): void {
    if (this.phase === 'set') this.tighten(dt, hands);
    else if (this.phase === 'pull') this.pull(dt, hands);
    else if (this.phase === 'top') this.hold(dt);
    else this.lower(dt, hands);
    this.breath = ease(this.breath, this.phase === 'set' ? 0.3 + 0.7 * this.tension : this.phase === 'top' ? 0.6 : 0.95, 4, dt);
    this.strainNow = clamp(this.phase === 'set' ? 0.5 * this.tension : this.setup.strain * (0.55 + 0.35 * bump(this.height, 0.2, 0.5)) + 0.2 * this.stuck + this.tired);
  }

  private tighten(dt: number, { held, pressed }: Hands): void {
    this.tension = clamp(this.tension - 0.3 * dt);
    for (const key of pressed) if (key === 'space') {
      this.tension = clamp(this.tension + 0.17 - 0.04 * this.setup.strain);
      this.beat('tick', this.tension);
    }
    if (!pressed.includes('up') && !(held.has('up') && this.tension >= this.need)) return;
    if (this.tension < this.need - GRACE) {
      this.fault += 0.35;
      this.tension = 0;
      return this.beat('jerk', 1, 'Slack first');
    }
    this.phase = 'pull';
    this.stuck = this.drifted = 0;
  }

  private pull(dt: number, { held }: Hands): void {
    const { strain } = this.setup;
    this.drift = clamp(this.drift + ((held.has('left') ? -1.6 : 0.42 + 0.3 * strain) * dt) * (this.setup.coach && !held.has('left') ? 0.7 : 1));
    this.drifted += this.drift * dt;
    const power = 1.37 - strain * (0.6 + 0.4 * bump(this.height, 0.3, 0.4)) - this.tired - 0.4 * this.drift;
    this.speed = ease(this.speed, held.has('up') ? power : -0.7, 5, dt);
    this.height = Math.max(0, this.height + this.speed * dt);
    this.stuck = this.speed < 0.05 ? this.stuck + dt : 0;
    if (this.height >= 1) {
      [this.height, this.speed, this.held, this.phase] = [1, 0, 0, 'top'];
      this.beat('tick', 1);
    } else if (this.stuck > 2 || (!this.height && !held.has('up'))) this.letGo();
  }

  /** The floor is always there. Nobody was ever hurt by putting it down. */
  private letGo(): void {
    this.fault += 0.3;
    this.beat('thud', 0.7);
    [this.height, this.speed, this.tension, this.drift, this.phase] = [0, 0, 0, 0, 'set'];
    this.failed++;
    if (this.failed >= 3) this.end('It has decided to stay');
  }
  private failed = 0;

  private hold(dt: number): void {
    this.held += dt;
    this.drift = ease(this.drift, 0, 6, dt);
    if (this.held > 0.45) this.phase = 'down';
  }

  private lower(dt: number, { held }: Hands): void {
    this.speed = ease(this.speed, held.has('down') ? -(1.5 + 0.5 * this.setup.strain) : -0.16, held.has('down') ? 1.5 : 5, dt);
    this.height += this.speed * dt;
    if (this.height > 0) return;
    const hard = clamp((-this.speed - 0.35) / 1.1);
    this.beat('thud', 0.25 + 0.75 * hard, hard > 0.6 ? 'Somebody lives down there' : undefined);
    const mark = 1.05 - 0.35 * hard - this.fault - 0.5 * this.drifted;
    [this.height, this.speed, this.tension, this.fault, this.phase] = [0, 0, 0, 0, 'set'];
    this.rep(mark);
  }

  hint(): string {
    switch (this.phase) {
      case 'set': return this.tension >= this.need ? 'The bar is bending. Now hold ↑' : 'Tap Space until the bar bends to the mark';
      case 'pull': return this.drift > 0.35 ? 'It is drifting away. ← keeps it against your legs' : 'Keep holding ↑';
      case 'top': return 'Stand there. You are allowed to enjoy it';
      case 'down': return 'Tap ↓ to lower it. Quietly';
    }
  }
}
