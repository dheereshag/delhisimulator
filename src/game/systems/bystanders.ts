import type Phaser from 'phaser';
import { folk } from '../art/landmarks/folk.ts';
import { speedOf } from '../riding.ts';
import { LIFE_ATLAS } from './crowd/figure.ts';
import type { Point, World } from './world.ts';

type Image = Phaser.GameObjects.Image;

const LARGE_ANIMAL = /^(cow|bull|dog)/;

/** What a picture shows, such as `cow-white`, whether it has a texture of its own or shares one. */
function nameOf({ texture, frame }: Image): string {
  return texture.key === LIFE_ATLAS ? String(frame.name).split(':')[0] : texture.key;
}

function showing(scene: Phaser.Scene, wanted: (name: string) => boolean): Image[] {
  return scene.children.list.filter((child): child is Image => {
    const image = child as Image;
    return image.visible && !!image.texture && !!image.frame && wanted(nameOf(image));
  });
}

/** People out for a walk or a chat away from the market. */
export const strangers = (scene: Phaser.Scene): Image[] => showing(scene, name => name in folk);

/** Whatever stands in the road and chews. */
export const cattle = (scene: Phaser.Scene): Image[] => showing(scene, name => /^(cow|bull)/.test(name));

/** Everybody a driver would rather not hit. */
export const pedestrians = (scene: Phaser.Scene): Image[] =>
  showing(scene, name => name in folk || name.startsWith('person-') || LARGE_ANIMAL.test(name));

/** The scooter is coming straight at this spot and will be there in less than half a second. */
export function inHisWay({ state, player, motion }: World, { x, y }: Point): boolean {
  const speed = speedOf(motion);
  if (!state.riding || speed < 60) return false;
  const [dx, dy] = [x - player.x, y - player.y];
  const ahead = (dx * motion.vx + dy * motion.vy) / speed;
  return ahead > 0 && ahead < 40 + speed * 0.35 && Math.abs(dy * motion.vx - dx * motion.vy) / speed < 20;
}
