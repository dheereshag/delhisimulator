import { between, clamp, type Roll } from './shared.ts';

const TIME = 30;
/** Stir while it is brown: before that it is raw, after that it is a smell. */
export const RIPE = [0.52, 0.84] as const;
export interface Pan { heat: number; rate: number; burnt: number }
export type Stir = 'good' | 'early' | 'late';

export class Stoves {
  time = 0;
  readonly pans: [Pan, Pan];
  good = 0;
  early = 0;
  burnt = 0;
  private readonly roll: Roll;

  constructor(roll: Roll) {
    this.roll = roll;
    this.pans = [{ heat: 0, rate: 0.3, burnt: 0 }, { heat: 0.25, rate: 0.24, burnt: 0 }];
  }

  /** Index of a pan that has just caught, or null. */
  step(dt: number): number | null {
    if (this.over) return null;
    this.time += dt;
    let caught: number | null = null;
    this.pans.forEach((pan, i) => {
      pan.burnt = Math.max(0, pan.burnt - dt);
      if (pan.burnt) return;
      pan.heat += pan.rate * dt;
      if (pan.heat < 1) return;
      this.burnt++;
      Object.assign(pan, { heat: 0, burnt: 1.4 });
      caught = i;
    });
    return caught;
  }

  stir(index: number): Stir | null {
    const pan = this.pans[index];
    if (this.over || pan.burnt) return null;
    const how = pan.heat < RIPE[0] ? 'early' : pan.heat <= RIPE[1] ? 'good' : 'late';
    if (how === 'good') this.good++;
    if (how === 'early') this.early++;
    // It gets hotter in the kitchen as the evening goes on.
    Object.assign(pan, { heat: how === 'early' ? pan.heat * 0.6 : 0, rate: between(this.roll, 0.24, 0.42) * (1 + this.time / 70) });
    return how;
  }

  get over(): boolean { return this.time >= TIME; }
  get quality(): number { return clamp(this.good / 16 - this.burnt * 0.09 - this.early * 0.015); }
}
