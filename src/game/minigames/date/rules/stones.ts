import { clamp, type Roll } from './shared.ts';

const THROWS = 5;
export type Phase = 'power' | 'angle' | 'fly' | 'hers' | 'over';
const MOST = 9;

/** Two presses: how hard, and how flat. Between his throws she throws as well, better. */
export class Stones {
  phase: Phase = 'power';
  /** The needle, 0 to 1, and what was already decided. */
  needle = 0;
  power = 0;
  readonly his: number[] = [];
  readonly hers: number[] = [];
  /** How many times the stone in the air will touch the water. */
  skips = 0;
  private clock = 0;
  private readonly roll: Roll;

  constructor(roll: Roll) { this.roll = roll; }

  /** What is best for each of the two presses. */
  static readonly BEST = { power: 0.78, angle: 0.3 } as const;

  step(dt: number): 'landed' | 'hers' | null {
    this.clock += dt;
    if (this.phase === 'power' || this.phase === 'angle') this.needle = (1 - Math.cos(this.clock * (this.phase === 'power' ? 2.6 : 3.2))) / 2;
    if (this.phase !== 'fly' && this.phase !== 'hers') return null;
    if (this.clock < this.flight) return null;
    const mine = this.phase === 'fly';
    (mine ? this.his : this.hers).push(this.skips);
    this.clock = 0;
    this.phase = mine ? 'hers' : this.his.length < THROWS ? 'power' : 'over';
    if (mine) this.skips = 3 + Math.floor(this.roll() * 5);
    return mine ? 'hers' : 'landed';
  }

  press(): 'power' | 'thrown' | null {
    if (this.phase === 'power') {
      Object.assign(this, { power: this.needle, phase: 'angle', clock: 0 });
      return 'power';
    }
    if (this.phase !== 'angle') return null;
    const off = Math.abs(this.power - Stones.BEST.power) * 1.7 + Math.abs(this.needle - Stones.BEST.angle) * 1.9;
    this.skips = Math.round(MOST * clamp(1 - off));
    Object.assign(this, { phase: 'fly', clock: 0 });
    return 'thrown';
  }

  /** Seconds until the stone is gone, and how far along that is. */
  get flight(): number { return 0.7 + this.skips * 0.24; }
  get flown(): number { return clamp(this.clock / this.flight); }
  get left(): number { return THROWS - this.his.length; }
  get over(): boolean { return this.phase === 'over'; }
  get quality(): number { return clamp(this.his.reduce((sum, skips) => sum + skips, 0) / THROWS / 6); }
}
