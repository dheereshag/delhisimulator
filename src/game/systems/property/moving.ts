import type Phaser from 'phaser';
import { doorOf } from '../../art/homes/plan.ts';
import { HEADINGS, vehicles } from '../../art/vehicles.ts';
import { headingFrame } from '../../art/voxel.ts';
import { rupees } from '../../format.ts';
import { applyEffects, money } from '../../life/effects.ts';
import { holding } from '../../life/loans.ts';
import { laneAlong, lengthOf, route } from '../../life/gig/roads.ts';
import {
  addressOf, breaks, deedOf, guestList, handBack, moveTo, note, once, owedHere, patchProperty, propertyOf, TEMPO, type Held, type HomeId,
} from '../../life/property.ts';
import { befriend, FRIENDS } from '../../life/social.ts';
import { PLACES } from '../../places.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { registerTurntable } from '../../textures.ts';
import { OPENING } from '../gali/doors.ts';
import { pass, perform } from '../office/script.ts';
import type { Point, World } from '../world.ts';
import { homeAt } from './interiors.ts';
import { lines, prop } from './kit.ts';
import { dwelling } from './shell.ts';

const TRUCK = 'vehicle-truck-1';
const DRIVER = 'Chotu, van and opinions';
/** Pixels a second, and how far he may fall behind before Chotu stops for a glass of tea. */
const PACE = 78;
const FAR = 330;
/** What one carton on the road is worth to the rest of them. */
const DROPPED = 0.12;
/** How well a load has kept that stood in the street overnight. */
const WAITED = 0.8;
const ROOM_PACK: Point = { x: 112, y: 134 };
/** The road begins this far from the gate. */
const START = 46;
/** Where she always stands, and where one stands to be told things. */
const AUNTY = { at: { x: 166, y: 228 }, name: 'Sushma aunty' } as const;
const GOODBYE: Point = { x: 142, y: 236 };
const LIFT = 'So. A lift, they tell me. What will you do with a lift? You have legs.';
const KITCHEN = 'So. A kitchen with a wall, they tell me. Who will smell your onions now?';
const FAREWELL = [
  'I have written the meter down. I have written it down twice, so do not ring me.', 'Here. Six flatbreads and the pickle. The jar comes back. That is not a request.', '> She has never once given me the jar.', 'Go. Go, the van is hooting. And eat.',
] as const;

type Trip = { way: Point[]; length: number; gone: number; care: number; drops: number[]; target: HomeId; image: Phaser.GameObjects.Image; stopped: boolean };
interface Dropped { image: Phaser.GameObjects.Image; at: Point }

/** Where a home is left from, and where the tempo has to stop for it. The Enclave has its gate on the ring road. */
function kerbOf(state: SimState, home: HomeId): Point {
  if (home === 'room') return { x: OPENING.x, y: OPENING.y + 16 };
  if (home === 'villa') return PLACES.enclave.curb;
  return home === 'farmhouse' ? kerbOf(state, 'room') : doorOf(home, '').kerb;
}

/** From the last look around an old room to the first box in a new one. */
export class Moving {
  private trip: Trip | null = null;
  private readonly dropped: Dropped[] = [];
  /** The objective is written again only when it says something new. */
  private told = '';

  constructor(private readonly world: World) {
    const { home } = propertyOf(world.state);
    const at = home === 'room' || home === 'farmhouse' ? ROOM_PACK : { x: dwelling(home).door.x + 34, y: dwelling(home).door.y - 26 };
    world.addSpot({
      id: 'homes-pack', at, radius: 14,
      prompt: () => this.trip || !this.targets().length ? null : propertyOf(world.state).packed ? 'Go down to the van. It is loaded' : 'Pack everything, and move', use: () => this.where(),
    });
    this.addTruckSpots();
  }

  private addTruckSpots(): void {
    const { world } = this;
    world.addSpot({
      id: 'homes-carton', at: this.loose, radius: 26, riding: true, first: true, prompt: () => this.dropped.length ? 'Pick up the box' : null, use: () => this.pick(),
    });
    world.addSpot({
      id: 'homes-truck', at: this.cab, radius: 34, first: true, speaker: DRIVER,
      prompt: () => this.arrived ? 'Carry it all in' : this.trip && this.trip.gone <= START ? 'Sit in front with Chotu · 25 min' : null, use: () => this.arrived ? this.carryIn() : this.rideAlong(),
    });
  }

  private readonly loose: Point = { x: 0, y: -900 };
  private readonly cab: Point = { x: 0, y: -900 };

  private get arrived(): boolean {
    return !!this.trip && this.trip.gone >= this.trip.length - 1;
  }

  // --- Before ---

  /** Everywhere he has keys for and does not sleep. Room 11 always takes him back. */
  private targets(): HomeId[] {
    const { state } = this.world;
    const { home, held, boxes } = propertyOf(state);
    if (boxes) return [];
    const his = (one: Held): boolean => one.home !== home && !one.lodger && (one.how === 'rent' || holding(state, deedOf(one.home, one.since)) === 'his');
    return held.filter(his).map(one => one.home);
  }

  private where(): void {
    const { world } = this;
    const owed = owedHere(world.state);
    if (owed) return world.speak(`Not while I owe ${rupees(owed)} here. You do not leave with somebody’s rent in the wardrobe.`, 4200);
    // The tempo may have been standing outside, loaded, since he last looked.
    const { packed } = propertyOf(world.state);
    const poor = !packed && world.state.balanceInr < TEMPO.price;
    const cost = packed ? '' : ` · van ${rupees(TEMPO.price)} · ${TEMPO.minutes} min`;
    const helpers = this.helpers();
    const hands = helpers.length ? `${helpers.map(id => FRIENDS[id]).join(' and ')} will carry` : 'Nobody is free to carry';
    world.menu({ title: `Today, then. ${hands}.`, options: this.targets().map(id => ({
      id, icon: 'crates', disabled: poor, label: `Move to ${addressOf(world.state, id)}${cost}`,
    })) }, id => packed ? this.setOff(id as HomeId, WAITED) : this.farewell(id as HomeId), { cancel: 'One more night here' });
  }

  private helpers(): ReturnType<typeof guestList> {
    return guestList(this.world.state).filter(id => id !== 'aunty' && id !== 'boss').slice(0, 3);
  }

  private farewell(target: HomeId): void {
    const { world } = this;
    if (propertyOf(world.state).home !== 'room' || once(world.state, 'farewell')) return this.loadUp(target);
    pass(world, state => advanceMinutes(state, 5), () => {
      world.teleport(GOODBYE.x, GOODBYE.y);
      perform(world, lines(AUNTY, [target === 'flat' ? LIFT : KITCHEN, ...FAREWELL]), () => {
        world.apply(state => note(befriend(state, 'aunty', 40), 'farewell'));
        this.loadUp(target);
      });
    });
  }

  private loadUp(target: HomeId): void {
    const { world } = this;
    world.play('tempo', { friends: this.helpers().length }, ({ finished, score, extra }) => {
      if (!finished) return;
      const price = TEMPO.price + Math.min(world.state.balanceInr - TEMPO.price, (extra?.behind ?? 0) * TEMPO.again);
      pass(world, state => {
        const helped = this.helpers().reduce((next, id) => befriend(next, id, 20), state);
        return patchProperty(advanceMinutes(money(helped, -Math.min(helped.balanceInr, price)), TEMPO.minutes), { packed: true });
      }, () => this.setOff(target, score));
    });
  }

  // --- On the road ---

  private setOff(target: HomeId, care: number): void {
    const { world } = this;
    const from = kerbOf(world.state, propertyOf(world.state).home);
    const way = route(from, kerbOf(world.state, target));
    if (!world.scene.textures.exists(TRUCK)) registerTurntable(world.scene, TRUCK, vehicles[TRUCK]);
    const image = world.scene.add.image(from.x, from.y, TRUCK, 0);
    world.shadow(image, true);
    const drops = [0.3, 0.55, 0.78].slice(0, care >= 1 ? 1 : care >= 0.7 ? 2 : 3);
    this.trip = { way, length: lengthOf(way), gone: START, care, drops, target, image, stopped: true };
    this.place();
    world.teleport(from.x + 32, from.y - 14);
    world.park(from.x + 56, from.y - 12);
    world.audio.cue('clank');
    world.shout('You go behind on the scooter. If something falls off, it is yours. If nothing falls off, that was me.', this.cab, DRIVER, 5200);
  }

  /** Quicker, warmer, and nobody is looking behind. */
  private rideAlong(): void {
    const { world, trip } = this;
    if (!trip) return;
    pass(world, state => advanceMinutes(state, 25), () => {
      trip.gone = trip.length - 0.5;
      trip.care = Math.max(0, trip.care - trip.drops.length * DROPPED);
      trip.drops = [];
      this.place();
      this.tell('Carry it all in');
      world.teleport(this.cab.x, this.cab.y + 24);
      world.speak('He told me about his divorce, and something fell off at the second roundabout. I did not like to interrupt.', 4600);
    });
  }

  private place(): void {
    const { trip } = this;
    if (!trip) return;
    const spot = laneAlong(trip.way, Math.min(trip.gone, trip.length - 0.5), trip.length);
    if (!spot) return;
    trip.image.setPosition(spot.x, spot.y).setDepth(spot.y).setFrame(headingFrame(spot.angle, HEADINGS));
    Object.assign(this.cab, { x: spot.x, y: spot.y });
  }

  update(dt: number): void {
    const { trip, world } = this;
    if (!trip || !world.free) return;
    if (!this.targets().includes(trip.target)) return this.callBack();
    if (this.arrived) return;
    const { x, y } = world.player;
    const near = Math.hypot(x - trip.image.x, y - trip.image.y) < FAR;
    const { riding } = world.state;
    // He waits at the kerb until there is somebody behind him.
    if (trip.gone <= START && !riding) return this.tell('Get on the scooter and follow the van');
    if (near === trip.stopped) {
      trip.stopped = !near;
      if (!near) world.shout('I am having tea. Take your time. It is by the hour.', this.cab, DRIVER, 3600);
    }
    if (near) trip.gone = Math.min(trip.length - 0.5, trip.gone + PACE * dt);
    this.place();
    if (trip.drops.length && trip.gone / trip.length > trip.drops[0]) this.drop();
    this.tell(this.dropped.length ? 'A box is on the road. Go back for it' : near ? 'Stay behind the van' : 'Chotu is waiting for you');
    if (!this.arrived) return;
    this.tell('Get off, and carry it all in');
    world.audio.cue('quest');
  }

  /** There is a new lock on the door that the tempo was going to. */
  private callBack(): void {
    const { trip, world } = this;
    trip?.image.destroy();
    this.trip = null;
    for (const { image } of this.dropped.splice(0)) image.destroy();
    this.aim();
    Object.assign(this.cab, { x: 0, y: -900 });
    world.track('homes-move', null);
    world.apply(state => patchProperty(state, { packed: false }));
    world.speak('Chotu has carried everything back up, and he has not said a word about it. That is how I know.', 4200);
  }

  private tell(detail: string): void {
    const { trip, world } = this;
    if (!trip) return;
    const said = `${detail} ${Math.round(trip.gone / trip.length * 100)}`;
    if (said === this.told) return;
    this.told = said;
    world.track('homes-move', { title: 'Moving house', detail, progress: trip.gone / trip.length, icon: 'crates', tone: 'gold', order: 1, target: this.dropped[0]?.at ?? { x: this.cab.x, y: this.cab.y } });
  }

  private drop(): void {
    const { trip, world } = this;
    if (!trip) return;
    trip.drops.shift();
    const at = { x: this.cab.x, y: this.cab.y + 14 };
    const image = prop(world, trip.drops.length % 2 ? 'homes-carton-books' : 'homes-carton-pans', at);
    world.scene.tweens.add({ targets: image, angle: { from: -30, to: 0 }, y: { from: at.y - 16, to: at.y }, duration: 420, ease: 'Bounce.easeOut' });
    this.dropped.push({ image, at });
    this.aim();
    world.audio.cue('crash');
    world.speak('Something has left the van.', 2600);
  }

  private aim(): void {
    Object.assign(this.loose, this.dropped[0]?.at ?? { x: 0, y: -900 });
  }

  private pick(): void {
    const { world } = this;
    const box = this.dropped.shift();
    box?.image.destroy();
    this.aim();
    world.audio.cue('pop');
    world.float('One box saved', 'good');
  }

  // --- At the other end ---

  private carryIn(): void {
    const { trip, world } = this;
    if (!trip) return;
    const care = Math.max(0, Math.round((trip.care - this.dropped.length * DROPPED) * 100) / 100);
    const { target } = trip;
    const broke = breaks(world.state);
    world.track('homes-move', null);
    pass(world, state => applyEffects(advanceMinutes(state, 30), { energy: -10 }), () => {
      this.trip = null;
      world.settle(state => moveTo(handBack(state, propertyOf(state).home), target, { boxes: target === 'room' ? 0 : 5, care, broke }), target === 'room' ? ROOM_PACK : dwelling(target as 'flat').door);
    });
  }

  /** Giving up the keys of a rented home, with everything back to Lane No. 9 in one go. */
  back(): void {
    const { world } = this;
    const { home } = propertyOf(world.state);
    if (!world.free || homeAt(world.player.x, world.player.y) !== home) return world.speak('For that I have to stand in it, and look at the walls once more.', 3200);
    if (owedHere(world.state) || world.state.balanceInr < TEMPO.price || this.trip) return world.speak('The rent first, then the van, then the goodbye.', 3200);
    pass(world, state => advanceMinutes(money(state, -TEMPO.price), 90), () => world.settle(state => moveTo(handBack(state, home), 'room'), ROOM_PACK));
  }

  destroy(): void {
    if (this.trip) this.world.track('homes-move', null);
  }
}
