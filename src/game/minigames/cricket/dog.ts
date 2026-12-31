import type { Ball } from './ball.ts';
import { speedOf } from './ball.ts';
import { clamp, distance, GROUND, type Flat } from './field.ts';

export type DogMood = 'asleep' | 'sitting' | 'chasing' | 'carrying' | 'pleased';

const NOTICES = 11;
const PACE = 7.4;

/** Third Man, a street dog who fields for both sides. */
export class Dog {
  p: Flat;
  v: Flat = { x: 0, z: 0 };
  mood: DogMood;
  private left = 0;
  private goal: Flat = { x: 0, z: 0 };
  private readonly roll: () => number;

  constructor(home: Flat, awake: boolean, roll: () => number) {
    this.p = { ...home };
    this.mood = awake ? 'sitting' : 'asleep';
    this.roll = roll;
  }

  get hasBall(): boolean {
    return this.mood === 'carrying';
  }

  /** Follows the ball around. Returns true at the moment his teeth close on it. */
  update(dt: number, ball: Ball, loose: boolean): boolean {
    if (this.mood === 'carrying') {
      this.carry(dt, ball);
      return false;
    }
    const near = distance(this.p, ball.p) < NOTICES;
    if (this.mood === 'sitting' && loose && near && ball.bounces > 0) this.mood = 'chasing';
    if (this.mood !== 'chasing') return false;
    if (!loose) {
      this.mood = 'pleased';
      this.v = { x: 0, z: 0 };
      return false;
    }
    this.runTo(ball.p, dt);
    if (ball.p.y > 0.6 || distance(this.p, ball.p) > 0.6 || speedOf(ball) > 15) return false;
    this.take();
    return true;
  }

  private take(): void {
    this.mood = 'carrying';
    this.left = 1.6 + this.roll();
    this.goal = { x: (this.roll() - 0.5) * 24, z: 6 + this.roll() * 20 };
  }

  private carry(dt: number, ball: Ball): void {
    this.left -= dt;
    this.runTo(this.goal, dt);
    ball.p = { x: this.p.x + Math.sign(this.v.x) * 0.4, y: 0.35, z: this.p.z };
    ball.v = { x: 0, y: 0, z: 0 };
    if (this.left > 0 && distance(this.p, this.goal) > 0.6) return;
    this.mood = 'pleased';
    this.v = { x: 0, z: 0 };
    ball.p.y = 0.05;
    ball.rolling = true;
  }

  private runTo(to: Flat, dt: number): void {
    const far = distance(this.p, to) || 1;
    this.v = { x: (to.x - this.p.x) / far * PACE, z: (to.z - this.p.z) / far * PACE };
    this.p.x = clamp(this.p.x + this.v.x * dt, -GROUND.side + 0.6, GROUND.side - 0.6);
    this.p.z = clamp(this.p.z + this.v.z * dt, GROUND.back + 1, GROUND.front - 0.8);
  }
}
