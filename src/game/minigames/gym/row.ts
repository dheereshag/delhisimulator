import { clamp, Drill, ease, spent, type Hands, type Key } from './drill.ts';

type Phase = 'catch' | 'legs' | 'back' | 'arms' | 'glide';
const NEXT: Record<'catch' | 'legs' | 'back', { key: Key; phase: Phase }> = {
  catch: { key: 'right', phase: 'legs' }, legs: { key: 'up', phase: 'back' }, back: { key: 'left', phase: 'arms' },
};
/** Seconds each part takes before the next one should begin. */
const DRIVE = 0.42;
const GLIDE = 1.15;
/** Below this the handle moves and the boat does not. */
const MOVES = 0.35;
/** Seconds in which a good rower is done. */
const PIECE = 27;

/** Legs, back, arms, and then the same things in the wrong order at half the speed. */
export class Row extends Drill {
  /** All 0 to 1: legs straight, back leaning, handle at the ribs. */
  legs = 0;
  back = 0;
  arms = 0;
  phase: Phase = 'catch';
  /** Metres, and those of last time's boat. */
  metres = 0;
  ghost = 0;
  pace = 0;
  private since = 0;
  private quality: number[] = [];

  protected move(dt: number, { pressed }: Hands): void {
    this.since += dt;
    for (const key of pressed) if (key === 'left' || key === 'right' || key === 'up') this.pressed(key);
    if (this.phase !== 'glide' && this.phase !== 'catch' && this.since > DRIVE * 2.6) this.next(0);
    if (this.phase === 'glide' && this.since >= GLIDE) this.become('catch');
    this.pose(dt);
    this.pace = ease(this.pace, 0, 0.42, dt);
    this.metres += this.pace * dt * 6;
    this.ghost += (0.52 + 0.06 * Math.sin(this.time * 2)) * dt * 6;
    this.breath = ease(this.breath, this.phase === 'glide' || this.phase === 'catch' ? 0.95 : 0.1, 3, dt);
    this.strainNow = clamp(0.25 + 0.4 * this.setup.strain * (this.phase === 'glide' ? 0.5 : 1) + this.time / this.limit * 0.3);
  }

  /** Where the seat is, for the timing of the next part. 0 is exactly right. */
  private get off(): number {
    return this.phase === 'catch' ? this.since - 0.1 : this.since - DRIVE;
  }

  private pressed(key: Key): void {
    if (this.phase === 'glide') {
      if (key === 'right') this.quality.push(0.2);
      return;
    }
    if (this.phase === 'arms') return;
    const { key: right } = NEXT[this.phase];
    if (key !== right) return this.miss();
    this.next(clamp(1.15 - Math.abs(this.off) / (this.setup.coach ? 0.42 : 0.34)));
  }

  private miss(): void {
    this.quality.push(0);
    this.beat('clang', 0.3, 'Legs, back, arms');
  }

  private next(quality: number): void {
    this.quality.push(quality);
    const { phase } = NEXT[this.phase as keyof typeof NEXT] ?? { phase: 'glide' as Phase };
    this.become(this.phase === 'arms' ? 'glide' : phase);
    this.beat('tick', quality);
    this.pace = Math.min(1.1, this.pace + 0.17 * quality * (0.75 + 0.35 * this.setup.strain));
  }

  private become(phase: Phase): void {
    this.phase = phase;
    this.since = 0;
  }

  private pose(dt: number): void {
    if (this.phase === 'arms' && this.since > 0.3) return this.finishStroke();
    const pulling = this.phase !== 'glide' && this.phase !== 'catch';
    const t = this.phase === 'glide' ? this.since / GLIDE : 0;
    this.legs = pulling ? ease(this.legs, 1, 8, dt) : this.phase === 'glide' ? 1 - clamp((t - 0.35) / 0.65) : 0;
    this.back = ease(this.back, this.phase === 'back' || this.phase === 'arms' || (this.phase === 'glide' && t < 0.18) ? 1 : 0, 9, dt);
    this.arms = ease(this.arms, this.phase === 'arms' ? 1 : 0, 12, dt);
  }

  private finishStroke(): void {
    const mean = this.quality.reduce((sum, q) => sum + q, 0) / this.quality.length * (1 - spent(this.setup, clamp(this.time / PIECE)));
    this.quality = [];
    this.become('glide');
    this.beat('whip', mean);
    if (mean >= MOVES) return this.rep(mean);
    this.marks.push(mean);
    this.beat('half', 1, 'The boat stayed where it was');
  }

  hint(): string {
    switch (this.phase) {
      case 'legs': return 'Legs nearly straight: ↑ to lean back';
      case 'back': return 'Leaning: ← to pull with the arms';
      case 'catch': return '→ to push with the legs';
      default: return 'Glide. Wait for the seat to come all the way in';
    }
  }
}
