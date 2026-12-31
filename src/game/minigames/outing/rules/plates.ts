export const SLOTS = 4;
export const MEAL = 40;
/** A bread is right between these two temperatures. */
export const RIGHT = [0.3, 0.64] as const;
export type Bite = 'hot' | 'right' | 'cold';

/** Seconds from the pan to the temperature of the plate. */
const COOLS = 10;
const CHEW: Readonly<Record<Bite, number>> = { hot: 1.5, right: 0.45, cold: 1.25 };
/** How much longer everything takes with every bread that is already down there. */
const FULL = 0.045;
const PAN = 1.45;

export const heatOf = (heat: number): Bite => heat > RIGHT[1] ? 'hot' : heat < RIGHT[0] ? 'cold' : 'right';

/** Four plates, one mouth, and a cook who does not wait. */
export class Plates {
  readonly heat: (number | null)[] = [1, null, null, null];
  eaten = 0;
  left = MEAL;
  /** Seconds until the mouth is free, and how long that was at first. */
  chewing = 0;
  chewed = 1;
  private pan = PAN;

  step(dt: number): number | null {
    this.left = Math.max(0, this.left - dt);
    this.chewing = Math.max(0, this.chewing - dt);
    for (const [i, heat] of this.heat.entries()) if (heat !== null) this.heat[i] = Math.max(0, heat - dt / COOLS);
    this.pan -= dt;
    const free = this.heat.indexOf(null);
    if (this.pan > 0 || free < 0) return null;
    this.pan = PAN;
    this.heat[free] = 1;
    return free;
  }

  bite(slot: number): Bite | null {
    const heat = this.heat[slot];
    if (this.chewing > 0 || heat === null || this.left <= 0) return null;
    const bite = heatOf(heat);
    this.heat[slot] = null;
    this.eaten++;
    this.chewing = this.chewed = CHEW[bite] * (1 + this.eaten * FULL);
    return bite;
  }

  get quality(): number {
    return Math.min(1, this.eaten / 20);
  }
}
