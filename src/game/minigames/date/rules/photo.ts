import { between, clamp, oneOf, type Roll } from './shared.ts';

const TIME = 36;
const SHOTS = 3;
export type Mood = 'ready' | 'blink' | 'away' | 'yawn';
interface Sitter { mood: Mood; left: number }

/** Nobody can keep their eyes open for longer than somebody else can. */
export class Photo {
  time = 0;
  readonly sitters: Sitter[];
  readonly taken: number[] = [];
  private readonly roll: Roll;

  constructor(roll: Roll, count: number) {
    this.roll = roll;
    this.sitters = Array.from({ length: count }, () => ({ mood: 'away' as Mood, left: between(roll, 0.4, 2) }));
  }

  step(dt: number): void {
    if (this.over) return;
    this.time += dt;
    for (const sitter of this.sitters) {
      sitter.left -= dt;
      if (sitter.left > 0) continue;
      const ready = sitter.mood !== 'ready';
      sitter.mood = ready ? 'ready' : oneOf(this.roll, ['blink', 'away', 'yawn'] as const);
      // The more of them there are, the longer each one has to hold still for it to be possible at all.
      sitter.left = ready ? between(this.roll, 1.3, 2.4) * (0.7 + this.sitters.length * 0.17) : between(this.roll, 0.35, sitter.mood === 'blink' ? 0.6 : 1.1);
    }
  }

  get ready(): number { return this.sitters.filter(({ mood }) => mood === 'ready').length; }

  shoot(): number | null {
    if (this.over) return null;
    const share = this.ready / this.sitters.length;
    this.taken.push(share);
    return share;
  }

  get left(): number { return SHOTS - this.taken.length; }
  get over(): boolean { return this.left <= 0 || this.time >= TIME; }
  /** One good one is all anybody keeps. */
  get quality(): number { return clamp(Math.max(0, ...this.taken.map(share => share === 1 ? 1 : share * 0.6))); }
}
