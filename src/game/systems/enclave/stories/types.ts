import type { NeighbourId } from '../../../art/gali/neighbours.ts';
import type { PersonId } from '../../../art/enclave/people.ts';
import type { Effects } from '../../../life/effects.ts';
import type { SimState } from '../../../types.ts';
import type { Work } from '../../gali/handwork.ts';

/** Somebody who can be talked to here: a local, or a guest from the lane. */
export type Who = PersonId | 'pearls' | Extract<NeighbourId, 'qadir' | 'kanta' | 'pinky' | 'shabnam'>;

/** Lines belong to whoever the scene is with. `> ` hands one to Aman, and `kanta: ` to somebody else in it. */
export type Script = readonly string[];

export interface Option {
  label: string;
  says: Script;
  gain?: Effects;
  then?: (state: SimState) => SimState;
}

/** One scene of a story. */
export interface Beat {
  who: Who;
  /** Told to him until it happens. */
  next: string | ((state: SimState) => string);
  when?: (state: SimState) => boolean;
  says: Script;
  /** Something for his hands, in the middle of the talk. */
  work?: Work;
  /** Or something for his car: a turn round the fountain. */
  outing?: boolean;
  after?: Script;
  ask?: { title: string; options: readonly Option[] };
  gain?: Effects;
  then?: (state: SimState) => SimState;
  /** What the city says about it. */
  news?: { title: string; text: string };
}
