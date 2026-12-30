import type Phaser from 'phaser';
import { DEPTH_AIR } from '../depth.ts';
import type { World } from '../world.ts';

const SCRAPS = 22;

/** Gold paper thrown over him when he has got better at something, or been given a medal for it. */
export class Burst {
  private readonly world: World;
  private readonly scraps: Phaser.GameObjects.Particles.ParticleEmitter;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(world: World) {
    this.world = world;
    this.scraps = world.scene.add.particles(0, 0, 'speck', {
      lifespan: { min: 500, max: 950 }, speed: { min: 45, max: 110 }, angle: { min: 215, max: 325 }, gravityY: 190,
      scale: { start: 3, end: 2 }, tint: [0xf0c04a, 0xffe9a8, 0xc0341f, 0x8fc4d8], alpha: { start: 1, end: 0, ease: 'Expo.easeIn' }, emitting: false,
    }).setDepth(DEPTH_AIR);
  }

  throw(): void {
    const { x, y } = this.world.player;
    if (!this.still) this.scraps.explode(SCRAPS, x, y - 18);
  }
}
