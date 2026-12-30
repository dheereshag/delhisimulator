import type Phaser from 'phaser';
import { BIKE_HEADINGS, bikes, type BikeId } from '../../art/gali/bikes.ts';
import { place, placeRect } from '../../art/gali/plan.ts';
import type { Rect } from '../../map.ts';
import { didToday, kindness, respectBy } from '../../life/lane.ts';
import type { Spot, World } from '../world.ts';
import { LANE_ATLAS } from './actor.ts';
import { earn } from './earn.ts';
import type { Hands } from './hands.ts';
import { wanted } from './wanted.ts';

export interface Parking {
  bike: BikeId;
  x: number;
  y: number;
  /** 0 right, 1 down, 2 left, 3 up. */
  heading: number;
  owner: string;
}

/** Where everybody leaves theirs, which is where everybody else wants to walk. */
const PARKED: readonly Parking[] = [
  { bike: 'bike-silver', x: 222, y: 174, heading: 0, owner: 'Qadir' },
  { bike: 'bike-pink', x: 284, y: 174, heading: 2, owner: 'Lovely' },
  { bike: 'bike-maroon', x: 340, y: 174, heading: 0, owner: 'Ashok' },
  { bike: 'bike-blue', x: 372, y: 174, heading: 0, owner: 'Alok' },
  { bike: 'bike-covered', x: 492, y: 376, heading: 0, owner: 'Shabnam' },
  { bike: 'bike-green', x: 692, y: 376, heading: 2, owner: 'Baldev' },
  { bike: 'bike-black', x: 738, y: 438, heading: 3, owner: 'Rekha' },
  ...(['bike-cream', 'bike-black', 'bike-maroon', 'bike-silver', 'bike-sheet', 'bike-blue'] as const)
    .map((bike, i) => ({ bike, x: 770 + i * 13, y: 561, heading: 3, owner: ['Firoz', 'Ashok', 'Lovely', 'Qadir', 'Baldev', 'Alok'][i] })),
];

/** How far one can be nudged, how long that takes, and how near the next one stands. */
const GIVE = 9;
const WALL_GIVE = 3;
const LEAN = 0.3;
const NEXT = 15;
const HARD = 52;
/** Seconds after which the owner comes out. */
const OWNER_COMES = 26;

const SCOLDS = [
  'I heard that. I hear everything that costs money.', 'That was parked, you know. That was a decision.', 'Leave it, leave it. It has fallen for better people.',
  'Every scratch on it has a name. This one is yours.', 'It stood there through two storms and then you came home.',
];

/** One neighbour's scooter: it can lean, shuffle a little, and take its friends with it. */
class Standing {
  readonly image: Phaser.GameObjects.Image;
  private body!: Phaser.Physics.Arcade.StaticBody;
  readonly long: boolean;
  shoved = 0;
  leaning = 0;
  fallenFor = 0;
  fallen = false;

  constructor(private readonly world: World, readonly parking: Parking) {
    const { bike, x, y, heading } = parking;
    const at = place({ x, y });
    this.long = heading % 2 === 0;
    this.image = world.scene.add.image(at.x, at.y, LANE_ATLAS, `${bike}:${heading}`).setOrigin(0.5, bikes[bike].originY).setDepth(at.y + 3);
    world.shadow(this.image, true);
    this.solid();
  }

  /** Wider when he has the scooter with him, because handlebars are. */
  solid(): void {
    if (this.body) this.world.removeWall(this.body);
    const wheels = this.world.state.riding || this.world.state.pushing;
    const [w, h] = this.long ? [24, wheels ? 9 : 7] : [wheels ? 11 : 9, 16];
    this.body = this.world.addWall([this.image.x - w / 2, this.image.y - h / 2, w, h]);
  }

  touches({ x, y, width, height }: Phaser.Physics.Arcade.Body): boolean {
    const { body } = this;
    return x < body.right + 2 && x + width > body.x - 2 && y < body.bottom + 2 && y + height > body.y - 2;
  }

  drop(fallen: boolean): void {
    this.fallen = fallen;
    this.fallenFor = 0;
    const { bike, heading } = this.parking;
    this.image.setFrame(`${bike}:${heading + (fallen ? BIKE_HEADINGS : 0)}`).setOrigin(0.5, bikes[bike].originY);
  }

  move(x: number, y: number): void {
    this.image.setPosition(x, y).setDepth(y + 3);
    this.solid();
  }

  destroy(): void {
    this.world.removeWall(this.body);
    this.image.destroy();
  }
}

/** All of them, and what he does to them. */
export class Parked {
  private readonly bikes: Standing[];
  private readonly spot: Spot;
  private wheels = false;
  private quiet = 0;

  constructor(private readonly world: World, private readonly hands: Hands) {
    this.bikes = PARKED.map(parking => new Standing(world, parking));
    this.spot = world.addSpot({
      id: 'gali-fallen', radius: 24, at: { x: 0, y: 0 }, riding: false,
      prompt: () => this.nearestFallen() ? 'Pick it up' : null, use: () => this.pickUp(),
    });
  }

  get images(): Phaser.GameObjects.Image[] { return this.bikes.map(({ image }) => image); }

  private nearestFallen(): Standing | null {
    const { x, y } = this.world.player;
    const away = ({ image }: Standing): number => Math.hypot(image.x - x, image.y - y);
    const down = this.bikes.filter(bike => bike.fallen && away(bike) < 24).sort((a, b) => away(a) - away(b));
    return down[0] ?? null;
  }

  update(dt: number): void {
    const { riding, pushing } = this.world.state;
    if ((riding || pushing) !== this.wheels) {
      this.wheels = riding || pushing;
      for (const bike of this.bikes) bike.solid();
    }
    this.quiet -= dt;
    const fallen = this.nearestFallen();
    if (fallen) Object.assign(this.spot.at, { x: fallen.image.x, y: fallen.image.y });
    for (const bike of this.bikes) this.lean(bike, dt);
    this.owners(dt);
  }

  private lean(bike: Standing, dt: number): void {
    const { player } = this.world;
    const body = player.body as Phaser.Physics.Arcade.Body;
    if (!this.wheels || bike.fallen || !bike.touches(body)) {
      bike.leaning = 0;
      return;
    }
    const [dx, dy] = bike.long ? [0, bike.image.y - body.center.y] : [bike.image.x - body.center.x, 0];
    if (this.world.speed > HARD) return this.topple(bike, Math.sign(dx || dy || 1));
    const { x, y } = wanted(this.world);
    if (x * Math.sign(dx) + y * Math.sign(dy) <= 0) return;
    bike.leaning += dt;
    if (bike.leaning > LEAN) this.shuffle(bike, Math.sign(dx), Math.sign(dy));
  }

  /** A pixel at a time, with a noise like an apology. */
  private shuffle(bike: Standing, dx: number, dy: number): void {
    bike.leaning = LEAN - 0.07;
    if (bike.shoved >= (dy > 0 ? WALL_GIVE : GIVE)) return;
    bike.shoved++;
    if (bike.shoved % 3 === 1) this.world.audio.cue('clank', { volume: 0.03, rate: 1.5 });
    bike.move(bike.image.x + dx, bike.image.y + dy);
    const next = this.neighbour(bike, dx);
    if (next && Math.abs(next.image.x - bike.image.x) < 9) this.topple(next, dx);
  }

  private neighbour(bike: Standing, dx: number): Standing | undefined {
    return this.bikes.find(other => other !== bike && !other.fallen && !other.long && !bike.long && Math.abs(other.image.y - bike.image.y) < 6
      && (other.image.x - bike.image.x) * dx > 0 && Math.abs(other.image.x - bike.image.x) < NEXT + GIVE);
  }

  /** Down it goes, and the next one had been thinking about it anyway. */
  topple(bike: Standing, way: number): void {
    if (bike.fallen) return;
    bike.drop(true);
    this.world.audio.cue('clank', { volume: 0.13, rate: 0.85 + Math.random() * 0.4 });
    this.world.scene.cameras.main.shake(90, 0.003);
    const next = this.neighbour(bike, way);
    if (next) this.world.scene.time.delayedCall(150, () => this.topple(next, way));
    else this.world.scene.time.delayedCall(500, () => this.scold(bike));
  }

  /** The whole row, for whoever forces a pair of handlebars. */
  toppleRow(): void {
    this.topple(this.bikes.at(-6)!, 1);
  }

  private scold({ parking, image }: Standing): void {
    if (this.quiet > 0) return;
    this.quiet = 5;
    const down = this.bikes.filter(({ fallen }) => fallen).length;
    this.world.shout(down > 2 ? `${['Three', 'Four', 'Five', 'Six', 'All'][Math.min(4, down - 3)]} of them. In one morning. Stand them up before anybody counts.`
      : SCOLDS[Math.floor(Math.random() * SCOLDS.length)], { x: image.x, y: image.y - 30 }, parking.owner, 3200);
  }

  private pickUp(): void {
    const bike = this.nearestFallen();
    if (!bike) return;
    this.hands.start({ work: { verb: 'hold', seconds: 0.7 }, done: () => {
      bike.drop(false);
      this.world.audio.cue('clank', { volume: 0.05, rate: 1.3 });
      if (this.bikes.some(({ fallen }) => fallen) || didToday(this.world.state, 'stood-up')) return;
      this.world.apply(state => kindness(state, 'stood-up', 1));
      this.world.speak('All of them standing. One of them facing the wrong way, but standing.');
    } });
  }

  /** Whoever leaves them lying hears about it from somebody else first. */
  private owners(dt: number): void {
    for (const bike of this.bikes) {
      if (!bike.fallen || (bike.fallenFor += dt) < OWNER_COMES) continue;
      bike.drop(false);
      if (!didToday(this.world.state, 'left-lying')) this.remember(bike);
    }
  }

  /** The first time is a warning. */
  private remember({ image, parking }: Standing): void {
    const warned = this.world.state.life.gali.did['left-lying'] !== undefined;
    earn(this.world, state => respectBy(kindness(state, 'left-lying', 0), warned ? -3 : 0));
    this.world.shout(warned ? 'I have picked it up myself. We will not discuss it. We will only remember it.' : 'I have picked it up, because you are new. You are new exactly once.',
      { x: image.x, y: image.y - 30 }, parking.owner, 3400);
  }

  /** Every night they come home, and every morning they have shuffled a little. */
  reset(): void {
    for (const bike of this.bikes) {
      const { x, y } = place(bike.parking);
      bike.drop(false);
      bike.shoved = 0;
      bike.move(x, y);
    }
  }

  /** Nothing of a neighbour's stands where something else has to happen. */
  clear(rect: Rect | null): void {
    const [left, top, w, h] = rect ? placeRect(rect) : [0, 0, 0, 0];
    for (const bike of this.bikes) {
      const { x, y } = place(bike.parking);
      const inside = x > left && x < left + w && y > top && y < top + h;
      if (inside === bike.image.visible) bike.image.setVisible(!inside);
      if (inside) bike.move(-200, y);
      else if (bike.image.x < 0) bike.move(x, y);
    }
  }

  destroy(): void {
    this.world.removeSpot(this.spot);
    for (const bike of this.bikes) bike.destroy();
  }
}
