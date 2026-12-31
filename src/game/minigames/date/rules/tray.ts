import { between, clamp, oneOf, type Roll } from './shared.ts';

export const LENGTH = 26;
export const PERILS = ['uncle', 'child', 'rug', 'aunty'] as const;
export interface Peril { at: number; kind: typeof PERILS[number]; push: number }
const CUPS = 6;

/** Six full cups, a sofa full of relatives, and a rug. He walks by himself; it is the tray that needs him. */
export class Tray {
  at = 0;
  tilt = 0;
  cups = CUPS;
  readonly perils: Peril[] = [];
  private speed = 0;
  private sliding = 0;

  constructor(roll: Roll) {
    for (let at = 3; at < LENGTH - 1.5; at += between(roll, 2.4, 3.8)) this.perils.push({ at, kind: oneOf(roll, PERILS), push: between(roll, 0.7, 1.15) * (roll() < 0.5 ? -1 : 1) });
  }

  step(dt: number, hand: number): { hit?: Peril; spilt?: true } {
    if (this.over) return {};
    const before = this.at;
    this.at += dt;
    const hit = this.perils.find(({ at }) => at > before && at <= this.at);
    if (hit) this.speed += hit.push;
    // It falls the way it leans, as trays do.
    this.speed += (this.tilt * 2.3 + hand * 3.2) * dt;
    this.speed *= 1 - 0.9 * dt;
    this.tilt = clamp(this.tilt + this.speed * dt, -1, 1);
    this.sliding = Math.abs(this.tilt) > 0.72 ? this.sliding + dt : 0;
    if (Math.abs(this.tilt) < 1 && this.sliding < 0.8) return { hit };
    this.cups--;
    Object.assign(this, { speed: 0, tilt: this.tilt * 0.3, sliding: 0 });
    return { hit, spilt: true };
  }

  get over(): boolean { return this.at >= LENGTH || this.cups <= 0; }
  get quality(): number { return this.cups / CUPS; }
}
