import { registerAtlas } from '../art/landmarks/atlas.ts';
import { fauna } from '../art/landmarks/fauna.ts';
import { carried, folk } from '../art/landmarks/folk.ts';
import { Cat } from './crowd/cat.ts';
import { registerChatter } from './crowd/chatter.ts';
import { Delights } from './crowd/delights.ts';
import { Dogs } from './crowd/dogs.ts';
import { LIFE_ATLAS } from './crowd/figure.ts';
import { Herd } from './crowd/herd.ts';
import { Kites } from './crowd/kites.ts';
import { Pigeons } from './crowd/pigeons.ts';
import { Practice } from './crowd/practice.ts';
import { Scenes } from './crowd/scenes.ts';
import { Street, type Life } from './crowd/street.ts';
import { Strollers } from './crowd/strollers.ts';
import { Ducks, Monkeys, Parakeets, Peacock, Raptor, Squirrel } from './crowd/wildlife.ts';
import type { System, World } from './world.ts';

const LIVES = [Scenes, Strollers, Kites, Dogs, Herd, Monkeys, Ducks, Peacock, Parakeets, Cat, Delights, Practice] as const;

/** People, animals and birds beyond the market. */
export function createCrowd(world: World): System {
  let street: Street;
  let lives: Life[] = [];
  return {
    create() {
      registerAtlas(world.scene, LIFE_ATLAS, { ...folk, ...carried, ...fauna });
      registerChatter(world.scene);
      street = new Street(world);
      lives = [...LIVES.map(Kind => new Kind(street)), ...Pigeons.everywhere(street), ...Squirrel.everywhere(street), ...Raptor.everywhere(street)];
    },
    update(dt) {
      street.look();
      for (const life of lives) life.update(dt);
    },
    destroy() {
      for (const life of lives) life.destroy?.();
      lives = [];
    },
  };
}
