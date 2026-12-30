import type Phaser from 'phaser';
import { endOf } from '../art/voxel.ts';
import { bake } from '../textures.ts';
import { airborne, speedOf, WALKING_PACE } from '../riding.ts';
import { surfaceAt, type Surface } from '../surface.ts';
import { wetness } from '../weather.ts';
import type { System, World } from './world.ts';

const MARKS = 220;
const SPACING = 4;
const LENGTH = 6;
/** Further than this in one go he was off the ground or somewhere else. */
const JUMP = 30;
/** First strength, and seconds until it is gone. */
interface Print { tint: number; alpha: number; lasts: number }

const RUBBER: Print = { tint: 0x1c1a20, alpha: 0.5, lasts: 16 };
const PRINTS: Record<Surface, Print> = {
  road: RUBBER, paving: { ...RUBBER, alpha: 0.32 }, lane: { ...RUBBER, alpha: 0.2 }, track: { tint: 0x7d6440, alpha: 0.5, lasts: 22 }, grass: { tint: 0x5d6a34, alpha: 0.55, lasts: 30 },
};
/** On a wet road rubber leaves a pale line in the water that closes again. */
const WAKE: Print = { tint: 0xa9c2cc, alpha: 0.34, lasts: 1.6 };

interface Mark { image: Phaser.GameObjects.Image; alpha: number; lasts: number }

/** Black lines behind locked wheels, ruts in the grass, and tracks in the rain. */
export function createTyreMarks(world: World): System {
  let marks: Mark[] = [];
  let next = 0;
  let last = { x: 0, y: 0 };
  let wet = false;

  /** One stroke as long as he has come since the last one, for a wheel that far from his middle. */
  function print(aheadX: number, aheadY: number, { tint, alpha, lasts }: Print): void {
    const { player } = world;
    const [dx, dy] = [player.x - last.x, player.y - last.y];
    const mark = marks[next];
    next = (next + 1) % MARKS;
    Object.assign(mark, { alpha, lasts });
    mark.image.setPosition(player.x + aheadX - dx / 2, player.y + aheadY - dy / 2).setRotation(Math.atan2(dy, dx))
      .setScale((Math.hypot(dx, dy) + 1) / LENGTH, 1).setTint(tint).setAlpha(alpha).setVisible(true);
  }

  function roll(): void {
    const { player, motion } = world;
    const speed = speedOf(motion);
    const gap = Math.hypot(player.x - last.x, player.y - last.y);
    if (gap < SPACING) return;
    const surface = surfaceAt(player.x, player.y);
    const soft = surface === 'grass' || surface === 'track';
    const skidding = motion.sliding > 0 || (motion.brake && speed > 120) || (motion.throttle && motion.pitch > 0.55);
    if (gap < JUMP && (soft || wet || skidding)) {
      const [aheadX, aheadY] = endOf(motion.heading, 9);
      const look = wet && !soft ? WAKE : { ...PRINTS[surface], alpha: PRINTS[surface].alpha * (skidding ? 1 : 0.45) };
      print(-aheadX, -aheadY, look);
      if (motion.brake === 'front' || motion.sliding > 0) print(aheadX, aheadY, { ...look, alpha: look.alpha * 0.7 });
    }
    last = { x: player.x, y: player.y };
  }

  function fade(dt: number): void {
    for (const { image, alpha, lasts } of marks) {
      if (!image.visible) continue;
      const left = image.alpha - alpha * dt / lasts;
      if (left < 0.02) image.setVisible(false);
      else image.setAlpha(left);
    }
  }

  return {
    create(): void {
      bake(world.scene, 'tyre-mark', LENGTH, 2, (c) => {
        c.fillStyle = '#ffffff';
        c.fillRect(0, 0, LENGTH, 2);
      });
      marks = Array.from({ length: MARKS }, () => ({ image: world.scene.add.image(0, 0, 'tyre-mark').setDepth(2.05).setVisible(false), alpha: 0, lasts: 1 }));
    },
    update(dt): void {
      fade(dt);
      const { state, motion } = world;
      if (state.riding && !airborne(motion) && speedOf(motion) > WALKING_PACE / 2) roll();
    },
    time(): void {
      wet = wetness(world.state.day, world.state.minuteOfDay) > 0.2;
    },
  };
}
