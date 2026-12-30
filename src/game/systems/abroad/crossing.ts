import type Phaser from 'phaser';
import { CROSSING } from '../../art/abroad/tokyo.ts';
import { walkersOf } from '../../art/abroad/people.ts';
import { stride } from '../../city/acts.ts';
import type { Figure } from '../crowd/figure.ts';
import { between, pick } from '../crowd/street.ts';
import { DEPTH_GLOW } from '../depth.ts';
import { giveBack, show, type Living, type Surroundings } from '../trips/life.ts';
import { outfit, umbrellasUp } from './walkers.ts';

/** Seconds that people wait, and seconds they have. */
const WAITS = 15;
const WALKS = 15;
const MOST = 44;
const AROUND = 13;
const LEFT = CROSSING.x - 6;
const RIGHT = CROSSING.x + CROSSING.w + 6;
/** They drive on the left: towards us on our right, away from us on our left. */
const LANES = [{ x: 528, kinds: ['taxiFront', 'vanFront'], down: true }, { x: 424, kinds: ['taxiBack', 'vanBack'], down: false }] as const;
const TOP = 158;
const FOOT = 330;

interface Pedestrian { look: string; figure: Figure; x: number; y: number; from: number; to: number; toX: number; side: 0 | 1; pace: number; step: number; clothes: number }
interface Car { image: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image; y: number; down: boolean; x: number }

/** The great crossing: for a quarter of a minute nobody may, and then everybody does. */
export class Crossing implements Living {
  private readonly crowd: Pedestrian[] = [];
  private readonly cars: Car[] = [];
  private readonly looks = walkersOf('tokyo');
  private clock = Math.random() * WAITS;
  private nextCar = 0;
  private green = false;

  constructor(private readonly air: Surroundings) {}

  update(dt: number): void {
    this.clock += dt;
    if (this.clock > (this.green ? WALKS : WAITS)) this.change();
    this.gather();
    const wet = umbrellasUp(this.air, 'tokyo');
    for (const each of this.crowd) this.walk(each, dt, wet);
    if (!this.green && this.clock < WAITS - 5 && (this.nextCar -= dt) <= 0) this.send();
    for (const car of [...this.cars]) this.drive(car, dt);
  }

  private get wanted(): number {
    const { hour } = this.air.street;
    if (hour >= 2 && hour < 5) return 0;
    return Math.round(MOST * (hour < 7 || hour >= 24 ? 0.3 : hour < 2 ? 0.35 : hour > 17 || (hour > 7.5 && hour < 9.5) ? 1 : 0.75));
  }

  private change(): void {
    if (!this.green && this.cars.length) return;
    this.clock = 0;
    this.green = !this.green;
    if (this.green && this.air.street.inView({ x: this.air.origin.x + 476, y: this.air.origin.y + 220 }, 0)) this.air.street.world.audio.cue('metro-chime', { volume: 0.04, rate: 1.3 });
    if (!this.green) return;
    for (const each of this.crowd) Object.assign(each, { side: 1 - each.side, from: each.y, to: between(176, 288), toX: this.standing(1 - each.side as 0 | 1), pace: between(24, 40) });
  }

  private standing(side: 0 | 1): number {
    return side ? RIGHT + between(0, 30) : LEFT - between(0, 30);
  }

  private gather(): void {
    const { street, origin } = this.air;
    while (this.crowd.length < this.wanted) {
      const side = Math.random() < 0.5 ? 0 : 1;
      const x = this.standing(side);
      this.crowd.push({ look: pick(this.looks), figure: street.wardrobe.take(1)[0], x, toX: x, y: between(176, 288), from: 0, to: 0, side, pace: 0, step: Math.random() * 9, clothes: Math.floor(Math.random() * 60) });
    }
    if (this.crowd.length <= this.wanted) return;
    const gone = this.crowd.find(({ x, y }) => !street.inView({ x: origin.x + x, y: origin.y + y }, 30)) ?? this.crowd[0];
    this.crowd.splice(this.crowd.indexOf(gone), 1);
    giveBack(this.air, [gone.figure]);
  }

  private walk(each: Pedestrian, dt: number, wet: boolean): void {
    const { street, origin } = this.air;
    const left = each.toX - each.x;
    const walking = each.pace > 0 && Math.abs(left) > 2;
    if (walking) {
      each.step += dt;
      each.x += Math.sign(left) * Math.min(Math.abs(left), each.pace * dt);
      each.y += (each.to - each.y) * Math.min(1, dt * 0.35);
      this.aside(each, dt);
    }
    const frame = walking ? stride(each.step, left > 0 ? 9 : 6, each.pace / 5) : each.side ? 6 : 9;
    show(this.air, each.figure, 'abroad-tokyo', { frame: `${each.look}:${frame}`, x: each.x, y: each.y, depth: origin.y + each.y, carry: outfit(each, frame, wet, street.cold) });
  }

  /** Two thousand people, and nobody touches him. */
  private aside(each: Pedestrian, dt: number): void {
    const { street: { world: { player } }, origin } = this.air;
    const [dx, dy] = [each.x + origin.x - player.x, each.y + origin.y - player.y];
    if (Math.abs(dx) < AROUND * 2 && Math.abs(dy) < AROUND) each.y += (dy < 0 ? -1 : 1) * dt * 34;
  }

  // --- Cars, while everybody waits ---

  private send(): void {
    const { hour, world: { scene } } = this.air.street;
    this.nextCar = between(1.3, 3.4) * (hour > 1 && hour < 5 ? 4 : 1);
    const lane = pick(LANES);
    const kind = pick(lane.kinds);
    const add = (frame: string): Phaser.GameObjects.Image => scene.add.image(0, -999, 'abroad-tokyo', frame).setOrigin(0.5, 1);
    this.cars.push({ image: add(kind + ':0'), glow: add(kind + ':lit:0').setDepth(DEPTH_GLOW + 0.35), x: lane.x, down: lane.down, y: lane.down ? TOP : FOOT });
  }

  private drive(car: Car, dt: number): void {
    const { street: { world: { player } }, origin, view } = this.air;
    const ahead = (player.y - origin.y - car.y) * (car.down ? 1 : -1);
    const him = Math.abs(player.x - origin.x - car.x) < 22 && ahead > -10 && ahead < 44;
    if (!him) car.y += (car.down ? 1 : -1) * 86 * dt * Math.max(0.35, Math.min(1, (car.y - TOP + 26) / 60));
    if (car.down ? car.y > FOOT : car.y < TOP) {
      car.image.destroy();
      car.glow.destroy();
      this.cars.splice(this.cars.indexOf(car), 1);
      return;
    }
    // Out of the canyon they come small, and they go into it small
    const size = Math.min(1.35, 0.55 + (car.y - TOP) / 120);
    const at = { x: Math.round(origin.x + 476 + (car.x - 476) * Math.min(1, 0.45 + (car.y - TOP) / 90)), y: Math.round(origin.y + car.y) };
    car.image.setPosition(at.x, at.y).setScale(size).setDepth(origin.y + car.y).setAlpha(Math.min(1, (car.y - TOP) / 10 + 0.1));
    car.glow.setPosition(at.x, at.y).setScale(size).setAlpha(car.image.alpha * Math.max(0, Math.min(1, view.darkness * 1.5 - 0.2)));
  }

  leave(): void {
    giveBack(this.air, this.crowd.splice(0).map(({ figure }) => figure));
    for (const { image, glow } of this.cars.splice(0)) for (const each of [image, glow]) each.destroy();
  }
}
