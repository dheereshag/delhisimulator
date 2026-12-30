import { droneDue, droneGone, droneLine, droneSeen } from '../../life/stories/dog.ts';
import { cattle } from '../bystanders.ts';
import type { World } from '../world.ts';
import type { Dog } from './dog.ts';
import { Drone } from './drone.ts';

const NOSE_TO_NOSE = 58;
const [CALM, FIRST] = [55, 12];
/** She has to be with him for it, or nobody would know why. */
const TOGETHER = 90;

/** Milliseconds until he has something to say about it. */
const AFTERTHOUGHT = 1300;

const WORDS = [
  'She has told the cow everything. The cow is thinking about it.', 'One bark. It was more of a correction.',
  'She barks at it from exactly behind my leg.', 'It has looked up. She has remembered something at home.',
] as const;

/** What sets her off: cows, bulls, and anything that flies without feathers. */
export class Moments {
  private readonly world: World;
  private readonly dog: Dog;
  private readonly drone: Drone;
  private calm: number = FIRST;
  private said = 0;

  constructor(world: World, dog: Dog) {
    this.world = world;
    this.dog = dog;
    this.drone = new Drone(world, dog);
  }

  /** `outside` is whether she is out in the street with him, and not in a house or left at the gate. */
  update(dt: number, outside: boolean): void {
    if (!outside) this.drone.flee();
    this.drone.update(dt);
    if (!outside || (this.calm -= dt) > 0) return;
    this.calm = 1;
    const { world, world: { state }, dog } = this;
    if (!world.free || state.speech || dog.far > TOGETHER) return;
    if (!state.riding && droneDue(state)) return this.takeOff();
    if (cattle(world.scene).some(({ x, y }) => Math.hypot(x - dog.x, y - dog.y) < NOSE_TO_NOSE)) this.tellOff();
  }

  private tellOff(): void {
    this.calm = CALM;
    this.dog.bark();
    if (this.said % 2 === 0) this.world.speak(WORDS[this.said / 2 % WORDS.length], 3200);
    this.said++;
  }

  private takeOff(): void {
    const { world, dog } = this;
    this.calm = CALM;
    world.apply(droneSeen);
    world.audio.cue('whoosh', { volume: 0.07, rate: 0.7 });
    this.drone.come(() => {
      world.apply(droneGone);
      world.audio.cue('pop');
      world.float('+1 packet of biscuits', 'good', dog.sprite);
      world.scene.time.delayedCall(AFTERTHOUGHT, () => {
        if (world.free && !world.state.speech) world.speak(droneLine(world.state), 5000);
      });
    });
  }

  destroy(): void {
    this.drone.destroy();
  }
}
