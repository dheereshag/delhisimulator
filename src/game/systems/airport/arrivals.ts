import type Phaser from 'phaser';
import { arrivalPanes, paintArrivals } from '../../art/airport/arrivals.ts';
import { ARRIVALS, DOOR, FORECOURT, HALL, place, placeRect } from '../../art/airport/plan.ts';
import { flightsOf, once, paidFor, past, type Step } from '../../life/flights/state.ts';
import type { Country } from '../../life/papers.ts';
import type { Rect } from '../../map.ts';
import { canvas } from '../../minigames/gym/picture.ts';
import { Clutter } from '../garage/props.ts';
import type { World } from '../world.ts';
import { BeltRoom } from './arrivals/belt.ts';
import { CustomsRoom } from './arrivals/customs.ts';
import { OutsideRoom, type HomewardId } from './arrivals/outside.ts';
import { PassportRoom } from './arrivals/passport.ts';
import { Travellers } from './crowd.ts';
import { Curbside } from './curbside.ts';
import { Night } from './night.ts';
import type { Stage } from './people.ts';
import { Luggage } from './trolley.ts';

export const LANDINGS: Partial<Record<Step, { x: number; y: number }>> = { passport: { x: 34, y: 206 }, belt: { x: 324, y: 214 }, customs: { x: 768, y: 214 }, out: { x: 950, y: 214 } };

const TASKS: Partial<Record<Step, { title: string; detail: string; icon: string; x: number }>> = {
  passport: { title: 'Passport control', detail: 'Pick a queue. Say as little as possible', icon: 'papers-passport', x: 214 },
  belt: { title: 'Find the suitcase', detail: 'It is the black one', icon: 'fly-case', x: 530 },
  customs: { title: 'Customs', detail: 'Red to declare something, green to say nothing', icon: 'papers-eye', x: 850 },
  out: { title: 'Out', detail: '', icon: 'walk', x: 1262 },
};

/** The same hall everywhere in the world, with another word over the door. */
export class Arrivals implements Stage {
  private readonly clutter: Clutter;
  private readonly crowd: Travellers;
  private readonly rooms: Stage[];
  private readonly barriers = new Map<Step, Phaser.Physics.Arcade.StaticBody>();
  private readonly night: Night;
  private luggage: Luggage | null = null;
  private shown = '';

  constructor(private readonly world: World, private readonly where: Country | null, out: (way: HomewardId | null) => void) {
    this.clutter = new Clutter(world);
    const { x, y } = place({ x: 0, y: 0 });
    this.clutter.image(world.scene.add.image(x, y, canvas(world.scene, 'airport-hall', paintArrivals(where ?? 'home'))).setOrigin(0).setDepth(1));
    this.walls();
    this.crowd = new Travellers(world, [{ from: ARRIVALS.belt.from, to: ARRIVALS.belt.to, aisles: [162, 276, 158] }, ARRIVALS.outside], [], 5);
    const { to } = ARRIVALS.outside;
    this.night = new Night(world, [to, 0, HALL.w - to, HALL.h], arrivalPanes());
    this.rooms = [new Curbside(world, { lane: to + FORECOURT.pavement + 34, from: 900, to: HALL.w }), new PassportRoom(world, where), new BeltRoom(world, where, () => this.load()), new CustomsRoom(world, where), new OutsideRoom(world, where, out)];
    if (past(world.state, 'belt') && paidFor(world.state, 'bag')) this.load();
    world.audio.bed('crowd', where ? 0.02 : 0.045);
    if (!where) world.audio.bed('traffic', 0.02);
  }

  private walls(): void {
    const { to } = ARRIVALS.outside;
    const edges: Rect[] = [[0, 0, to, HALL.wall + 6], [-12, 0, 20, HALL.h], [to - 4, 0, 20, HALL.h], [0, HALL.foot, to, 20]];
    const doors = [['passport', ARRIVALS.passport.to], ['belt', ARRIVALS.belt.to], ['customs', ARRIVALS.customs.to]] as const;
    const inner = doors.flatMap(([, x]): Rect[] => [[x - 3, HALL.wall, 6, DOOR.top - 12 - HALL.wall], [x - 3, DOOR.bottom + 2, 6, HALL.foot - DOOR.bottom]]);
    for (const rect of [...edges, ...inner]) this.clutter.wall(...placeRect(rect) as [number, number, number, number]);
    for (const [step, x] of doors) if (!past(this.world.state, step)) this.barriers.set(step, this.world.addWall(placeRect([x - 3, DOOR.top - 14, 6, DOOR.bottom - DOOR.top + 18])));
  }

  private load(): void {
    const { world } = this;
    if (world.state.life.journey.trip?.caseDue) return;
    this.luggage?.destroy();
    this.luggage = new Luggage(world, false, flightsOf(world.state).tag, () => {});
  }

  light(day: number): void {
    this.night.light(day);
  }

  update(dt: number): void {
    this.crowd.update(dt);
    this.luggage?.update(dt, this.crowd.walkers);
    for (const room of this.rooms) room.update(dt);
    for (const [step, body] of this.barriers) if (past(this.world.state, step)) {
      this.world.removeWall(body);
      this.barriers.delete(step);
      this.world.audio.play('doorOpen');
    }
    this.guide();
  }

  private guide(): void {
    const { state } = this.world;
    const { step } = flightsOf(state);
    if (step === this.shown) return;
    this.shown = step;
    const task = TASKS[step];
    this.world.track('fly', task ? { title: task.title, detail: step === 'out' ? this.where ? 'Money and a SIM card first, or simply out' : 'Taxi, tout or metro' : task.detail, icon: task.icon, order: 0, target: place({ x: task.x, y: 214 }) } : null);
    if (step === 'out' && !this.where && !once(state, 'smell')) this.world.speak('Then the glass door opens. Dust, diesel, cardamom, somebody shouting a name. Nobody tells you that you can miss a noise.', 5200);
  }

  destroy(): void {
    this.luggage?.destroy();
    this.world.track('fly', null);
    for (const bed of ['crowd', 'traffic'] as const) this.world.audio.bed(bed, 0);
    for (const body of this.barriers.values()) this.world.removeWall(body);
    this.barriers.clear();
    for (const room of this.rooms) room.destroy();
    this.crowd.destroy();
    this.night.destroy();
    this.clutter.clear();
  }
}
