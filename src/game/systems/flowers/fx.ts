import type Phaser from 'phaser';
import { heart, petal, stem } from '../../art/flowers.ts';
import type { Kind } from '../../life/flowers.ts';
import { registerSprite } from '../../textures.ts';
import { DEPTH_AIR } from '../depth.ts';
import type { Point, World } from '../world.ts';

const FLIGHT = 420;

export function stemTexture(scene: Phaser.Scene, kind: Kind): string {
  const key = 'stem-' + kind;
  registerSprite(scene, key, stem(kind));
  return key;
}

/** A few petals, falling to the ground in no hurry. */
export function petals({ scene }: World, kind: Kind, { x, y }: Point, count = 5): void {
  const key = 'petal-' + kind;
  registerSprite(scene, key, petal(kind));
  for (let i = 0; i < count; i++) {
    const image = scene.add.image(x + i * 3 - count, y, key, i % 3).setDepth(DEPTH_AIR);
    const side = i % 2 ? 1 : -1;
    scene.tweens.add({ targets: image, x: image.x + side * (4 + i * 2), duration: 450, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
    scene.tweens.add({ targets: image, y: y + 16 + i % 3 * 2, duration: 1300 + i * 130, ease: 'Sine.easeIn', onUpdate: ({ progress }) => { image.setFrame(Math.floor(progress * 9 + i) % 3); },
      onComplete: () => image.destroy() });
  }
}

export function hearts({ scene }: World, { x, y }: Point): void {
  registerSprite(scene, 'flower-heart', heart);
  [0, 1].forEach(i => {
    const image = scene.add.image(x + i * 7 - 3, y - 26, 'flower-heart').setDepth(DEPTH_AIR).setAlpha(0);
    scene.tweens.add({ targets: image, alpha: 1, duration: 160, delay: i * 240 });
    scene.tweens.add({ targets: image, y: image.y - 13, duration: 1100, delay: i * 240, ease: 'Sine.easeOut', onComplete: () => image.destroy() });
  });
}

/** Something small goes from one hand to another, in a low bow. */
export function pass({ scene }: World, image: Phaser.GameObjects.Image, from: Point, to: () => Point, done: () => void): void {
  const way = { t: 0 };
  scene.tweens.add({
    targets: way, t: 1, duration: FLIGHT, ease: 'Sine.easeInOut', onComplete: done,
    onUpdate: () => {
      const { x, y } = to();
      image.setPosition(Math.round(from.x + (x - from.x) * way.t), Math.round(from.y + (y - from.y) * way.t - 7 * Math.sin(way.t * Math.PI)));
    },
  });
}
