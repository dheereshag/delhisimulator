import type { SimState } from '../../types.ts';

/** One corner of the roof. Built the first time he comes up. */
export interface Part {
  /** Only while he is up there. */
  update?(dt: number): void;
  /** After any amount of time, wherever he is. */
  time?(before: SimState): void;
  light?(day: number): void;
  /** He is somewhere else now, by the stairs or in some other way. */
  leave?(): void;
}
