import { currentOwned, didToday, did, endTrial, everDid, ownedBy, patchGarage, patchOwned, switchTo } from '../../life/garage.ts';
import { modelOf } from '../../life/garage/catalogue.ts';
import { kerbBeside } from '../../life/garage/kerb.ts';
import { ROOM_IDS, type RoomId } from '../../life/garage/rooms.ts';
import { PLACES, stageAt } from '../../places.ts';
import type { Point, World } from '../world.ts';
import { Delivery } from './delivery.ts';
import type { Desk } from './desk.ts';
import { Showroom } from './showroom.ts';
import { TestDrive } from './testDrive.ts';

export interface Way { door: Point; curb: Point }

/** Nobody comes in after eight, and by half past the lights go out over whoever is still in there. */
const HOURS = { open: 10 * 60, close: 20 * 60, dark: 20 * 60 + 30 } as const;
const FADE = 140;

const WAYS: Record<Exclude<RoomId, 'marble'>, Way> = { wheels: PLACES.wheels, electric: PLACES.socket, family: PLACES.family };
const SHUT = 'Shut. Opens at ten. A sign says “back in five minutes”, in paint.';

/** On his feet between the car and the shop. */
export function beside(way: Way): Point {
  const { x, y } = kerbBeside(way);
  const away = Math.hypot(way.door.x - x, way.door.y - y) || 1;
  return { x: x + (way.door.x - x) / away * 22, y: y + (way.door.y - y) / away * 22 };
}

/** Doors, test drives and new keys: everything between the pavement and the price sheet. */
export class Shops {
  private showroom: Showroom | null = null;
  private readonly drive: TestDrive;
  private readonly delivery: Delivery;
  private moving = false;
  private settled = false;

  constructor(private readonly world: World, private readonly desk: Desk) {
    this.drive = new TestDrive(world);
    this.delivery = new Delivery(world);
    for (const id of ROOM_IDS) if (id !== 'marble') this.door(id, WAYS[id]);
  }

  private door(id: RoomId, way: Way): void {
    const { name } = PLACES[id === 'electric' ? 'socket' : id as 'wheels' | 'family'];
    this.world.addSpot({ id: `door-${id}`, prompt: name, radius: 26, at: way.door, use: () => this.enter(id, way) });
  }

  /** After a break, once he has been put back where he was: the room round him again, and nobody else’s keys in his pocket. */
  private restore(): void {
    const { world } = this;
    this.settled = true;
    const { garage } = world.state.life;
    if (garage.trial) {
      world.dismount();
      world.apply(state => patchGarage(endTrial(state), { company: [] }));
      this.parkHis();
    }
    const inside = stageAt(world.player.x, world.player.y) === 'showroom';
    if (inside && garage.room) this.showroom = this.dress(garage.room);
    else if (inside) world.teleport(PLACES.family.door.x, PLACES.family.door.y + 12);
    else if (garage.room) world.apply(state => patchGarage(state, { room: null }));
  }

  private parkHis(): void {
    const { at, heading } = currentOwned(this.world.state);
    this.world.park(at.x, at.y, heading);
  }

  private get way(): Way {
    const { room, way } = this.world.state.life.garage;
    return way ?? (room && room !== 'marble' ? WAYS[room] : PLACES.family);
  }

  enter(id: RoomId, way: Way): void {
    const { minuteOfDay } = this.world.state;
    if (minuteOfDay < HOURS.open || minuteOfDay >= HOURS.close) return this.world.speak(SHUT, 3200);
    this.through(() => this.show(id, way));
  }

  private show(id: RoomId, { door, curb }: Way, words?: string): void {
    const { world } = this;
    world.apply(state => patchGarage(state, { room: id, way: { door: { ...door }, curb: { ...curb } } }));
    this.showroom?.clear();
    this.showroom = this.dress(id);
    world.teleport(this.showroom.mat.x, this.showroom.mat.y);
    if (words) world.shout(words, this.showroom.counter.seller, this.showroom.counter.name, 5000);
    else this.showroom.greet();
  }

  private dress(id: RoomId): Showroom {
    return new Showroom(this.world, id, this.desk, {
      leave: () => this.through(() => this.leave(this.way.door)),
      drive: errand => {
        const { way } = this;
        this.drive.start(errand, way, words => {
          this.parkHis();
          this.show(errand.room, way, words);
        });
      },
      sold: key => this.delivery.start(this.showroom!, key, () => this.through(() => this.collect(key, this.way))),
    });
  }

  private leave({ x, y }: Point): void {
    this.showroom?.clear();
    this.showroom = null;
    this.world.apply(state => patchGarage(state, { room: null, way: null }));
    this.world.teleport(x, y + 12);
  }

  private lightsOut(): void {
    this.through(() => {
      this.leave(this.way.door);
      this.world.speak('They put the lights out one after the other. The last one was above me.', 4200);
    });
  }

  /** Outside, next to it, with the key in his hand. */
  collect(key: string, way: Way): void {
    const { world } = this;
    const { x, y } = world.scooter;
    if (world.state.life.garage.current !== key) world.apply(state => switchTo(state, key, { x, y, heading: world.motion.heading }));
    const { heading, ...at } = kerbBeside(way);
    const { x: left, y: top } = beside(way);
    if (this.showroom) this.leave(way.door);
    world.teleport(left, top);
    world.park(at.x, at.y, heading);
    world.apply(state => patchOwned(state, key, { at, heading }));
    this.news(key);
  }

  private news(key: string): void {
    const { world } = this;
    const { model } = ownedBy(world.state, key)!;
    const { wheels, name } = modelOf(model);
    const id = wheels === 4 ? 'first car' : 'first bike';
    if (everDid(world.state, id) || didToday(world.state, id)) return world.toast(`The ${name} is yours`, { text: 'F gets you on. The Garage app keeps its papers.', icon: 'key', tone: 'gold' });
    world.apply(state => did(state, id));
    world.audio.cue('phone');
    world.toast('Mum', { tone: 'gold', icon: 'garage', text: wheels === 4 ? 'I have told the building. Does it have a seat for me? I am coming on Sunday.' : 'Send a photo. Not of it. Of you on it. With the helmet.' });
  }

  /** A blink of the camera, which is what a door is. */
  private through(then: () => void): void {
    if (this.moving) return;
    this.moving = true;
    const { scene, audio } = this.world;
    audio.play('doorOpen');
    scene.cameras.main.fadeOut(FADE, 12, 10, 8);
    scene.time.delayedCall(FADE + 20, () => {
      then();
      scene.cameras.main.fadeIn(FADE, 12, 10, 8);
      this.moving = false;
    });
  }

  update(dt: number): void {
    if (!this.settled) this.restore();
    this.drive.update(dt);
    this.delivery.update(dt);
    if (!this.showroom) return;
    // Fainting and falling asleep take him home without asking for the door.
    if (stageAt(this.world.player.x, this.world.player.y) !== 'showroom' && !this.moving) {
      this.showroom.clear();
      this.showroom = null;
      if (this.world.state.life.garage.room) this.world.apply(state => patchGarage(state, { room: null, way: null }));
      return;
    }
    this.showroom.update(dt);
    const { free, state: { minuteOfDay } } = this.world;
    if (free && !this.moving && (minuteOfDay < HOURS.open || minuteOfDay >= HOURS.dark)) this.lightsOut();
  }

  destroy(): void {
    this.drive.destroy();
    this.delivery.destroy();
    this.showroom?.clear();
  }
}
