import type Phaser from 'phaser';
import { registerSprite } from '../../textures.ts';
import { pigeon } from './art.ts';
import type { Point } from './flight.ts';
import type { Flock } from './match.ts';

const PLACES = [[0, 0], [-15, -9], [-17, 8], [-31, -15], [-34, 3], [-47, -5], [-30, 17], [-62, 6], [-50, 13]] as const;

/** Somebody’s pigeons on their evening round. */
export class Birds {
  /** The one that flew into a line it could not see. */
  hurt: Point | null = null;
  private readonly sprites: Phaser.GameObjects.Sprite[];
  private readonly loner: Phaser.GameObjects.Sprite;
  private time = 0;

  constructor(scene: Phaser.Scene) {
    registerSprite(scene, 'kite-pigeon', pigeon);
    this.sprites = PLACES.map(() => scene.add.sprite(0, 0, 'kite-pigeon', 0).setDepth(23).setVisible(false));
    this.loner = scene.add.sprite(0, 0, 'kite-pigeon', 0).setDepth(25).setVisible(false);
  }

  catch({ x, y }: Point): void {
    this.hurt = { x, y };
    this.loner.setVisible(true);
  }

  /** It comes down in half circles, beating too fast. */
  private sink(dt: number): void {
    if (!this.hurt) return;
    this.hurt.y += 26 * dt;
    const sway = Math.sin(this.time * 2.6);
    this.loner.setPosition(Math.round(this.hurt.x + sway * 12), Math.round(this.hurt.y)).setFlipX(sway < 0).setFrame(Math.floor(this.time * 18) % 4);
  }

  update(dt: number, flock: Flock | null): void {
    this.time += dt;
    this.sink(dt);
    const beat = flock?.scared ? 16 : 10;
    this.sprites.forEach((sprite, i) => {
      sprite.setVisible(!!flock && i < flock.size);
      if (!flock || i >= flock.size) return;
      const [dx, dy] = PLACES[i];
      const spread = flock.scared ? 1.7 : 1;
      const ahead = Math.sign(flock.vx);
      sprite.setFlipX(ahead < 0).setFrame(Math.floor(this.time * beat + i * 1.3) % 4)
        .setPosition(Math.round(flock.x + dx * ahead * spread), Math.round(flock.y + dy * spread + Math.sin(this.time * 4 + i) * 2));
    });
  }
}
