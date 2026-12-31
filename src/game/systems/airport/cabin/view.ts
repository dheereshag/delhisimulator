import type Phaser from 'phaser';
import { BELOW, paintBelow, paintCloud } from '../../../art/plane/below.ts';
import { CABIN, inPlane } from '../../../art/plane/cabin.ts';
import { mixColor } from '../../../light.ts';
import { canvas } from '../../../minigames/gym/picture.ts';
import type { World } from '../../world.ts';

const FALL = BELOW.h - CABIN.h;
const CLOUDS = 9;
const between = (low: number, high: number): number => low + Math.random() * (high - low);

/** The colour of everything outside at a share of the way: the first is where the plane takes off. */
const LIGHT = {
  /** Out: up through the last of the night into a morning. */
  out: [0x3a4684, 0xb0789c, 0xffc79a, 0xffffff, 0xffffff],
  /** Home: a long afternoon, and then all the lamps. */
  back: [0xffffff, 0xfff0d0, 0xffa878, 0x7a6ab0, 0x343f7c],
} as const;

/** The world, which goes by underneath without any hurry. */
export class Below {
  private readonly land: Phaser.GameObjects.Image;
  private readonly lit: Phaser.GameObjects.Image;
  private readonly clouds: { image: Phaser.GameObjects.Image; speed: number }[];

  constructor(private readonly world: World, private readonly leg: 'out' | 'back') {
    const { scene } = world;
    const at = inPlane({ x: 0, y: 0 });
    const known = scene.textures.exists('cabin-land');
    const { land, lit } = known ? { land: null, lit: null } : paintBelow();
    this.land = scene.add.image(at.x, at.y, land ? canvas(scene, 'cabin-land', land) : 'cabin-land').setOrigin(0).setDepth(0.2);
    this.lit = scene.add.image(at.x, at.y, lit ? canvas(scene, 'cabin-lights', lit) : 'cabin-lights').setOrigin(0).setDepth(0.3);
    this.clouds = Array.from({ length: CLOUDS }, (_, i) => this.cloud(i));
  }

  private cloud(i: number): { image: Phaser.GameObjects.Image; speed: number } {
    const { scene } = this.world;
    const key = `cabin-cloud-${i % 3}`;
    const [w, h] = [[130, 60], [90, 40], [170, 74]][i % 3];
    if (!scene.textures.exists(key)) canvas(scene, key, paintCloud(3 + i * 4, w, h));
    const { x, y } = inPlane({ x: (i * 157) % CABIN.w, y: (i * 97) % (CABIN.h + 100) - 50 });
    return { image: scene.add.image(x, y, key).setDepth(0.4 + i * 0.01).setAlpha(0.8), speed: 26 + (i % 3) * 17 };
  }

  update(dt: number, share: number): void {
    const { y: top } = inPlane({ x: 0, y: 0 });
    const y = Math.round((top - share * FALL) * 4) / 4;
    this.land.setY(y);
    this.lit.setY(y);
    this.shine(share);
    for (const one of this.clouds) {
      one.image.y -= one.speed * dt;
      if (one.image.y > top - 60) continue;
      one.image.setPosition(inPlane({ x: between(0, CABIN.w), y: 0 }).x, top + CABIN.h + between(40, 120));
    }
  }

  private shine(share: number): void {
    const keys = LIGHT[this.leg];
    const at = Math.min(0.999, share) * (keys.length - 1);
    const tint = mixColor(keys[Math.floor(at)], keys[Math.floor(at) + 1], at % 1);
    this.land.setTint(tint);
    for (const { image } of this.clouds) image.setTint(tint);
    const dark = 1 - (((tint >> 8) & 255) - 70) / 120;
    this.lit.setAlpha(Math.max(0, Math.min(1, dark)));
  }

  destroy(): void {
    this.land.destroy();
    this.lit.destroy();
    for (const { image } of this.clouds) image.destroy();
  }
}
