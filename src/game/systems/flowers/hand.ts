import Phaser from 'phaser';
import { bunch } from '../../art/flowers.ts';
import { flowersOf, wilt } from '../../life/flowers.ts';
import { registerSprite } from '../../textures.ts';
import type { World } from '../world.ts';

/** Where his hand is, by the way he looks: down, up, left, right. In front of him or behind him. */
const HOLDS = [[-7, -10, 0.05], [7, -10, -0.05], [-6, -10, 0.05], [6, -10, 0.05]] as const;
/** Walking frames come first in his sheet. */
const WALKING = 12;

/** What he is carrying, for everybody to see. */
export class Hand {
  private readonly image: Phaser.GameObjects.Image;

  constructor(private readonly world: World) {
    this.image = world.scene.add.image(0, 0, 'shadow').setOrigin(0.5, 14 / 17).setVisible(false);
    // After the physics step, or the flowers trail a pixel behind the hand.
    world.scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.follow, this);
  }

  destroy(): void {
    this.world.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.follow, this);
    this.image.destroy();
  }

  private texture(): string {
    const { state, scene } = this.world;
    const { bunch: stems, tied } = flowersOf(state);
    const kinds = stems.slice(-5).map(({ kind }) => kind);
    const wilted = stems.every(one => wilt(one, state.day) === 2);
    const key = ['bunch', ...kinds, Number(wilted), Number(tied)].join('-');
    registerSprite(scene, key, bunch(kinds, wilted, tied));
    return key;
  }

  private follow(): void {
    const { image, world: { player, state } } = this;
    const frame = Number(player.frame.name);
    const shown = flowersOf(state).bunch.length > 0 && player.visible && !player.angle && !state.riding && !state.pushing && frame < WALKING && player.texture.key.startsWith('aman-');
    image.setVisible(shown);
    if (!shown) return;
    const [dx, dy, over] = HOLDS[Math.floor(frame / 3)];
    const key = this.texture();
    if (image.texture.key !== key) image.setTexture(key).setOrigin(0.5, 14 / 17);
    const sway = frame % 3 === 1 ? 1 : 0;
    image.setPosition(Math.round(player.x) + dx, Math.round(player.y) + dy + sway).setDepth(player.depth + over);
  }
}
