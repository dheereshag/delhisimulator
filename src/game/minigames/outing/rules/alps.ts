type Roll = () => number;
const clamp = (value: number, low = 0, high = 1): number => Math.max(low, Math.min(high, value));

// --- Down ---

export const PISTE = { w: 230, long: 2300, top: 150 } as const;
export type Bump = 'tree' | 'drift' | 'jump' | 'flag';
export interface Mark { kind: Bump; x: number; at: number; hit: boolean }

/** A red sledge, no brakes worth the name, and flags to go through. */
export class Run {
  x = PISTE.w / 2;
  at = 0;
  speed = 40;
  slide = 0;
  /** Seconds in the air, and seconds upside down. */
  air = 0;
  down = 0;
  time = 0;
  flags = 0;
  falls = 0;
  readonly marks: Mark[] = [];
  readonly gates: number;

  constructor(roll: Roll) {
    let x = PISTE.w / 2;
    for (let at = 220; at < PISTE.long - 80; at += 92) {
      x = clamp(x + (roll() - 0.5) * 130, 36, PISTE.w - 36);
      this.marks.push({ kind: 'flag', x, at, hit: false });
      const far = x > PISTE.w / 2 ? roll() * (x - 40) : x + 40 + roll() * (PISTE.w - x - 40);
      this.marks.push({ kind: roll() < 0.6 ? 'tree' : 'drift', x: far, at: at + 34, hit: false });
      if (roll() < 0.35) this.marks.push({ kind: 'jump', x: clamp(x + (roll() - 0.5) * 50, 24, PISTE.w - 24), at: at + 56, hit: false });
    }
    this.gates = this.marks.filter(({ kind }) => kind === 'flag').length;
  }

  get over(): boolean { return this.at >= PISTE.long || this.time > 60; }

  step(dt: number, steer: number, brake: boolean): Bump | null {
    this.time += dt;
    if (this.down > 0) {
      this.down -= dt;
      return null;
    }
    this.air = Math.max(0, this.air - dt);
    const grip = this.air ? 0.15 : 1;
    this.slide += (steer * 120 - this.slide) * Math.min(1, dt * 3.2 * grip);
    this.speed = clamp(this.speed + (brake ? -90 : 26) * dt, 30, PISTE.top);
    this.x = clamp(this.x + this.slide * dt, 12, PISTE.w - 12);
    const before = this.at;
    this.at += this.speed * dt;
    const met = this.marks.find(({ hit, at, x, kind }) => !hit && at > before - 4 && at <= this.at + 4 && Math.abs(x - this.x) < (kind === 'flag' ? 21 : kind === 'jump' ? 15 : 12));
    return met ? this.meet(met) : null;
  }

  private meet(mark: Mark): Bump | null {
    if (this.air && mark.kind !== 'flag') return null;
    mark.hit = true;
    if (mark.kind === 'flag') this.flags++;
    else if (mark.kind === 'jump') this.air = 0.75;
    else {
      this.falls++;
      this.down = mark.kind === 'tree' ? 1.4 : 0.6;
      this.speed = 34;
    }
    return mark.kind;
  }

  get quality(): number {
    const { at, flags, gates, falls, time } = this;
    return clamp(0.2 * Math.min(1, at / PISTE.long) + 0.65 * flags / gates + 0.15 * clamp((34 - time) / 12) - falls * 0.05);
  }
}

// --- The long horn ---

export interface Note { from: number; long: number; pitch: 0 | 1 | 2 | 3 }
const TUNE = [[0, 1.2], [1, 0.8], [2, 1.4], [1, 0.7], [2, 0.7], [3, 1.8], [2, 0.8], [1, 0.8], [0, 1.6], [1, 0.7], [3, 1.2], [2, 0.8], [0, 2]] as const;
const REST = 0.45;

/** Breath in, breath out, and four notes that are all there are. */
export class Horn {
  readonly notes: Note[] = [];
  now = -2.2;
  pitch = 0;
  breath = 1;
  blowing = false;
  good = 0;
  bad = 0;
  readonly long: number;

  constructor() {
    let from = 0;
    for (const [pitch, long] of TUNE) {
      this.notes.push({ from, long, pitch });
      from += long + REST;
    }
    this.long = from;
  }

  get over(): boolean { return this.now > this.long; }
  get note(): Note | undefined { return this.notes.find(({ from, long }) => this.now >= from - 0.12 && this.now < from + long + 0.08); }

  step(dt: number, blow: boolean): void {
    this.now += dt;
    this.blowing = blow && this.breath > 0.02;
    this.breath = clamp(this.breath + (this.blowing ? -0.26 : 0.75) * dt);
    const { note } = this;
    if (note && this.blowing && note.pitch === this.pitch) this.good += dt;
    else if (this.blowing || (note && this.now > note.from + 0.15 && this.now < note.from + note.long - 0.1)) this.bad += dt;
  }

  bend(by: 1 | -1): void { this.pitch = clamp(this.pitch + by, 0, 3); }

  get quality(): number {
    const whole = this.notes.reduce((sum, { long }) => sum + long, 0);
    return clamp(this.good / whole * 1.12 - this.bad / whole * 0.25);
  }
}
