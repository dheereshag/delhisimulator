import { FoodStreet } from './treats/street.ts';
import type { System, World } from './world.ts';

/** Everything he can put in his mouth on Food Street, and everybody who has an opinion about it. */
export function createTreats(world: World): System {
  let street: FoodStreet;
  return {
    create: () => { street = new FoodStreet(world); },
    update: dt => street.update(dt),
    destroy: () => street.destroy(),
  };
}
