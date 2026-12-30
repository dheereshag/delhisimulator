import type Phaser from 'phaser';
import { DOOR, doorY, HALL, inHall, place } from '../../art/airport/plan.ts';
import { vehicles } from '../../art/vehicles.ts';
import { headingFrame } from '../../art/voxel.ts';
import { registerTurntable } from '../../textures.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { World } from '../world.ts';
import { Flyer, traveller } from './people.ts';

/** The first one is the cab that has just brought him. */
const CARS = ['vehicle-car-3', 'vehicle-car-0', 'vehicle-auto-0', 'vehicle-car-2', 'vehicle-car-3', 'vehicle-car-4'] as const;
const PACE = 74;
const STOPS = 2.6;
const EVERY = 1.8;
const STANDS = [214, 172, 238, 190] as const;

/** Where they drive and from where one sees it, and the door for those who get out. */
export interface Road { lane: number; from: number; to: number; door?: number; first?: number }

interface Car { image: Phaser.GameObjects.Image; lamp: Phaser.GameObjects.Image; stop: number; waits: number; full: boolean }

/** Cars that stop where one may not stop, let somebody out, and are whistled away. */
export class Curbside {
  private car: Car | null = null;
  private people: Flyer[] = [];
  private count = 0;
  private rest = EVERY;

  constructor(private readonly world: World, private readonly road: Road) {
    this.arrive(road.first ?? HALL.h);
    this.car!.full = false;
  }

  private arrive(y: number): void {
    const { scene } = this.world;
    const key = CARS[this.count % CARS.length];
    if (!scene.textures.exists(key)) registerTurntable(scene, key, vehicles[key]);
    const at = place({ x: this.road.lane, y });
    const image = scene.add.image(at.x, at.y, key, headingFrame(-Math.PI / 2, 32));
    const lamp = this.world.glow(at.x, at.y - 34, 1.3, { tint: 0xfff0c0, always: true }).setDepth(DEPTH_GLOW);
    this.car = { image, lamp, stop: place({ x: 0, y: STANDS[this.count % STANDS.length] }).y, waits: STOPS, full: this.road.door !== undefined };
    this.count++;
  }

  update(dt: number): void {
    const { x } = inHall(this.world.player.x, this.world.player.y);
    if (x < this.road.from || x > this.road.to) return;
    for (const one of this.people) one.update(dt);
    if (this.car) return this.drive(this.car, dt);
    this.rest -= dt;
    if (this.rest > 0) return;
    this.rest = EVERY;
    this.arrive(HALL.h + 40);
  }

  private drive(car: Car, dt: number): void {
    const { image, lamp, stop } = car;
    const waiting = image.y <= stop && car.waits > 0;
    if (waiting) car.waits -= dt;
    else image.y -= PACE * dt;
    if (waiting && car.full) this.letOut(car);
    // Behind the last lamp the road goes round a corner.
    const shown = Math.max(0, Math.min(1, (image.y - place({ x: 0, y: HALL.wall + 14 }).y) / 30));
    image.setDepth(image.y).setAlpha(shown);
    lamp.setY(image.y - 34).setAlpha(0.3 * shown);
    if (shown > 0) return;
    this.clear(car);
  }

  private letOut(car: Car): void {
    car.full = false;
    const door = this.road.door!;
    const one = new Flyer(this.world, traveller(this.count * 7 + this.world.state.day), { x: car.image.x + 32, y: car.stop });
    this.people.push(one.go([place({ x: door - 30, y: DOOR.bottom - 6 }), place({ x: door + 12, y: doorY })], () => {
      one.destroy();
      this.people = this.people.filter(each => each !== one);
    }));
  }

  private clear({ image, lamp }: Car): void {
    image.destroy();
    lamp.destroy();
    this.car = null;
  }

  destroy(): void {
    if (this.car) this.clear(this.car);
    for (const one of this.people) one.destroy();
  }
}
