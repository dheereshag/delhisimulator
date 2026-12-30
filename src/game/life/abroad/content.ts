import type { IconId } from '../../art/icons.ts';
import type { ActId } from '../../minigames/outing/act.ts';
import type { StageAct } from '../../systems/trips/acts.ts';
import type { Effects } from '../effects.ts';
import type { Beat } from '../outings/letter.ts';
import type { FriendId } from '../social.ts';
import type { Season } from './sky.ts';

/** Offsets on the picture of a place, and hours of the day as [from, to]; a night runs past 24. */
type At = readonly [x: number, y: number];
type Hours = readonly [from: number, to: number];

export type Moment = 'hello' | 'thanks' | 'sorry' | 'tasty';
export interface Word { say: string; means: string; heard: string }

/** Something everybody there knows. First he gets it wrong, then he is asked. */
export interface Manner {
  id: string;
  title: string;
  wrong: readonly Beat[];
  ask: string;
  /** The first one is right. */
  options: readonly [right: string, wrong: string, worse: string];
  praise: string;
  again: string;
}

export interface Dish { id: string; name: string; price: number; icon: IconId; minutes: number; rich: number; protein: number; meal?: boolean; fun: number; hp: number; line: string }

export interface Counter {
  id: string;
  title: string;
  prompt: string;
  at: At;
  /** Where the voice behind the counter comes from. */
  from: At;
  who: string;
  hours: Hours;
  dishes: readonly Dish[];
  manner?: string;
  /** After this hour everything is half price, and somebody goes round with stickers. */
  cheap?: number;
}

export interface Deed {
  id: string;
  /** How the plan of the day calls it. */
  title: string;
  prompt: string;
  at: At;
  radius?: number;
  hours?: Hours;
  seasons?: readonly Season[];
  /** It can only happen when it is wet, or only when it is dry. */
  sky?: 'wet' | 'dry';
  price?: number;
  minutes: number;
  effects: Effects;
  /** What he says about it, a different one each day. */
  lines: readonly string[];
  /** Told before it happens. */
  say?: readonly Beat[];
  manner?: string;
  /** Both hands are needed. The effects are what a perfect go is worth. */
  act?: ActId;
  /** What he says when it went badly. */
  sorry?: string;
  cue?: string;
}

export interface Chapter { title: string; /** An id he must have done first, and how they put it. */ after?: string; hint?: string; say: readonly Beat[]; effects?: Effects; board?: string }

export interface Local {
  id: string;
  name: string;
  look: string;
  at: At;
  act: StageAct;
  hours: Hours;
  chapters: readonly Chapter[];
  /** For days on which they have already told him everything. */
  small: readonly string[];
  /** Runs the only place in this town where the lentils taste of home. */
  uncle?: boolean;
  /** What they write after he has gone home, and after how many days. */
  letters?: readonly (readonly [days: number, text: string])[];
}

export interface Ware { id: string; name: string; price: number; kg: number; for: FriendId | null; note: string; /** It hangs on the string in his room. */ board?: boolean }

/** Whoever stands here long enough, at the right hour, is told something. */
export interface Quiet { id: string; title: string; text: string; at: At; radius: number; seconds: number; hours?: Hours; seasons?: readonly Season[]; needs?: string; effects: Effects; cue?: string }

export interface Bed { name: string; price: number; at: At; prompt: string; line: string; early: string }
export interface Group { id: string; cast: readonly (readonly [who: string, x: number, y: number, act: StageAct])[]; hours: readonly Hours[]; roof?: boolean; calls?: readonly string[] }

/** All that can happen on one picture. */
export interface Content {
  words: Readonly<Record<Moment, Word>>;
  manners: readonly Manner[];
  counters: readonly Counter[];
  deeds: readonly Deed[];
  people: readonly Local[];
  wares: readonly Ware[];
  shop: { at: At; prompt: string; who: string };
  card: { at: At; price: number; words: string; reply: string };
  quiet: readonly Quiet[];
  bed: Bed;
  groups: readonly Group[];
  /** Strips where people walk, and how many of them. */
  lanes: readonly (readonly [from: number, to: number])[];
  busy: number;
}
