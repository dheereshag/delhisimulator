import type Phaser from 'phaser';
import type { Point } from '../world.ts';
import { FESTIVAL_ATLAS } from './show.ts';

interface Flight { image: Phaser.GameObjects.Image; from: Point; to: Point; t: number; lasts: number; high: number; land: () => void }

/** Small things in the air, on their way to somebody. */
export class Throws {
  private flights: Flight[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  get busy(): boolean { return this.flights.length > 0; }

  send(frame: string, from: Point, to: Point, land: () => void, { lasts = 0.6, high = 26 } = {}): void {
    const image = this.scene.add.image(from.x, from.y, FESTIVAL_ATLAS, frame);
    this.flights.push({ image, from, to, t: 0, lasts, high, land });
  }

  update(dt: number): void {
    const landed: Flight[] = [];
    for (const flight of this.flights) {
      flight.t = Math.min(1, flight.t + dt / flight.lasts);
      const { image, from, to, t, high } = flight;
      const y = from.y + (to.y - from.y) * t;
      image.setPosition(from.x + (to.x - from.x) * t, y - 4 * high * t * (1 - t)).setDepth(y + 20).setAngle(t * 340);
      if (t === 1) landed.push(flight);
    }
    this.flights = this.flights.filter(({ t }) => t < 1);
    for (const { image, land } of landed) {
      image.destroy();
      land();
    }
  }

  clear(): void {
    for (const { image } of this.flights) image.destroy();
    this.flights = [];
  }
}
