import type Phaser from 'phaser';
import { oddments } from '../../art/homes.ts';
import type { CastId } from '../../art/gig/cast.ts';
import { friends } from '../../art/friends.ts';
import type { FriendId } from '../../life/social.ts';
import { registerSprite } from '../../textures.ts';
import { Bystander } from '../gig/bystander.ts';
import type { Line } from '../office/script.ts';
import type { Point, World } from '../world.ts';

export type Oddment = keyof typeof oddments;

/** One of the small things of this feature, standing with its feet at a point. */
export function prop(world: World, id: Oddment, { x, y }: Point, depth = y): Phaser.GameObjects.Image {
  registerSprite(world.scene, id, oddments[id]);
  return world.scene.add.image(Math.round(x), Math.round(y), id, 0).setOrigin(0.5, 1).setDepth(depth);
}

/** Mr. Bittu of Dream Address Property, who has never shown anybody a small room. */
export const BITTU = 'Bittu, property dealer';
export function bittu(world: World, at: Point): Bystander {
  registerSprite(world.scene, 'homes-bittu', oddments['homes-bittu']);
  const man = new Bystander(world, 'bunty', at);
  man.sprite.setTexture('homes-bittu', 0);
  return man;
}

export const person = (world: World, cast: CastId, at: Point): Bystander => new Bystander(world, cast, at);

/** Neighbours have faces of their own in the lane. The other six come as they look on the street. */
const FACES: Partial<Record<FriendId, CastId>> = { aunty: 'aunty', uncle: 'uncle', general_store: 'gupta', mobile_shop: 'raju', chai_tapri: 'raghu', mom: 'mother', guddi: 'girl' };

/** A friend who is standing in his living room. */
export function friend(world: World, id: FriendId, at: Point): Bystander {
  const man = new Bystander(world, FACES[id] ?? 'lad', at);
  const key = `person-out-${id}`;
  if (!Object.hasOwn(friends, key)) return man;
  registerSprite(world.scene, 'homes-' + key, friends[key as keyof typeof friends]);
  man.sprite.setTexture('homes-' + key, 0);
  return man;
}

/** Lines of a scene. One that begins with ">" is his own. */
export function lines(by: Line['by'], texts: readonly string[]): Line[] {
  return texts.map(text => text.startsWith('> ') ? { text: text.slice(2) } : { text, by });
}
