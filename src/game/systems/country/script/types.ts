import type { Effects } from '../../../life/effects.ts';
import type { SimState } from '../../../types.ts';
import type { Who } from '../cast.ts';

export interface Reply { label: string; says: string; effects?: Effects; does?: (state: SimState) => SimState }
/** One evening of somebody’s story. The next one waits for another day, and for `when`. */
export interface Chapter { says: string; replies: readonly Reply[]; when?: (state: SimState) => boolean }
/** Something to say on an ordinary day. The first that fits and has a reason goes before the rest. */
export interface Line { says: string; when: (state: SimState) => boolean }
export interface Part { hello: string; lines: readonly Line[]; idle: readonly string[]; story: readonly Chapter[] }
export type Script = Partial<Record<Who, Part>>;
