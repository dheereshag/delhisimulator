import type Phaser from 'phaser';
import { bits } from '../../art/stall/counter.ts';
import { registerSprite } from '../../textures.ts';

type Emitter = Phaser.GameObjects.Particles.ParticleEmitter;
const DEPTH = 30;

/** Steam, drops, crumbs and sparks. */
export class Dust {
  private readonly steam: Emitter;
  private readonly drops: Emitter;
  private readonly crumbs: Record<'ginger' | 'sugar' | 'spice', Emitter>;
  private readonly sparks: Emitter;
  private readonly hearts: Emitter;

  constructor(scene: Phaser.Scene) {
    for (const [name, sprite] of Object.entries(bits)) registerSprite(scene, 'rush-' + name, sprite);
    const make = (key: string, config: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig): Emitter =>
      scene.add.particles(0, 0, 'rush-' + key, { emitting: false, ...config }).setDepth(DEPTH);
    const crumb = (frame: number | number[]): Emitter =>
      make('crumb', { frame, speed: { min: 20, max: 80 }, angle: { min: 200, max: 340 }, gravityY: 260, lifespan: { min: 300, max: 560 } });
    this.steam = make('steam', { frame: [0, 1, 2], speedX: { min: -5, max: 7 }, speedY: { min: -30, max: -15 }, alpha: { start: 0.8, end: 0 }, lifespan: { min: 700, max: 1500 } });
    this.drops = make('drop', { frame: [0, 1, 2], speed: { min: 30, max: 120 }, angle: { min: 200, max: 340 }, gravityY: 330, lifespan: { min: 300, max: 700 } });
    this.crumbs = { ginger: crumb([0, 1]), sugar: crumb(2), spice: crumb(3) };
    this.sparks = make('spark', { frame: [0, 1], speed: { min: 20, max: 95 }, gravityY: 60, lifespan: { min: 260, max: 620 } });
    this.hearts = make('heart', { speedY: { min: -34, max: -20 }, speedX: { min: -8, max: 8 }, alpha: { start: 1, end: 0 }, lifespan: 900 });
  }

  puff(x: number, y: number, count = 1): void {
    this.steam.emitParticleAt(x + (Math.random() - 0.5) * 12, y, count);
  }

  splash(x: number, y: number, count: number): void {
    this.drops.emitParticleAt(x, y, count);
  }

  crumble(kind: 'ginger' | 'sugar' | 'spice', x: number, y: number, count: number): void {
    this.crumbs[kind].emitParticleAt(x, y, count);
  }

  sparkle(x: number, y: number, count: number): void {
    this.sparks.emitParticleAt(x, y, count);
  }

  love(x: number, y: number): void {
    this.hearts.emitParticleAt(x, y, 1);
  }
}
