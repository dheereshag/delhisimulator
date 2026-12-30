/** Clean ones needed, and how often a man can blurt before the other one feels sorry for him. */
export const NEEDED = 3;
export const MOST_SLIPS = 4;
const LIMIT = 42;
/** Seconds after a sigh in which the sentence still works. */
export const window = (smarts: number): number => 0.75 + 0.45 * Math.max(0, Math.min(1, smarts));

export type LevelEvent = 'sigh' | 'said' | 'early' | 'blurted' | 'passed' | 'over';

/** Two people say nothing. One of them is paid for it. */
export class Level {
  /** -1 to 1: how far the wish to say something, anything, has tilted him. */
  tilt = 0;
  clean = 0;
  slips = 0;
  time = 0;
  /** Seconds left to say it, or 0 while there is nothing to answer. */
  open = 0;
  over = false;
  private speed = 0;
  private kick = 1;
  private sighIn: number;
  private readonly roll: () => number;
  private readonly wide: number;

  /** `wide` is how long a sigh can be answered. */
  constructor(roll: () => number, wide: number) {
    this.roll = roll;
    this.wide = wide;
    this.sighIn = 2.6 + roll() * 1.6;
  }

  get flush(): number {
    return Math.min(1, Math.abs(this.tilt) * 0.7 + this.slips * 0.12);
  }

  step(dt: number, lean: number, say: boolean): LevelEvent[] {
    if (this.over) return [];
    const events: LevelEvent[] = [];
    this.time += dt;
    this.sway(dt, lean);
    if (say) events.push(this.speak());
    if (Math.abs(this.tilt) >= 1) events.push(this.slip('blurted'));
    events.push(...this.breathe(dt));
    if (this.clean >= NEEDED || this.slips >= MOST_SLIPS || this.time > LIMIT) {
      this.over = true;
      events.push('over');
    }
    return events;
  }

  private sway(dt: number, lean: number): void {
    this.kick -= dt;
    if (this.kick <= 0) {
      this.kick = 0.55 + this.roll() * 0.7;
      this.speed += (this.roll() < 0.5 ? -1 : 1) * (0.32 + this.roll() * 0.42 + this.clean * 0.07);
    }
    this.speed = (this.speed + (this.tilt * 0.85 + lean * 3.4) * dt) * Math.exp(-1.9 * dt);
    this.tilt = Math.max(-1, Math.min(1, this.tilt + this.speed * dt));
  }

  private breathe(dt: number): LevelEvent[] {
    if (this.open > 0) {
      this.open = Math.max(0, this.open - dt);
      if (this.open) return [];
      this.sighIn = 1.8 + this.roll() * 1.8;
      return ['passed'];
    }
    this.sighIn -= dt;
    if (this.sighIn > 0) return [];
    this.open = this.wide;
    return ['sigh'];
  }

  private speak(): LevelEvent {
    if (!this.open) return this.slip('early');
    this.clean++;
    this.open = 0;
    this.sighIn = 2.2 + this.roll() * 2;
    this.speed *= 0.3;
    return 'said';
  }

  private slip(how: 'early' | 'blurted'): LevelEvent {
    this.slips++;
    if (how === 'blurted') this.tilt = this.speed = 0;
    return how;
  }
}
