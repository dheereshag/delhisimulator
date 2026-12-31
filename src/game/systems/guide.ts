import { engaged } from '../life/attention.ts';
import { stageAt } from '../places.ts';
import { declare } from './missions/busy.ts';
import { Guide } from './quests/arrow.ts';
import type { System, World } from './world.ts';

/** Shows the way to whatever is first in the list of objectives, and says when he has no time for anything new. */
export function createGuide(world: World): System {
  const guide = new Guide(world);
  return {
    create() {
      guide.build();
      declare(world, 'place', () => engaged(world.state, stageAt(world.player.x, world.player.y)));
    },
    update: dt => guide.update(dt),
    destroy: () => guide.destroy(),
  };
}
