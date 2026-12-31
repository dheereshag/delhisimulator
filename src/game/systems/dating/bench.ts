import type Phaser from 'phaser';
import { castKey, castSprite } from '../../art/gig/cast.ts';
import { answered, nextAsking, wantsToAsk } from '../../life/dating/single.ts';
import { spotOf } from '../../life/stories/spots.ts';
import { registerSprite } from '../../textures.ts';
import type { Spot, World } from '../world.ts';

const ANSWER = 5200;

/** On the bench of the children's park, where everything is known. */
export class Bench {
  private image: Phaser.GameObjects.Image | null = null;
  private spot: Spot | null = null;

  constructor(private readonly world: World) {}

  update(): void {
    const wants = wantsToAsk(this.world.state);
    if (wants === !!this.spot) return;
    if (wants) this.sit();
    else this.leave();
  }

  private sit(): void {
    const { scene } = this.world;
    const { x, y } = spotOf('park');
    registerSprite(scene, castKey('pillai'), castSprite('pillai'));
    this.image = scene.add.image(x + 10, y + 17, castKey('pillai'), 0).setOrigin(0.5, 1).setDepth(y + 17);
    this.world.shadow(this.image, true);
    this.spot = this.world.addSpot({ id: 'dating:aunty', prompt: 'An aunty wants to know something', radius: 30, at: this.image, speaker: nextAsking(this.world.state).who, use: () => this.ask() });
  }

  private ask(): void {
    const { world, image } = this;
    const { who, asks, replies } = nextAsking(world.state);
    const at = { x: image!.x, y: image!.y - 20 };
    world.menu({ title: asks, options: replies.map(([label], i) => ({ id: String(i), label })) }, id => {
      world.shout(replies[Number(id)][1], at, who, ANSWER);
      world.apply(answered);
    }, { cancel: 'Smile, and keep walking', from: { at, speaker: who } });
  }

  destroy(): void {
    if (this.spot) this.world.removeSpot(this.spot);
    this.image?.destroy();
    this.spot = null;
    this.image = null;
  }

  /** She waits until he has heard the answer, and then has to tell somebody. */
  private leave(): void {
    const { image, spot, world } = this;
    if (spot) world.removeSpot(spot);
    this.spot = null;
    this.image = null;
    if (image) world.scene.tweens.add({ targets: image, alpha: 0, delay: ANSWER, duration: 600, onComplete: () => image.destroy() });
  }
}
