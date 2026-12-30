import type { AudioEngine } from '../../audio.ts';
import type { Tone } from '../../bridge.ts';
import type { Bits } from './bits.ts';
import type { Contest } from './contest.ts';
import type { Crowd } from './crowd.ts';
import type { Vec } from './field.ts';
import type { Action, Hands } from './hands.ts';
import type { Lens } from './lens.ts';
import type { Marks } from './marks.ts';
import type { Stage } from './stage.ts';
import type { Troupe } from './troupe.ts';

/** One stretch of the evening: the toss, a ball, the change of innings, the result. */
export interface Phase {
  /** `dt` runs slower in slow motion, `real` does not. */
  update(dt: number, real: number): void;
  press(action: Action): void;
}

/** Everything the phases share. The scene is the only one that makes it. */
export interface Show {
  readonly contest: Contest;
  readonly stage: Stage;
  readonly troupe: Troupe;
  readonly crowd: Crowd;
  readonly bits: Bits;
  readonly marks: Marks;
  readonly lens: Lens;
  readonly hands: Hands;
  readonly audio: AudioEngine;
  /** The line at the bottom of the screen. */
  say(line: string): void;
  /** Very large letters. The same word twice in a row still counts as new. */
  shout(word: string, tone?: Tone): void;
  /** Words over somebody's head. */
  call(words: string, at: Vec, tone?: Tone): void;
  /** Brings the figures at the top and the blackboard up to date. */
  tally(): void;
  go(phase: Phase): void;
  /** Whatever comes after a finished ball. */
  next(): void;
  /** Something for the report: a window, a six. */
  count(what: 'windows' | 'sixes' | 'wickets' | 'catches'): void;
  leave(): void;
}
