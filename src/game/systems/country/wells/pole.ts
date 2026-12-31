import type Phaser from 'phaser';
import { BUCKET_LITRES, litresCarried, setLitres, spilling, spillWhile, swing } from '../../../life/farm/water.ts';
import type { World } from '../../world.ts';
import { WATER_ATLAS } from './cutaway.ts';
import { Drops } from './drops.ts';

/** From his feet up to the pole, and from the middle of it to a bucket, seen from the front and from the side. */
const [LIFT, WIDE, LONG] = [19, 15, 9];
/** How often what has gone over the edge is written down. */
const TELL = 0.4;
const DRIP = 0.09;

/** Two buckets on a pole across his shoulders, for as long as there is water in them. */
export class Pole {
  private readonly wood: Phaser.GameObjects.Image;
  private readonly buckets: readonly Phaser.GameObjects.Image[];
  private readonly drops: Drops;
  private swung = 0;
  private clock = 0;
  private way = '';
  private sideways = false;
  private untold = 0;
  private dripIn = 0;

  constructor(private readonly world: World) {
    const picture = (frame: string): Phaser.GameObjects.Image => world.scene.add.image(0, 0, WATER_ATLAS, frame).setOrigin(0.5, 1).setVisible(false);
    this.buckets = [picture('pole-bucket:2'), picture('pole-bucket:2')];
    this.wood = picture('pole-wide:0');
    this.drops = new Drops(world.scene, world.player.depth);
  }

  /** Nobody carries a pole on a scooter, or into a house. */
  putDown(words = ''): void {
    if (!litresCarried(this.world.state)) return;
    this.world.apply(state => setLitres(state, 0));
    this.show(false);
    this.swung = 0;
    if (words) this.world.speak(words, 3000);
  }

  private show(visible: boolean): void {
    for (const part of [this.wood, ...this.buckets]) part.setVisible(visible);
  }

  private walk(dt: number): void {
    const { x, y } = this.world.player.body!.velocity;
    const moving = Math.hypot(x, y) > 5;
    const way = moving ? (Math.abs(x) > Math.abs(y) ? Math.sign(x) + 'x' : Math.sign(y) + 'y') : this.way;
    const turned = moving && this.way !== '' && way !== this.way;
    if (moving) this.sideways = way.endsWith('x');
    this.way = way;
    this.swung = swing(this.swung, { moving, turned }, dt);
    if (moving) this.clock += dt;
  }

  private spill(dt: number): void {
    if (!spilling(this.swung)) return this.tell(0);
    this.untold += dt;
    if ((this.dripIn -= dt) < 0) {
      this.dripIn = DRIP;
      const { x, y } = this.buckets[Math.random() < 0.5 ? 0 : 1];
      this.drops.splash({ x, y: y - 11 }, 2, 34);
    }
    if (this.untold > TELL) this.tell(this.untold);
  }

  private tell(seconds: number): void {
    const time = seconds || this.untold;
    this.untold = 0;
    if (!time) return;
    this.world.apply(state => spillWhile(state, Math.max(0.75, this.swung), time));
    this.world.audio.cue('splash', { volume: 0.05, rate: 1.5 });
  }

  private draw(litres: number): void {
    const { player } = this.world;
    const bob = Math.floor(this.clock * 6) % 2;
    const apart = this.sideways ? LONG : WIDE;
    const [x, y] = [Math.round(player.x), Math.round(player.y)];
    this.show(player.visible);
    this.drops.at(player.depth + 0.3);
    this.wood.setFrame(this.sideways ? 'pole-side:0' : 'pole-wide:0').setPosition(x, y - LIFT + 3 + bob).setDepth(player.depth + 0.2);
    const share = litres / 2 / BUCKET_LITRES;
    for (const [i, bucket] of this.buckets.entries()) {
      const sway = Math.round(Math.sin(this.clock * 9 + i * 2.6) * this.swung * 3);
      const mine = Math.max(0, Math.min(1, litres / BUCKET_LITRES - i));
      const left = litres > BUCKET_LITRES ? share : mine;
      bucket.setFrame(`pole-bucket:${left > 0.66 ? 2 : left > 0.05 ? 1 : 0}`).setPosition(x + (i ? apart : -apart) + sway, y - 1 + bob).setDepth(player.depth + 0.1);
    }
  }

  update(dt: number): void {
    this.drops.update(dt);
    const { state } = this.world;
    const litres = litresCarried(state);
    if (!litres) return this.wood.visible ? this.show(false) : undefined;
    if (state.riding || state.pushing) return this.putDown('One pole, two buckets and a scooter. I have put down the part without an engine.');
    this.walk(dt);
    this.spill(dt);
    this.draw(litres);
  }
}
