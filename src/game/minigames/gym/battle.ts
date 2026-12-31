import { clamp, Drill, ease, type Hands } from './drill.ts';

/** Seconds a wave needs to reach the wall. */
export const TRAVEL = 0.75;
export interface Wave { age: number; size: number; side: 1 | -1; rung: boolean }

/** Up, down, up, down. The rope has a rhythm of its own, and everything goes well as soon as he finds it. */
export class Battle extends Drill {
  /** -1 down to 1 up, for his left hand. The right one does the opposite. */
  hand = 0;
  /** How big the waves have become. */
  swing = 0.15;
  waves: Wave[] = [];
  last: 'up' | 'down' | null = null;
  private since = 1;

  get beatLength(): number {
    return 0.2 + this.setup.load * 0.0036;
  }

  /** How big a wave has to be when it arrives. */
  get need(): number {
    return 0.55;
  }

  protected move(dt: number, { pressed }: Hands): void {
    this.since += dt;
    for (const key of pressed) if (key === 'up' || key === 'down') this.whip(key);
    this.hand = ease(this.hand, this.last === 'up' ? 1 : this.last === 'down' ? -1 : 0, 16, dt);
    this.swing = Math.max(0, this.swing - (0.16 + 0.22 * this.setup.strain + 0.12 * this.time / 30) * dt);
    this.travel(dt);
    this.breath = 0.5 + 0.5 * Math.sin(this.time * 6);
    this.strainNow = clamp(this.setup.strain * (0.4 + 0.5 * this.time / 26));
    if (this.time > 34) this.end();
  }

  private whip(key: 'up' | 'down'): void {
    if (key === this.last) {
      this.swing *= 0.6;
      this.marks.push(0.1);
      return this.beat('trip', 0.3);
    }
    const off = Math.abs(this.since - this.beatLength) / this.beatLength;
    const good = clamp(1.2 - off * (this.setup.coach ? 1.2 : 1.6));
    if (this.last) this.marks.push(good);
    this.swing = clamp(this.swing + 0.2 * good - 0.05);
    this.last = key;
    this.since = 0;
    this.waves.push({ age: 0, size: this.swing, side: key === 'up' ? 1 : -1, rung: false });
    this.beat('whip', 0.3 + 0.5 * this.swing);
  }

  private travel(dt: number): void {
    for (const wave of this.waves) {
      wave.age += dt;
      if (wave.age < TRAVEL || wave.rung) continue;
      wave.rung = true;
      if (wave.size < this.need || this.over) continue;
      this.reps++;
      this.beat('bell', wave.size);
      if (this.reps >= this.setup.goal) this.end();
    }
    this.waves = this.waves.filter(({ age }) => age < TRAVEL * 1.3);
  }

  hint(): string {
    if (!this.last) return 'One arm up, one arm down: ↑ ↓ ↑ ↓';
    return this.swing < 0.35 ? 'Find the rope’s own rhythm: ↑ ↓ ↑ ↓' : this.swing < this.need ? 'Bigger. The wave has to reach the bells' : 'That is it. Do not change anything';
  }
}
