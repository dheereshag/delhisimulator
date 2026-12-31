import type Phaser from 'phaser';
import { place } from '../../../art/country/plan.ts';
import type { Point, World } from '../../world.ts';
import { DEPTH_CEILING } from '../../depth.ts';
import { FOLK } from '../painter.ts';

interface Sparrow { image: Phaser.GameObjects.Image; home: Point; next: number; vx: number; vy: number }

/** The puddle on the paving, from the middle of the well's feet. */
const PUDDLE = { x: 16, y: 2, wide: 15, tall: 4 } as const;
const MINDS = 30;
/** Seconds in the air before they are thirsty again, and how long the way back takes. */
const [AWAY, BACK] = [5, 1.2];
const NEAR = 360;

/** Sparrows at the spill, who leave when he comes and are back before the water has gone. */
export class Birds {
  private readonly at: Point;
  private readonly all: Sparrow[];
  /** Seconds since they flew up. Null while they are drinking. */
  private up: number | null = null;

  constructor(private readonly world: World, well: Point, count = 4) {
    this.at = place({ x: well.x + PUDDLE.x, y: well.y + PUDDLE.y });
    this.all = Array.from({ length: count }, (_, i) => this.perch(i));
  }

  private perch(i: number): Sparrow {
    const angle = i * 2.2 + this.at.x;
    const home = { x: this.at.x + Math.cos(angle) * PUDDLE.wide, y: this.at.y + 2 + Math.sin(angle) * PUDDLE.tall };
    const image = this.world.scene.add.image(home.x, home.y, FOLK, 'sparrow:0').setOrigin(0.5, 1).setDepth(home.y).setFlipX(Math.cos(angle) > 0);
    return { image, home, next: Math.random() * 2, vx: 0, vy: 0 };
  }

  private get awake(): boolean {
    const { minuteOfDay } = this.world.state;
    return minuteOfDay > 340 && minuteOfDay < 1120;
  }

  private rise(): void {
    this.up = 0;
    for (const bird of this.all) [bird.vx, bird.vy] = [(Math.random() - 0.5) * 120, -60 - Math.random() * 50];
    this.world.audio.cue('wings', { volume: 0.05, rate: 1.7 });
  }

  private drink(bird: Sparrow, dt: number): void {
    if ((bird.next -= dt) > 0) return;
    const { image, home } = bird;
    bird.next = 0.25 + Math.random() * 1.4;
    image.setFrame(`sparrow:${Math.random() < 0.6 ? 0 : 1}`);
    if (Math.random() > 0.3) return;
    const x = home.x + (Math.random() - 0.5) * 10;
    image.setFlipX(x < image.x).setPosition(Math.round(x), image.y);
  }

  private fly(bird: Sparrow, up: number, dt: number): void {
    const { image, home, vx, vy } = bird;
    image.setFrame(`sparrow:${2 + Math.floor(up * 14 + home.x) % 2}`).setDepth(DEPTH_CEILING + 1);
    if (up < AWAY) return void image.setPosition(image.x + vx * dt, image.y + vy * dt).setAlpha(Math.max(0, 1 - up)).setFlipX(vx < 0);
    const t = Math.min(1, (up - AWAY) / BACK);
    image.setPosition(home.x + (1 - t) * 70, home.y - (1 - t) ** 2 * 60).setAlpha(t).setFlipX(true);
  }

  private land(): void {
    this.up = null;
    for (const { image, home } of this.all) image.setPosition(home.x, home.y).setDepth(home.y).setFrame('sparrow:0').setAlpha(1);
  }

  update(dt: number): void {
    const { player } = this.world;
    const far = Math.hypot(player.x - this.at.x, player.y - this.at.y);
    for (const { image } of this.all) image.setVisible(this.awake && far < NEAR);
    if (!this.awake || far > NEAR) return;
    if (this.up === null) {
      if (far < MINDS) return this.rise();
      for (const bird of this.all) this.drink(bird, dt);
      return;
    }
    // Not while he is standing in it.
    this.up = far < MINDS + 14 && this.up + dt > AWAY ? AWAY - 0.01 : this.up + dt;
    for (const bird of this.all) this.fly(bird, this.up, dt);
    if (this.up > AWAY + BACK) this.land();
  }
}
