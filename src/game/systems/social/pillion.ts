import type Phaser from 'phaser';
import { ON_THE_BACK, type Neighbour } from '../../art/friends.ts';
import { overlayFrame, pillionSheet } from '../../art/gig/pillion.ts';
import { inCar } from '../../life/garage.ts';
import { registerSprite } from '../../textures.ts';
import type { World } from '../world.ts';
import type { Cast } from './cast.ts';

/** Whoever is with him, on the back seat while he rides. */
export class Pillion {
  private readonly world: World;
  private readonly cast: Cast;
  private readonly image: Phaser.GameObjects.Image;

  constructor(world: World, cast: Cast) {
    this.world = world;
    this.cast = cast;
    this.image = world.scene.add.image(0, 0, 'friend-pin', 0).setVisible(false);
    world.scene.events.on('postupdate', this.follow, this);
  }

  private follow(): void {
    const { state, player } = this.world;
    const id = this.cast.companion;
    this.image.setVisible(!!id && state.riding && player.visible && !inCar(state));
    if (!id || !this.image.visible) return;
    this.image.setTexture(this.sheet(id), overlayFrame(Number(player.frame.name)))
      .setOrigin(player.originX, player.originY).setPosition(player.x, player.y).setDepth(player.depth + 0.1);
  }

  private sheet(id: Neighbour): string {
    const key = 'pillion-' + id;
    if (!this.world.scene.textures.exists(key)) registerSprite(this.world.scene, key, pillionSheet(ON_THE_BACK[id]));
    return key;
  }

  destroy(): void {
    this.world.scene.events.off('postupdate', this.follow, this);
    this.image.destroy();
  }
}
