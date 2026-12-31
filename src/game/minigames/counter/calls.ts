import type { PaperId } from '../../life/papers.ts';
import type { NeedId } from '../../life/papers/folder.ts';

/** Nobody at Counter B has ever asked for a thing by its name. */
export const PHRASES: Record<NeedId, readonly string[]> = {
  identity: ['Who are you. On paper.', 'Something with your face and a number.', 'The small plastic one.'],
  born: ['Were you born? Prove it.', 'The one with the date.', 'Date of birth. Not the cake, the paper.'],
  address: ['Where do you live. Now, not then.', 'Something with the lane on it.', 'Address. The new one, not the old one.'],
  photos: ['Ears.', 'You, twice.', 'The two of you.'],
  copies: ['All of that again, in grey.', 'Copies. Signed.', 'The same, but worse.'],
};

export const SECONDS = 12;
export const MOST_WRONG = 3;

export interface Asked { need: NeedId; words: string; answers: readonly PaperId[] }
export type CallEvent = 'right' | 'wrong' | 'late' | 'none' | 'done';

/** The folder against the clock: one question, one sleeve, twelve seconds. */
export class Calls {
  at = 0;
  sleeve = 0;
  left = SECONDS;
  wrong = 0;
  seconds = 0;
  /** Questions he had nothing for. */
  gaps = 0;

  readonly asked: readonly Asked[];
  readonly sleeves: readonly PaperId[];

  constructor(asked: readonly Asked[], sleeves: readonly PaperId[]) {
    this.asked = asked;
    this.sleeves = sleeves;
  }

  get now(): Asked | null {
    return this.asked[this.at] ?? null;
  }
  get over(): boolean {
    return !this.now;
  }

  flip(by: -1 | 1): void {
    const { length } = this.sleeves;
    if (length) this.sleeve = (this.sleeve + by + length) % length;
  }

  step(dt: number): CallEvent[] {
    if (this.over) return [];
    this.seconds += dt;
    this.left -= dt;
    if (this.left > 0) return [];
    this.wrong++;
    return ['late', ...this.next()];
  }

  slide(): CallEvent[] {
    const { now } = this;
    if (!now) return [];
    if (now.answers.includes(this.sleeves[this.sleeve])) return ['right', ...this.next()];
    this.wrong++;
    this.left = Math.max(1.5, this.left - 3);
    return ['wrong'];
  }

  /** “I do not have it.” True, or a waste of twelve good seconds. */
  shrug(): CallEvent[] {
    const { now } = this;
    if (!now) return [];
    if (now.answers.some(id => this.sleeves.includes(id))) {
      this.wrong++;
      return ['wrong'];
    }
    this.gaps++;
    return ['none', ...this.next()];
  }

  private next(): CallEvent[] {
    this.at++;
    this.left = SECONDS;
    return this.over ? ['done'] : [];
  }
}
