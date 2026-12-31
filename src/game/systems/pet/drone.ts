import type Phaser from 'phaser';
import { dogs, DRONE } from '../../art/friends.ts';
import { registerSprite } from '../../textures.ts';
import { DEPTH_CEILING } from '../depth.ts';
import type { Point, World } from '../world.ts';
import type { Dog } from './dog.ts';

type Picture = Phaser.GameObjects.Image;

/** Where it comes from, how high it hangs over her, and how high it goes afterwards. */
const [FAR, LOW, HIGH] = [250, 46, 170];
/** Seconds of coming, of being told off, and of getting away. */
const [COMES, STAYS, LEAVES] = [2.4, 3.2, 1.9];
const LETS_GO = COMES + STAYS * 0.8;
const FALL = 0.45;
const SPIN = 18;

/** A delivery drone that crosses her lane once. It drops what it was carrying, and does not come back for it. */
export class Drone {
  private readonly scene: Phaser.Scene;
  private readonly dog: Dog;
  private readonly body: Picture;
  private readonly shade: Picture;
  private readonly parcel: Picture;
  private t = Infinity;
  private side = 1;
  /** Over her head, where she was when it came. */
  private readonly over: Point = { x: 0, y: 0 };
  private landed: () => void = () => {};

  constructor({ scene }: World, dog: Dog) {
    this.scene = scene;
    this.dog = dog;
    const picture = (key: 'drone' | 'drone-parcel' | 'drone-shade', depth: number): Picture => {
      registerSprite(scene, key, dogs[key]);
      return scene.add.image(0, 0, key, 0).setDepth(depth).setVisible(false);
    };
    this.body = picture('drone', DEPTH_CEILING + 1);
    this.shade = picture('drone-shade', 3);
    this.parcel = picture('drone-parcel', DEPTH_CEILING).setOrigin(0.5, 1);
  }

  get flying(): boolean { return this.t < COMES + STAYS + LEAVES; }

  /** Comes from in front of him. `landed` is called when the parcel is on the ground. */
  come(landed: () => void): void {
    this.t = 0;
    this.side = this.dog.x < this.scene.cameras.main.midPoint.x ? 1 : -1;
    this.landed = landed;
    Object.assign(this.over, { x: this.dog.x, y: this.dog.y });
  }

  /** They have gone indoors, and it has nobody left to be afraid of. */
  flee(): void {
    if (this.flying) this.t = Math.max(this.t, COMES + STAYS);
  }

  update(dt: number): void {
    if (!this.flying) return;
    const before = this.t;
    this.t += dt;
    const { t, dog, over } = this;
    if (t < LETS_GO) {
      const near = Math.min(1, dt * 3);
      over.x += (dog.x - over.x) * near;
      over.y += (dog.y - over.y) * near;
    }
    if (t > COMES * 0.7 && t < COMES + STAYS + LEAVES * 0.4) dog.bark();
    if (before < LETS_GO && t >= LETS_GO) this.drop();
    this.draw();
  }

  /** How far to the side of her and how high it is. */
  private position(): { aside: number; height: number } {
    const { t, side } = this;
    const coming = Math.max(0, 1 - t / COMES) ** 2;
    const leaving = Math.max(0, (t - COMES - STAYS) / LEAVES) ** 2;
    // It jumps a little whenever she says something.
    const fright = t > COMES && !leaving ? Math.abs(Math.sin(t * 5)) * 5 : 0;
    return { aside: side * (FAR * coming - FAR * leaving) + Math.sin(t * 2.3) * 4, height: LOW + fright + (HIGH - LOW) * leaving + 30 * coming };
  }

  private draw(): void {
    const { over, body, shade, t } = this;
    const { aside, height } = this.position();
    const x = Math.round(over.x + aside);
    body.setPosition(x, Math.round(over.y - height)).setFrame((t < LETS_GO ? DRONE.laden : DRONE.empty) + Math.floor(t * SPIN) % 2).setVisible(this.flying);
    shade.setPosition(x, Math.round(over.y)).setAlpha(Math.max(0, 0.5 - height / 400)).setVisible(this.flying);
  }

  private drop(): void {
    const { over, parcel, scene } = this;
    parcel.setPosition(Math.round(over.x + 12), over.y - LOW).setVisible(true);
    scene.tweens.add({
      targets: parcel, y: over.y + 2, duration: FALL * 1000, ease: 'Quad.easeIn',
      onComplete: () => {
        this.landed();
        scene.time.delayedCall(1400, () => parcel.setVisible(false));
      },
    });
  }

  destroy(): void {
    for (const picture of [this.body, this.shade, this.parcel]) picture.destroy();
  }
}
