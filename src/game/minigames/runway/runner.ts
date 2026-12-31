import type { Skin } from './course.ts';

/** How fast, how nimble, and how much breath or petrol. */
const PACES: Record<Skin, { cruise: number; brake: number; push: number; side: number }> = {
  road: { cruise: 200, brake: 110, push: 255, side: 120 }, hall: { cruise: 124, brake: 70, push: 185, side: 128 },
};
const DROWSY = 0.085;

export interface Steer { x: number; y: number; push: boolean }

/** The one who moves: a cab with a sleeping driver, or a man with a boarding pass. */
export class Runner {
  x = 210;
  speed = 0;
  /** Breath in the hall, open eyes on the road. */
  spirit = 1;
  private stun = 0;
  private slide = 0;
  private way = 0;

  constructor(private readonly skin: Skin, private readonly bounds: readonly [number, number]) {}

  get stunned(): boolean { return this.stun > 0; }
  get asleep(): boolean { return this.skin === 'road' && this.spirit < 0.3; }

  update(dt: number, { x, y, push }: Steer, clock: number): void {
    const { cruise, brake, push: fast, side } = PACES[this.skin];
    this.stun = Math.max(0, this.stun - dt);
    this.slide = Math.max(0, this.slide - dt);
    const sprint = this.breathe(dt, push || y < 0);
    const goal = this.stun > 0 ? 0 : y > 0 ? brake : sprint ? fast : cruise;
    this.speed += Math.max(-420 * dt, Math.min(260 * dt, goal - this.speed));
    this.way += (x - this.way) * Math.min(1, dt * (this.slide > 0 ? 1.2 : 11));
    // A cab whose driver dreams goes where the road is not.
    const dream = this.asleep ? Math.sin(clock * 1.1) * 62 : 0;
    this.x = Math.max(this.bounds[0], Math.min(this.bounds[1], this.x + (this.way * side * (this.stun > 0 ? 0.3 : 1) + dream) * dt));
  }

  private breathe(dt: number, push: boolean): boolean {
    if (this.skin === 'road') {
      this.spirit = Math.max(0, this.spirit - DROWSY * dt);
      return push;
    }
    const sprint = push && this.spirit > 0.05;
    this.spirit = Math.max(0, Math.min(1, this.spirit + (sprint ? -0.32 : 0.14) * dt));
    return sprint;
  }

  wake(): void { this.spirit = 1; }
  hit(): void {
    this.speed *= 0.12;
    this.stun = 0.45;
  }
  shake(): void { this.speed *= 0.72; }
  slip(): void { this.slide = 1.1; }
}
