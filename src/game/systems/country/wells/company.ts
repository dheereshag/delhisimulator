import type { CarrierId } from '../../../art/country/carriers.ts';
import { WELL } from '../../../art/country/wells.ts';
import { POSE } from '../../../art/landmarks/folk.ts';
import type { Point, World } from '../../world.ts';
import type { Facing } from '../../gali/actor.ts';
import { Figure } from '../figure.ts';
import { place } from '../../../art/country/plan.ts';

/** Water is fetched before the heat and after it. */
const HOURS = [[330, 570], [1005, 1175]] as const;
/** Where they stand round a well: whoever has the rope, and whoever is next. */
const PLACES: ReadonlyArray<readonly [x: number, y: number, face: Facing]> = [[-31, -3, 'right'], [-15, 10, 'up'], [12, 11, 'up']];
const [WALK, LADEN] = [38, 30];
/** Seconds with the rope, and at home before the next pot. */
const [DRAWS, RESTS] = [8, 14];
const NEAR = 520;

export interface Fetcher { id: CarrierId; home: Point }
type Doing = 'home' | 'coming' | 'drawing' | 'going';

/** Somebody with a pot, between a door and a well. */
class Carrier {
  private readonly empty: Figure;
  private readonly full: Figure;
  private readonly spot: Point;
  private readonly face: Facing;
  private doing: Doing = 'home';
  private left = 0;

  constructor(world: World, private readonly fetcher: Fetcher, well: Point, private readonly turn: number) {
    const { id, home } = fetcher;
    const [dx, dy, face] = PLACES[turn];
    this.spot = { x: well.x + dx, y: well.y + dy };
    this.face = face;
    this.empty = new Figure(world, 'water-' + id, home).show(false);
    this.full = new Figure(world, `water-${id}-pot`, home).show(false);
  }

  /** Has the rope in both hands just now. */
  get hauling(): boolean { return this.doing === 'drawing' && this.turn === 0; }

  /** Already there, as if he had come a little late. */
  arrive(): void {
    this.empty.put(this.spot).show(true);
    this.full.show(false);
    this.draw(1 + Math.random() * DRAWS);
  }

  hide(): void {
    this.doing = 'home';
    this.left = this.turn * 3 + Math.random() * RESTS;
    this.empty.stop().show(false);
    this.full.stop().show(false);
  }

  private come(): void {
    this.doing = 'coming';
    this.empty.put(this.fetcher.home).show(true).stand(null).go(this.spot, WALK, () => this.draw(DRAWS));
  }

  private draw(seconds: number): void {
    [this.doing, this.left] = ['drawing', seconds];
    this.empty.stand(null, this.face);
  }

  private leave(): void {
    this.doing = 'going';
    this.empty.show(false);
    this.full.put(this.spot).show(true);
    this.full.go(this.fetcher.home, LADEN, () => this.hide());
  }

  /** `thirsty` is false when it is too hot, too late or too dark to begin. */
  update(dt: number, thirsty: boolean): void {
    this.empty.update(dt);
    this.full.update(dt);
    if (this.doing === 'coming' || this.doing === 'going') return;
    this.left -= dt;
    if (this.hauling) this.empty.stand(this.left % 0.9 < 0.45 ? POSE.clap : POSE.eat);
    if (this.left > 0) return;
    if (this.doing === 'drawing') this.leave();
    else if (thirsty) this.come();
  }
}

/** The women and children of one well, at the two ends of the day. */
export class Company {
  private readonly all: Carrier[];
  private readonly at: Point;
  private near = false;
  private were = false;
  private clock = 0;

  constructor(private readonly world: World, well: Point, fetchers: readonly Fetcher[], private readonly image: Phaser.GameObjects.Image) {
    this.at = place(well);
    this.all = fetchers.map((fetcher, turn) => new Carrier(world, fetcher, well, turn));
  }

  private get thirsty(): boolean {
    const { minuteOfDay } = this.world.state;
    return HOURS.some(([from, to]) => minuteOfDay >= from && minuteOfDay < to);
  }

  /** After a jump of the clock. Whoever is on the way goes on. */
  hour(): void {
    const { thirsty } = this;
    if (thirsty !== this.were && this.near) this.settle();
    this.were = thirsty;
  }

  /** As it is at this hour, whatever it was before. */
  private settle(): void {
    for (const carrier of this.all) this.thirsty ? carrier.arrive() : carrier.hide();
  }

  update(dt: number, busy: boolean): void {
    const { player } = this.world;
    const near = Math.hypot(player.x - this.at.x, player.y - this.at.y) < NEAR;
    if (near !== this.near) {
      this.near = near;
      near ? this.settle() : this.all.forEach(carrier => carrier.hide());
    }
    if (!near) return;
    for (const carrier of this.all) carrier.update(dt, this.thirsty);
    if (!busy) this.turnWheel(dt);
  }

  private turnWheel(dt: number): void {
    const hauling = this.all.some(carrier => carrier.hauling);
    this.clock += dt;
    const frame = hauling ? 1 + Math.floor(this.clock * 5) % WELL.spokes : 0;
    const name = this.image.frame.name.replace(/\d$/, String(frame));
    if (name !== this.image.frame.name) this.image.setFrame(name);
  }
}
