export const RINGS = 18;
export const TURNING = 38;
/** Half the width of the pot he should make, from the foot to the lip. */
export const WANTED: readonly number[] = [15, 17, 20, 23, 26, 28, 29, 29, 28, 26, 23, 19, 15, 12, 11, 12, 14, 16];
const LUMP = 20;
const THIN = 7;
const FAT = 34;
const PRESS = 11;
const SPREAD = 2.1;
const CLIMB = 7.5;

/** Clay remembers every thumb. */
export class Pot {
  readonly rings: number[] = Array.from({ length: RINGS }, () => LUMP);
  hand = 2;
  /** 0 is still, 1 is on the floor. */
  wobble = 0;
  left = TURNING;
  falls = 0;
  private held = 0;

  /** `press` is -1 to squeeze it thinner and 1 to push it out. Water calms it, and does nothing else. */
  step(dt: number, move: number, press: number, wet: boolean): 'slump' | 'end' | null {
    if (this.over) return null;
    this.left = Math.max(0, this.left - dt);
    this.hand = Math.max(0, Math.min(RINGS - 1, this.hand + move * CLIMB * dt));
    this.held = press && !wet ? this.held + dt : 0;
    this.wobble = Math.max(0, this.wobble + (press && !wet ? 0.1 + this.held * 0.24 : wet ? -0.9 : -0.22) * dt);
    if (press && !wet) this.shape(press * PRESS * dt);
    if (this.over) return 'end';
    return this.wobble >= 1 ? this.slump() : null;
  }

  private shape(by: number): void {
    for (let i = 0; i < RINGS; i++) {
      const share = Math.exp(-(((i - this.hand) / SPREAD) ** 2));
      this.rings[i] = Math.max(THIN, Math.min(FAT, this.rings[i] + by * share));
    }
  }

  private slump(): 'slump' {
    this.falls++;
    this.wobble = 0.35;
    this.held = 0;
    for (let i = 0; i < RINGS; i++) this.rings[i] += (LUMP + 6 - i * 0.6 - this.rings[i]) * 0.45;
    return 'slump';
  }

  get over(): boolean {
    return this.left <= 0;
  }

  get quality(): number {
    const off = this.rings.reduce((sum, r, i) => sum + Math.abs(r - WANTED[i]), 0) / RINGS;
    return Math.max(0, Math.min(1, 1 - (off - 1) / 7));
  }
}
