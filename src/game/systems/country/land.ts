import { place } from '../../art/country/plan.ts';
import type { Hands } from '../gali/hands.ts';
import type { Point, Spot, World } from '../world.ts';
import type { Exits } from './exits.ts';
import type { Folk } from './folk.ts';
import type { Stage } from './stage.ts';
import type { Talk } from './talk.ts';
import type { Works } from './work/task.ts';

/** Everything a part of country life can use. */
export interface Land {
  readonly world: World;
  readonly stage: Stage;
  readonly folk: Folk;
  readonly talk: Talk;
  /** Work that takes the whole picture, and work that fits over his head. */
  readonly works: Works;
  readonly hands: Hands;
  readonly exits: Exits;
}

/** One part of country life: the road, the plot, the animals. */
export interface Part {
  update?(dt: number): void;
  /** After time has passed, or when he comes back. */
  refresh?(): void;
  light?(power: number): void;
  /** Whatever it has put on a road, on the map. */
  inTheWay?(): readonly Point[];
  /** He has gone somewhere else. */
  leave?(): void;
  destroy?(): void;
}

/** Something E works on, told its place on the plan. */
export const spot = ({ world }: Pick<Land, 'world'>, id: string, at: Point, radius: number, prompt: Spot['prompt'], use: () => void, more: Partial<Spot> = {}): Spot =>
  world.addSpot({ id: 'country-' + id, at: place(at), radius, prompt, use, ...more });

/** One matter that people come to him about, with a class of its own because there is so much of it. */
export abstract class Matter {
  protected readonly world: World;
  protected readonly talk: Talk;
  protected readonly folk: Folk;
  protected readonly works: Works;
  protected readonly hands: Hands;

  constructor(protected readonly land: Land) {
    ({ world: this.world, talk: this.talk, folk: this.folk, works: this.works, hands: this.hands } = land);
  }
}
