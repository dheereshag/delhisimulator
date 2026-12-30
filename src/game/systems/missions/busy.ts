import type { World } from '../world.ts';

/**
 * One thing at a time. Whoever can start something in the street says here how to find out whether it is in the middle
 * of it, and asks before it starts something new:
 *
 *   declare(world, 'encounter', () => !!playing?.met);
 *   if (othersBusy(world, 'encounter')) return;
 */
const known = new WeakMap<Phaser.Scene, Map<string, () => boolean>>();

export function declare(world: World, who: string, busy: () => boolean): void {
  const all = known.get(world.scene) ?? new Map<string, () => boolean>();
  known.set(world.scene, all.set(who, busy));
}

/** Whether anybody else is in the middle of something with him. */
export function othersBusy(world: World, who: string): boolean {
  return [...known.get(world.scene) ?? []].some(([id, busy]) => id !== who && busy());
}
