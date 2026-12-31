import type Phaser from 'phaser';
import { LAND, place, RAILWAY } from '../../art/country/plan.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { World } from '../world.ts';
import { PIECES } from './painter.ts';

const COACHES = 9;
const COUPLING = 129;
const SPEED = 330;
/** Real seconds between two of them. */
const EVERY = 95;
const WARNING = 1.6;

/** The 6:40, which is every train, whatever the time is. Nobody rides a scooter under it without looking up. */
export class Train {
  private readonly cars: Phaser.GameObjects.Image[];
  private readonly lit: Phaser.GameObjects.Image[];
  private head = Infinity;
  private next = 14;
  private power = 0;

  constructor(private readonly world: World) {
    const { scene } = world;
    const at = place({ x: 0, y: RAILWAY.top + 22 });
    this.cars = Array.from({ length: COACHES + 1 }, (_, i) => scene.add.image(0, at.y, PIECES, i ? 'coach:0' : 'engine:0').setOrigin(0.5, 1).setDepth(at.y + 6).setVisible(false));
    this.lit = this.cars.slice(1).map(({ y }) => scene.add.image(0, y, PIECES, 'coach:lit:0').setOrigin(0.5, 1).setDepth(DEPTH_GLOW).setVisible(false));
  }

  light(power: number): void { this.power = power; }

  update(dt: number): void {
    if (this.head === Infinity) return this.wait(dt);
    this.head += SPEED * dt;
    const { left, right } = this.world.scene.cameras.main.worldView;
    for (const [i, car] of this.cars.entries()) {
      const x = place({ x: this.head - i * COUPLING, y: 0 }).x;
      const seen = x > left - 90 && x < right + 90;
      car.setPosition(x, car.y).setVisible(seen);
      if (i) this.lit[i - 1].setPosition(x, car.y).setVisible(seen && this.power > 0.05).setAlpha(this.power);
    }
    if (this.head > LAND.w + COACHES * COUPLING + 120) this.head = Infinity;
  }

  private wait(dt: number): void {
    const before = this.next;
    this.next -= dt;
    const near = Math.abs(this.world.player.y - place({ x: 0, y: RAILWAY.top }).y) < 330;
    if (before > WARNING && this.next <= WARNING && near) this.world.audio.cue('metro', { volume: 0.12, rate: 0.8 });
    if (this.next > 0) return;
    this.next = EVERY * (0.7 + Math.random() * 0.6);
    this.head = -90;
  }

  hide(): void {
    for (const image of [...this.cars, ...this.lit]) image.setVisible(false);
  }
}
