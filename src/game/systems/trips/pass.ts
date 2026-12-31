import type { SimState } from '../../types.ts';
import type { World } from '../world.ts';

/** Time goes by in the dark. Until the light comes back, no key may begin or buy anything. */
export function pass(world: World, change: (state: SimState) => SimState, then: () => void): void {
  world.occupy(true);
  world.pass(change, () => {
    world.occupy(false);
    then();
  });
}
