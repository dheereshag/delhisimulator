import type { GiftId } from './gifts.ts';
import type { SpotId } from './spots.ts';
import type { Sky } from '../../weather.ts';
import type { SimState } from '../../types.ts';
import type { Effects } from '../effects.ts';
import type { FriendId } from '../social.ts';
import type { Work } from '../../systems/gali/handwork.ts';

/** What a line can depend on. */
export interface Now {
  state: SimState;
  hour: number;
  sky: Sky;
  cold: boolean;
  /** Which answer he once gave, or undefined. */
  chose: (key: string) => number | undefined;
  /** Whether a friend's story has got this far. */
  told: (id: FriendId, scenes: number) => boolean;
}
export type When = (now: Now) => boolean;

/** What he can say, what comes back, and how much they like him for it: 0, 1 or 2. */
export type Reply = readonly [label: string, answer: string, liking: 0 | 1 | 2];

/** One small conversation. */
export interface Talk {
  id: string;
  say: string;
  replies: readonly Reply[];
  when?: When;
}

export type NoticeId = 'birthday' | 'festival' | 'leg' | 'dirty' | 'sick' | 'rain' | 'fog' | 'heat' | 'cold' | 'formal' | 'kurta' | 'dog' | 'broke' | 'tired' | 'happy' | 'late' | 'early';

/** Lines of a scene. A plain string is said by whoever the story is about, `me` is Aman, and `*` is what happens. */
export type Beat = string | Partial<Record<FriendId | 'me' | '*', string>> | Question;
export interface Question { ask: string; replies: readonly Reply[] }

interface StepBase {
  /** What he has to do, for the objectives. */
  goal: string;
  at?: SpotId;
  hours?: readonly [from: number, to: number];
  on?: 'sunday' | 'weekdays';
  beats?: readonly Beat[];
  /** Friends who are there as well. */
  with?: readonly FriendId[];
  minutes?: number;
  gives?: Effects;
}
/** Find them and listen. */
export interface Meet extends StepBase { do: 'meet' }
/** Go somewhere alone and do something there. `price` comes out of his pocket. */
export interface Errand extends StepBase { do: 'errand'; at: SpotId; prompt: string; price?: number; icon?: string }
/** They come along, on foot or on the back seat. `from` is where they wait for him, unless they are with him already.
 * `onFoot` is what they say instead when he has come without the scooter. */
export interface Along extends StepBase { do: 'along'; at: SpotId; from?: SpotId; lines: readonly string[]; onFoot?: readonly string[] }
/** Look in several places. It is always in the last one. */
export interface Search extends StepBase { do: 'search'; places: readonly { at: SpotId; line: string }[]; prompt: string }
/** Something his hands have to do beside them. */
export interface Handiwork extends StepBase { do: 'work'; at: SpotId; prompt: string; work: Work }
/** It happens on the phone. */
export interface PhoneCall extends StepBase { do: 'phone' }
export type Step = Meet | Errand | Along | Search | Handiwork | PhoneCall;

export interface Scene {
  title: string;
  hearts: number;
  /** The message that asks him to come. */
  invite: string;
  steps: readonly Step[];
  /** On top of the hearts every scene is worth. */
  gives?: Effects;
}

/** Something he may ask for once they know him well enough. */
export interface Perk {
  hearts: 3 | 6 | 9;
  label: string;
  /** What it does, with its numbers. */
  note: string;
  /** Days until he can ask again. */
  every: number;
  /** How long it takes him, when it is work. */
  minutes?: number;
  says: string;
  effects?: Effects;
  does?: 'grace' | 'phone' | 'scooter' | 'petrol' | 'leg';
}

export interface Person {
  /** Who they are, in half a line, for the phone. */
  about: string;
  /** Day of the 56-day year. */
  birthday: number;
  hello: Question;
  talks: readonly Talk[];
  /** Said before the conversation when it fits. */
  notices: Partial<Record<NoticeId, string>>;
  /** For the rest of the day. */
  idle: readonly string[];
  loves: readonly GiftId[];
  likes: readonly GiftId[];
  /** What they say to a present: loved, liked, accepted. */
  thanks: readonly [string, string, string];
  perks: readonly [Perk, Perk, Perk];
  story: readonly Scene[];
}
