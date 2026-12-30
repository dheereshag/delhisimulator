import { isDone } from '../../life/missions.ts';
import type { World } from '../world.ts';

/**
 * Nobody can be in two places. Whoever a mission puts on its own stage is lent to it, and the lane and the village ask
 * here before they send somebody to where he usually is at this hour.
 */
const lent = new WeakMap<Phaser.Scene, Set<string>>();

const lentIn = ({ scene }: World): Set<string> => {
  const all = lent.get(scene) ?? new Set<string>();
  lent.set(scene, all);
  return all;
};
export const lend = (world: World, who: string): void => void lentIn(world).add(who);
export const giveBack = (world: World, who: string): void => void lentIn(world).delete(who);

/** The nurse has taken her bag to Canada, and does not come home from nights any more. */
const emigrated = ({ state }: World, who: string): boolean => who === 'leela' && isDone(state, 'kilos');

export const elsewhere = (world: World, who: string): boolean => lentIn(world).has(who) || emigrated(world, who);
