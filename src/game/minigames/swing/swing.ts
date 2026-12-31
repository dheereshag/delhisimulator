import { clamp, ease } from '../gym/drill.ts';

/** Pixels a grown man takes up for every metre of him. */
export const METRE = 59;
const G = 9.8 * METRE;
/** From the bar to the seat, and from the seat to the sand when it hangs still. */
export const CHAIN = 128;
export const CLEAR = 30;
export const JUMPS = 3;
/** Seconds before the next child in the queue says something, and before he may not swing any more. */
export const TURN = 26;
/** What legs and shoulders add, as a share of what pulls him down. */
const LEGS = 0.06;
const AIR = 0.05;
/** Chains go slack above this, and grown-ups go quiet. */
const HIGHEST = 1.36;
/** His feet have to come down this long before he lands. */
const READY = 0.34;
/** Centimetres lost by landing on what he sits on. */
const SEAT = 45;

export interface Moves { push: -1 | 0 | 1; jump: boolean; land: boolean }
export type Moment = 'turn' | 'high' | 'hurry' | 'jump' | 'stood' | 'sat' | 'best' | 'end';

/** A real pendulum with a grown-up on it. Legs out on the way forward, legs under on the way back, and then he lets go. */
export class Swing {
  phase: 'swing' | 'air' | 'down' = 'swing';
  /** Radians from hanging straight. Forward is positive. */
  angle = -0.16;
  speed = 0;
  /** -1 legs under, 1 legs out. */
  legs = 0;
  /** In the air: pixels from under the bar, and up from the sand. */
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  time = 0;
  jumps: number[] = [];
  stood = false;
  over = false;
  moments: Moment[] = [];
  private tucked = 0;
  private hurried = false;

  get best(): number {
    return Math.max(0, ...this.jumps);
  }

  /** How high he would go from here, in radians. */
  get reach(): number {
    const height = 1 - Math.cos(this.angle) + (this.speed * this.speed) * CHAIN / (2 * G);
    return Math.acos(clamp(1 - height, -1, 1));
  }

  step(dt: number, moves: Moves): void {
    if (this.over) return;
    this.time += dt;
    if (this.phase === 'swing') this.swing(dt, moves);
    else if (this.phase === 'air') this.fly(dt, moves);
    else if (this.time > 1.9) this.again();
  }

  private swing(dt: number, { push, jump }: Moves): void {
    this.legs = ease(this.legs, push, 12, dt);
    const pull = G / CHAIN;
    const late = this.time > TURN;
    const legs = late ? 0 : LEGS * pull * this.legs;
    const before = this.speed;
    this.speed += (-pull * Math.sin(this.angle) + legs - AIR * this.speed) * dt;
    this.angle += this.speed * dt;
    if (Math.abs(this.angle) > HIGHEST) {
      this.angle = Math.sign(this.angle) * HIGHEST;
      this.speed = 0;
    }
    if (before * this.speed < 0) this.moments.push(Math.abs(this.angle) > 1 ? 'high' : 'turn');
    if (late && !this.hurried) {
      this.hurried = true;
      this.moments.push('hurry');
    }
    if (jump) this.letGo();
  }

  private letGo(): void {
    this.phase = 'air';
    this.x = CHAIN * Math.sin(this.angle);
    this.y = CHAIN * (1 - Math.cos(this.angle)) + CLEAR;
    this.vx = this.speed * CHAIN * Math.cos(this.angle);
    this.vy = this.speed * CHAIN * Math.sin(this.angle);
    this.tucked = 0;
    this.moments.push('jump');
  }

  private fly(dt: number, { land }: Moves): void {
    this.vy -= G * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (land && !this.tucked) this.tucked = this.time;
    if (this.y > 0) return;
    this.y = 0;
    this.touch();
  }

  /** Feet too early are as bad as feet too late. */
  private touch(): void {
    this.stood = this.tucked > 0 && this.time - this.tucked < READY;
    const reached = Math.max(0, Math.round(this.x / METRE * 100) - (this.stood ? 0 : SEAT));
    const better = reached > this.best;
    this.jumps.push(reached);
    this.phase = 'down';
    this.time = 0;
    this.moments.push(this.stood ? 'stood' : 'sat');
    if (better && this.jumps.length > 1) this.moments.push('best');
  }

  private again(): void {
    if (this.jumps.length >= JUMPS) {
      this.over = true;
      this.moments.push('end');
      return;
    }
    Object.assign(this, { phase: 'swing', angle: -0.16, speed: 0, legs: 0, time: 0, hurried: false });
  }
}
