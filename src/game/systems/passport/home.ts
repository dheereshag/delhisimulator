import type { SimState } from '../../types.ts';
import { Hands } from '../gali/hands.ts';
import type { World } from '../world.ts';
import { Constable } from './home/constable.ts';
import { Goodbye } from './home/goodbye.ts';
import { HomePapers } from './home/papers.ts';
import { Postman } from './home/postman.ts';

/** Everything about it that happens in the lane: what lies under the bed, who knocks, and who brings it. */
export class Home {
  private readonly hands: Hands;
  private readonly papers: HomePapers;
  private readonly constable: Constable;
  private readonly postman: Postman;
  private readonly goodbye = new Goodbye();

  constructor(private readonly world: World) {
    this.hands = new Hands(world);
    this.postman = new Postman(world, this.goodbye);
    this.papers = new HomePapers(world, this.hands, () => this.postman.parcel());
    this.constable = new Constable(world, this.hands, this.goodbye);
  }

  time(before?: SimState): void {
    if (before && before.day !== this.world.state.day) this.hands.drop();
    this.constable.time();
    this.postman.time(before);
  }

  update(dt: number): void {
    this.hands.update(dt);
    this.constable.update();
    this.postman.update();
    this.goodbye.update(dt);
  }

  destroy(): void {
    this.hands.drop();
    for (const part of [this.papers, this.constable, this.postman, this.goodbye]) part.destroy();
  }
}
