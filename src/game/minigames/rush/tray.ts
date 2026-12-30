export const TRAY = 12;
/** Share of each step along the tray that is glass, not gap. */
export const MOUTH = 0.64;
const LEAD = 1.8;
const SPEED = { from: 1.35, gain: 0.05 } as const;
const FULL = 0.6;
/** Pouring starts and stops a little early or late, and that is fine. */
const FORGIVE = 0.07;

export type TrayEvent = { type: 'filled'; glass: number; well: boolean } | { type: 'dribble' };

/** Twelve glasses for the office, filled in one walk along the tray: hold over a glass, let go over a gap. */
export class Tray {
  readonly fills: number[] = Array.from({ length: TRAY }, () => 0);
  /** Where the spout is, in glasses from the left edge. */
  at = -LEAD;
  dribbles = 0;
  private wet = 0;
  private readonly quick: number;

  /** `quick` is how much faster than the first one of the day. */
  constructor(quick = 1) {
    this.quick = quick;
  }

  /** The glass under the spout, or null over a gap. */
  get glass(): number | null {
    const i = Math.floor(this.at);
    return i >= 0 && i < TRAY && this.at - i < MOUTH ? i : null;
  }

  get over(): boolean {
    return this.at >= TRAY + 0.4;
  }

  get filled(): number {
    return this.fills.filter(fill => fill >= FULL).length;
  }

  step(dt: number, pouring: boolean): TrayEvent[] {
    const before = this.at;
    const stride = dt * this.quick * (SPEED.from + Math.max(0, before) * SPEED.gain);
    this.at += stride;
    const { glass } = this;
    if (pouring && glass !== null) this.fills[glass] += stride / MOUTH;
    return [...this.spill(stride, pouring), ...this.finished(before)];
  }

  private spill(stride: number, pouring: boolean): TrayEvent[] {
    const wet = pouring && this.glass === null && this.at > 0 && this.at < TRAY;
    this.wet = wet ? this.wet + stride : 0;
    if (this.wet < FORGIVE + 0.1) return [];
    this.wet = -1;
    this.dribbles++;
    return [{ type: 'dribble' }];
  }

  private finished(before: number): TrayEvent[] {
    const i = Math.floor(before);
    const passed = i >= 0 && i < TRAY && before - i < MOUTH && this.at - i >= MOUTH;
    return passed && this.fills[i] >= FULL ? [{ type: 'filled', glass: i, well: this.fills[i] >= 1 - FORGIVE * 2 }] : [];
  }
}
