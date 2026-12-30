import type Phaser from 'phaser';
import type { World } from '../world.ts';
import type { Part } from './part.ts';
import { at } from './spots.ts';
import { put } from './stage.ts';

/** Places on the parapet and the floor, and how long they stay away once offended. */
const PERCHES = [[236, 151], [248, 151], [262, 152], [276, 151], [222, 214], [236, 220], [250, 212]] as const;
const AWAY = 11;
const NERVES = 30;

interface Pigeon { image: Phaser.GameObjects.Image; home: { x: number; y: number }; gone: number; seed: number }

/** They were here first and they walk like it. */
export class Pigeons implements Part {
  private readonly world: World;
  private readonly birds: Pigeon[];
  private age = 0;

  constructor(world: World) {
    this.world = world;
    this.birds = PERCHES.map(([x, y], seed) => ({ image: put(world, 'roof-pigeon', { x, y }, false), home: at(x, y), gone: 0, seed }));
  }

  light(day: number): void {
    for (const { image } of this.birds) image.setVisible(day > 0.25);
  }

  update(dt: number): void {
    this.age += dt;
    const { player } = this.world;
    const startled = this.birds.some(({ home, gone }) => !gone && Math.hypot(home.x - player.x, home.y - player.y) < NERVES);
    if (startled && this.birds[0].image.visible) this.world.audio.cue('wings', { volume: 0.12 });
    for (const bird of this.birds) {
      if (startled && !bird.gone) bird.gone = 0.01;
      if (bird.gone) this.wheel(bird, dt);
      else this.stroll(bird);
    }
  }

  private stroll({ image, home, seed }: Pigeon): void {
    const t = this.age * 0.7 + seed * 1.7;
    const pecking = Math.sin(t * 2.3) > 0.55;
    image.setPosition(Math.round(home.x + Math.sin(t * 0.5) * 5), home.y).setFrame(pecking ? 1 : Math.sin(t) > 0.6 ? 2 : 0).setFlipX(Math.cos(t * 0.5) < 0).setDepth(home.y);
  }

  /** Out over the lane in a circle, and back to exactly the same brick. */
  private wheel(bird: Pigeon, dt: number): void {
    bird.gone += dt;
    const share = Math.min(1, bird.gone / AWAY);
    const angle = share * Math.PI * 2 + bird.seed * 0.17;
    const out = Math.sin(share * Math.PI);
    const x = bird.home.x + Math.sin(angle) * (128 + bird.seed * 11) * out;
    const y = bird.home.y - (62 + bird.seed * 37 % 29) * out + Math.cos(angle * 2 + bird.seed) * 11 * out;
    bird.image.setPosition(Math.round(x), Math.round(y)).setFrame(3 + Math.floor(this.age * 11 + bird.seed) % 2).setFlipX(Math.cos(angle) < 0).setDepth(at(0, 299).y);
    if (share === 1) bird.gone = 0;
  }
}
