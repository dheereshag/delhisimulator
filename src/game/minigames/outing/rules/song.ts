export type Hand = 'left' | 'right';
export interface Note { at: number; hand: Hand; hit: 'good' | 'fair' | 'miss' | null }

export const BEAT = 0.56;
/** Seconds either side of the beat. */
export const WINDOW = { good: 0.08, fair: 0.17 } as const;
/** Two bars to listen, then four bars that get fuller. One letter is half a beat. */
const BARS = ['l...r...l...r...', 'l...r...l...r.r.', 'l...r.l.l...r...', 'l.l.r...l.l.r.r.', 'l..lr...l..lr.r.', 'l.rlr.l.l.rlr.r.', 'l...r...llr.l...'] as const;
const LEAD = 3 * BEAT;

export const song = (): Note[] => BARS.flatMap((bar, b) => [...bar].flatMap((mark, i): Note[] =>
  mark === '.' ? [] : [{ at: LEAD + (b * 8 + i / 2) * BEAT, hand: mark === 'l' ? 'left' : 'right', hit: null }]));

/** Kabir plays. All he needs is somebody who knows where one is. */
export class Song {
  readonly notes = song();
  now = 0;
  streak = 0;
  longest = 0;

  step(dt: number): number {
    this.now += dt;
    const late = this.notes.filter(({ at, hit }) => !hit && this.now - at > WINDOW.fair);
    for (const note of late) note.hit = 'miss';
    if (late.length) this.streak = 0;
    return late.length;
  }

  /** Null when there was nothing there to hit. */
  strike(hand: Hand): 'good' | 'fair' | null {
    const note = this.notes.find(each => !each.hit && each.hand === hand && Math.abs(each.at - this.now) <= WINDOW.fair);
    if (!note) {
      this.streak = 0;
      return null;
    }
    note.hit = Math.abs(note.at - this.now) <= WINDOW.good ? 'good' : 'fair';
    this.longest = Math.max(this.longest, ++this.streak);
    return note.hit;
  }

  get over(): boolean {
    return this.now > this.notes.at(-1)!.at + 1;
  }

  get quality(): number {
    const worth = { good: 1, fair: 0.6, miss: 0 };
    return this.notes.reduce((sum, { hit }) => sum + (hit ? worth[hit] : 0), 0) / this.notes.length;
  }
}
