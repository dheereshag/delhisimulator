import { between, clamp, oneOf, type Roll } from './shared.ts';

export const POSES = ['left', 'right', 'up', 'down'] as const;
export type Pose = typeof POSES[number];
const ROUNDS = 8;
export type GuardState = 'away' | 'cough' | 'looks';

/** The statue changes, so do they, and the guard must never see it happen. */
export class Statues {
  round = 0;
  statue: Pose;
  guard: GuardState = 'away';
  right = 0;
  caught = 0;
  /** Seconds left for this one. */
  time = 6;
  private left = 2.6;
  private readonly roll: Roll;

  constructor(roll: Roll) {
    this.roll = roll;
    this.statue = oneOf(roll, POSES);
  }

  step(dt: number): 'cough' | 'looks' | 'away' | 'slow' | null {
    if (this.over) return null;
    this.left -= dt;
    if (this.guard !== 'looks') this.time -= dt;
    if (this.time <= 0) {
      this.next();
      return 'slow';
    }
    if (this.left > 0) return null;
    this.guard = this.guard === 'away' ? 'cough' : this.guard === 'cough' ? 'looks' : 'away';
    this.left = this.guard === 'away' ? between(this.roll, 1.4, 3.2) : this.guard === 'cough' ? 0.65 : between(this.roll, 0.9, 1.8);
    return this.guard;
  }

  strike(pose: Pose): 'good' | 'wrong' | 'caught' | null {
    if (this.over) return null;
    if (this.guard === 'looks') {
      this.caught++;
      return 'caught';
    }
    if (pose !== this.statue) return 'wrong';
    this.right++;
    this.next();
    return 'good';
  }

  private next(): void {
    this.round++;
    this.time = Math.max(3, 6 - this.round * 0.35);
    this.statue = oneOf(this.roll, POSES.filter(pose => pose !== this.statue));
  }

  get rounds(): number { return ROUNDS; }
  get over(): boolean { return this.round >= ROUNDS || this.caught >= 4; }
  get quality(): number { return clamp(this.right / ROUNDS - this.caught * 0.1); }
}
