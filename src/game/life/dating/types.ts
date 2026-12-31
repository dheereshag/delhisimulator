import type { SpotId } from '../stories/spots.ts';
import type { KindId } from './kinds.ts';
import type { SetId, Told } from './script.ts';
import type { TALKS } from './feelings.ts';
import type { WomanId } from './state.ts';

/** Something she tells him, and the evening on which it turns out whether he was listening. */
export interface Fact {
  id: string;
  /** What he would write down, if he wrote things down. */
  note: string;
  tells: readonly string[];
  back: string;
  right: readonly [label: string, answer: string];
  wrong: readonly [label: string, answer: string];
  honest?: string;
}
export interface Question { id: string; ask: string; replies: readonly Told[] }

type Hours = readonly [from: number, to: number, at: SpotId | 'fair'];
export type Trouble = 'late' | 'work' | 'lie' | 'turn' | 'money';

/** How much she minds each thing, 0 to 2. */
export interface Cares { late: number; clean: number; kind: number; truth: number; bribes: number; debt: number; work: number }

export interface Woman {
  id: WomanId;
  name: string;
  age: number;
  job: string;
  about: string;
  /** Pitch of the soft note under her words. */
  voice: number;
  cares: Cares;
  loves: readonly KindId[];
  dreads: readonly KindId[];
  /** Hours in which she is at work, by whether it is Sunday. */
  busy: { weekday: readonly (readonly [number, number])[]; sunday: readonly (readonly [number, number])[] };
  /** Where she can be met by chance. Friends from the office have their own hours already. */
  about_town: { weekday: readonly Hours[]; sunday: readonly Hours[] };
  /** How they meet, how long that takes, and the only places where it can happen. */
  meet: { set: SetId; minutes: number; at: readonly (SpotId | 'fair')[]; prompt: string; beats: readonly (string | Question)[] };
  facts: readonly Fact[];
  questions: readonly Question[];
  talks: Record<typeof TALKS[number], Question>;
  /** Her own work, week by week, whether he is there or not. */
  goal: { title: string; steps: readonly string[] };
  friend: { name: string; beats: readonly (string | Question)[] };
  parents: { names: string; beats: readonly (string | Question)[] };
  mum: string;
  quarrels: Record<Trouble, { text: string; ask: Question }>;
  says: {
    yes: readonly string[]; busy: string; notYet: string; no: string; early: readonly string[]; late: string; gone: string;
    good: readonly string[]; poor: string; morning: readonly string[]; hush: string; over: string; ended: string;
    well: readonly string[]; fine: readonly string[]; badly: readonly string[]; dirty: readonly string[]; dressed: string; hand: string; quiet: string;
  };
  together: Question;
  movingIn: string;
  marry: { yes: string; notYet: string; place: string };
  vow: string;
  home: readonly string[];
}
