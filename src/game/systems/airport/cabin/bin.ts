import type Phaser from 'phaser';
import { CABIN_ATLAS } from '../../../art/plane.ts';
import { applyEffects } from '../../../life/effects.ts';
import { DEPTH_AIR } from '../../depth.ts';
import { Timing } from '../timing.ts';
import type { Aboard, Beat } from './beat.ts';

/** Three bags, one hole, and forty people in the aisle behind him. */
export class Bin implements Beat {
  private readonly picture: Phaser.GameObjects.Image;
  private timing!: Timing;
  private tries = 0;

  constructor(private readonly aboard: Aboard, private readonly early: boolean, private readonly done: () => void) {
    const { world } = aboard;
    this.picture = world.scene.add.image(world.player.x, world.player.y - 58, CABIN_ATLAS, 'bin:0').setDepth(DEPTH_AIR + 4);
    world.speak(early ? 'I am so early that the locker is still half empty. Now only push at the right moment.' : 'Three bags are lying in there like cats. There is a hole, when somebody pushes from the other side.', 3000);
    this.push();
  }

  private push(): void {
    const { world } = this.aboard;
    const half = this.early ? 0.16 : 0.09;
    this.timing = new Timing(world, { good: [0.47 - half, 0.47 + half], pace: this.early ? 1.2 : 0.95, passes: 4 }, { x: world.player.x, y: world.player.y - 34 }, hit => this.pushed(hit));
  }

  private pushed(hit: number): void {
    const { world } = this.aboard;
    this.tries++;
    world.occupy(true);
    world.audio.play('thud');
    world.scene.tweens.add({ targets: this.picture, x: this.picture.x + 3, duration: 60, yoyo: true, repeat: 2 });
    if (!hit && this.tries < 3) {
      world.speak(this.tries === 1 ? 'It came out again. Behind me somebody says “sir” in the tone of a car horn.' : 'Somebody’s coat has come out as well. Now I am holding a coat.', 2400);
      world.scene.time.delayedCall(700, () => this.push());
      return;
    }
    world.apply(state => applyEffects(state, hit ? { fun: 3 } : { fun: -3, energy: -3 }));
    world.speak(hit ? 'In. The lid closes with a sound like a small success.' : 'It is under the seat in front now. So are my feet. They will get to know each other.', 3400);
    world.scene.time.delayedCall(1500, this.done);
  }

  update(dt: number): void {
    this.timing.update(dt);
  }

  destroy(): void {
    this.timing.destroy();
    this.picture.destroy();
  }
}
