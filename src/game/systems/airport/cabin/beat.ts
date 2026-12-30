import type { Column } from '../../../art/plane/cabin.ts';
import type { Flyer } from '../people.ts';
import type { World } from '../../world.ts';

/** What a moment of the flight may use. */
export interface Aboard {
  world: World;
  column: Column;
  /** The man who has the other armrest. */
  neighbour: Flyer;
  /** What he is called over a bubble: his name and his seat. */
  beside: string;
  child: Flyer;
  stewardess: Flyer;
  /** Shakes the plane, 0 to 1. */
  rough: number;
  /** How far the journey has come, 0 to 1. */
  share: number;
}

/** One thing that happens between two clouds. It calls `done` itself. */
export interface Beat { update?(dt: number): void; destroy?(): void }
export type MakeBeat = (aboard: Aboard, done: () => void) => Beat;
