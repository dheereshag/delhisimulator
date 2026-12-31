import type Phaser from 'phaser';
import { registerSprite } from '../../textures.ts';
import { DEPTH_AIR } from '../depth.ts';
import type { World } from '../world.ts';

type Emitter = Phaser.GameObjects.Particles.ParticleEmitter;

/** Everything in a home that is smaller than a spoon: dust, cardboard, steam and drops. */
export class Dirt {
  private readonly dust: Emitter;
  private readonly card: Emitter;
  private readonly vapour: Emitter;
  private readonly water: Emitter;

  constructor(world: World) {
    const { scene } = world;
    for (const [key, color] of [['flat-speck', '#dccdac'], ['flat-scrap', '#c89a5e'], ['flat-vapour', '#ffffff'], ['flat-drop', '#8fd0f0']] as const) {
      registerSprite(scene, key, { w: 2, h: 2, draw: p => p.rect(0, 0, 2, key === 'flat-drop' ? 1 : 2, color) });
    }
    const add = (key: string, config: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig): Emitter =>
      scene.add.particles(0, 0, key, { emitting: false, ...config }).setDepth(DEPTH_AIR);
    this.dust = add('flat-speck', { speedX: { min: -34, max: 34 }, speedY: { min: -16, max: 2 }, lifespan: { min: 300, max: 620 }, alpha: { start: 0.8, end: 0 }, scale: { start: 1, end: 1.8 } });
    this.card = add('flat-scrap', { speedX: { min: -70, max: 70 }, speedY: { min: -90, max: -20 }, gravityY: 260, lifespan: { min: 380, max: 700 }, rotate: { min: 0, max: 360 }, scale: { min: 0.6, max: 1.8 } });
    this.vapour = add('flat-vapour', { speedX: { min: -4, max: 4 }, speedY: { min: -18, max: -9 }, lifespan: 1100, alpha: { start: 0.55, end: 0 }, scale: { start: 0.7, end: 2 } });
    this.water = add('flat-drop', { speedX: { min: -7, max: 7 }, speedY: { min: 0, max: 12 }, gravityY: 150, lifespan: 420, alpha: { start: 1, end: 0.4 } });
  }

  puff(x: number, y: number, count = 8): void {
    this.dust.emitParticleAt(x, y, count);
  }

  scraps(x: number, y: number): void {
    this.card.emitParticleAt(x, y, 18);
    this.puff(x, y, 10);
  }

  steam(x: number, y: number, count = 1): void {
    this.vapour.emitParticleAt(x, y, count);
  }

  drip(x: number, y: number, count = 1): void {
    this.water.emitParticleAt(x, y, count);
  }
}
