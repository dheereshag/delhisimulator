import type { Effects } from '../../life/effects.ts';
import type { Ending, EncounterId } from '../../life/encounters.ts';
import type { SimState } from '../../types.ts';
import type { Act, Look } from './actor.ts';
import type { Stage } from './stage.ts';

/** Who says it and what they say. Nobody means Aman. */
export type Line = readonly [who: string, words: string];

/** Offsets are from the middle of the ground the scene is set on. */
export interface Person { look: Look; x: number; y: number; name: string; act?: Act }
export interface Thing {
  /** Picture in art/encounters.ts, and which of its frames. */
  art: string;
  frame?: number;
  x: number;
  y: number;
  /** Nobody walks through it. */
  solid?: boolean;
  /** Lies on the ground, under everybody. */
  flat?: boolean;
  /** Hangs over everybody. */
  over?: boolean;
  /** Halo after dark. */
  glow?: number;
}

export interface Finish extends Ending {
  /** What people say afterwards, one after another. */
  says?: readonly Line[];
  /** Only offered when this is true. */
  when?: (state: SimState) => boolean;
  /** Something he does himself. It has to call `stage.end`, and what it costs is paid then. */
  play?: (stage: Stage) => void;
  /** What moves before a word is said, and what moves after. */
  first?: (stage: Stage) => void;
  then?: (stage: Stage) => void;
}

export interface Scene {
  people: Readonly<Record<string, Person>>;
  things?: Readonly<Record<string, Thing>>;
  /** Called out when he comes near. */
  hail: Line;
  /** Whom or what E works on, and what it offers. */
  talk: readonly [who: string, prompt: string];
  /** The question, over whoever he is talking to. Without one, E goes straight to `use`. */
  asks?: string;
  /** The question is what he sees, and nobody says it. */
  seen?: boolean;
  use?: (stage: Stage) => void;
  endings: Readonly<Record<string, Finish>>;
  /** Sets things moving before he gets there. */
  begin?: (stage: Stage) => void;
}

export type Scenes = Partial<Record<EncounterId, Scene>>;

/** Shorthand for the rewards that most kindnesses have. */
export const warm = (fun: number, charm = 4, more: Effects = {}): Effects => ({ fun, xp: { charm }, ...more });
