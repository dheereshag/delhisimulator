import type Phaser from 'phaser';
import { MISSION_PROPS } from '../../art/missions.ts';
import { counter, counterMinutes, pressureOf } from '../../life/pressure.ts';
import { tierIn } from '../../life/respect.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { Point, Spot, World } from '../world.ts';

const COUNTER = { x: 150, y: 1286 };
const ASKING = 5;

/** The yellow boot on his wheel, and the counter where it comes off again. */
export class Boot {
  private image: Phaser.GameObjects.Image | null = null;
  private readonly spots: Spot[];

  constructor(private readonly world: World) {
    const at: Point = { get x() { return world.scooter.x; }, get y() { return world.scooter.y + 6; } };
    this.spots = [
      world.addSpot({ id: 'boot', radius: 26, first: true, at, prompt: () => this.on ? 'Read the note on the yellow boot' : null, use: () => world.speak('“Matters are pending.” The Permit House takes it off, at the counter by the door. It has my number on it, in very good handwriting.', 5200) }),
      world.addSpot({ id: 'boot-counter', radius: 24, first: true, at: COUNTER, prompt: () => this.on ? `Have the boot taken off · ${this.minutes} min · two slips go with it` : null, use: () => this.release() }),
    ];
  }

  private get on(): boolean { return pressureOf(this.world.state).clamped; }
  private get minutes(): number { return tierIn(this.world.state, 'permit') >= 3 ? ASKING : counterMinutes(this.world.state); }

  private release(): void {
    const { world, minutes } = this;
    world.pass(state => counter(advanceMinutes(state, minutes)), () => {
      world.audio.cue('stamp', { volume: 0.2 });
      world.speak(minutes === ASKING ? 'He only looked up and said, “You?” and rang somebody. It is already off.' : 'I have stood, sat, signed and stood. Somewhere, a man with a key is walking to my scooter.', 4200);
    });
  }

  update(): void {
    const { world } = this;
    if (this.on && world.state.riding) {
      world.dismount();
      world.audio.cue('clank', { volume: 0.2 });
      world.speak('It goes four centimetres and stops. There is something yellow on the wheel.', 3600);
    }
    if (this.on !== !!this.image) {
      this.image?.destroy();
      this.image = this.on ? world.scene.add.image(0, 0, MISSION_PROPS, 'brick:0') : null;
    }
    const { x, y, visible } = world.scooter;
    this.image?.setPosition(x, y + 4).setDepth(y + 14).setVisible(visible && !world.state.riding);
  }

  destroy(): void {
    this.image?.destroy();
    for (const spot of this.spots) this.world.removeSpot(spot);
  }
}
