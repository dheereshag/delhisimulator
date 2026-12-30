import { clamp, Drill, spent, type Hands } from './drill.ts';

/** Turns of the pedals a minute that legs like. */
export const SWEET = [66, 100] as const;
const GEARS = 6;
const HILL = 100;

/** A road drawn on a wall. Change down before the hill, not in the middle of it. */
export class Cycle extends Drill {
  /** Metres along the road. */
  at = 0;
  speed = 3;
  gear = 3;
  /** Half turns of the pedals, for the legs. */
  turn = 0;
  /** What his legs think of this. 1 is a strike. */
  burn = 0;
  private dead = 0;
  private second = 0;

  get length(): number {
    return this.setup.goal * HILL;
  }

  /** The road at a place, as a height from 0 to 1. Each hill is a little higher than the last. */
  heightAt(at: number): number {
    if (at <= 0 || at >= this.length) return 0;
    const hill = Math.floor(at / HILL);
    const tall = 0.45 + 0.55 * (hill + 1) / this.setup.goal;
    return tall * (0.5 - 0.5 * Math.cos(at / HILL * Math.PI * 2));
  }

  get slope(): number {
    return (this.heightAt(this.at + 2) - this.heightAt(this.at - 2)) * 8;
  }

  get cadence(): number {
    return this.speed * 60 / (2.1 + this.gear * 1.28);
  }

  get easy(): boolean {
    return this.cadence >= SWEET[0] && this.cadence <= SWEET[1];
  }

  protected move(dt: number, { held, pressed }: Hands): void {
    for (const key of pressed) this.shift(key);
    const pushing = held.has('up') && this.dead <= 0;
    this.dead -= dt;
    const { strain } = this.setup;
    const reach = clamp(1 - Math.abs(this.cadence - 83) / 90, 0.12);
    const force = (pushing ? 9.5 * reach * (0.55 + 0.45 * Math.min(1, this.gear / 3)) : 0) - this.slope * (4 + 2.4 * strain) - 0.055 * this.speed ** 2;
    this.speed = clamp(this.speed + force * dt, 0.6, 13);
    const before = Math.floor(this.at / HILL);
    this.at += this.speed * dt * 1.35;
    this.turn += this.cadence / 30 * dt * Number(pushing || this.cadence < 110);
    this.tire(dt, pushing);
    if (Math.floor(this.at / HILL) > before) this.crest();
    this.judge(dt, pushing);
  }

  private shift(key: Hands['pressed'][number]): void {
    const to = clamp(this.gear + Number(key === 'right') - Number(key === 'left'), 1, GEARS);
    if (to === this.gear) return;
    this.gear = to;
    this.beat('tick', 0.5);
  }

  private tire(dt: number, pushing: boolean): void {
    const heavy = clamp((74 - this.cadence) / 50) + clamp((this.cadence - 104) / 40);
    this.burn = clamp(this.burn + (pushing ? 0.035 + 0.05 * this.setup.strain + 0.3 * heavy + 0.7 * spent(this.setup, this.at / this.length) : -0.24) * dt);
    if (this.burn >= 1) {
      this.dead = 1.6;
      this.burn = 0.7;
      this.beat('trip', 0.6, 'Legs have left');
      this.marks.push(0);
    }
    this.breath = 0.5 + 0.5 * Math.sin(this.time * (2.5 + 5 * this.burn));
    this.strainNow = clamp(0.2 + 0.75 * this.burn);
  }

  private judge(dt: number, pushing: boolean): void {
    this.second += dt;
    if (this.second < 0.5) return;
    this.second = 0;
    // Rolling down a hill without pedalling is the best part of it, and is not a fault.
    if (pushing || this.slope > -0.02) this.marks.push(this.easy ? 1 : clamp(1 - Math.min(Math.abs(this.cadence - SWEET[0]), Math.abs(this.cadence - SWEET[1])) / 34));
  }

  private crest(): void {
    this.reps++;
    this.beat('hill', 1);
    if (this.reps >= this.setup.goal) this.end();
  }

  hint(): string {
    if (this.dead > 0) return 'Wait. They will come back';
    if (this.cadence < SWEET[0]) return 'Too heavy. ← for an easier gear';
    if (this.cadence > SWEET[1]) return this.slope < -0.05 ? 'Downhill. Let go of ↑ and enjoy it' : 'Spinning. → for a harder gear';
    return 'Hold ↑ to pedal. ← → change gear before the hill';
  }
}
