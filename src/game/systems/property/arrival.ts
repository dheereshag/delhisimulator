import { doorOf, GLASS, roomsOf } from '../../art/homes/plan.ts';
import { applyEffects } from '../../life/effects.ts';
import {
  addressOf, dealIs, HOMES, note, once, patchProperty, propertyOf, takeKeys, type Deal, type MarketId,
} from '../../life/property.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { Hands } from '../gali/hands.ts';
import type { Clutter } from '../garage/props.ts';
import type { Bystander } from '../gig/bystander.ts';
import { DEPTH_GLOW } from '../depth.ts';
import { pass, perform } from '../office/script.ts';
import type { Point, World } from '../world.ts';
import { homeAt, type Interiors } from './interiors.ts';
import { BITTU, bittu, lines, prop, type Oddment } from './kit.ts';
import { dwelling, empty, inside } from './shell.ts';

const CARTONS: readonly Oddment[] = ['homes-carton', 'homes-carton-books', 'homes-carton-pans', 'homes-carton-small', 'homes-carton'];
const UNPACK = [
  'Cups. Newspaper from the day I came to Delhi around every one of them.', 'Books that I will read here, now that there is a wall for them.', 'Eight chargers. I have owned three phones.', 'Winter clothes. They smell of the trunk, and the trunk smells of home.',
] as const;

/** Between these the light on the floor comes from the sun. */
const [DAWN, DUSK] = [390, 1080];

/** The first minutes behind a door of his own, and the boxes after them. */
export class Arrival {
  private keeper: Bystander | null = null;
  private readonly step: Point = { x: 0, y: -900 };
  /** The home of his that he has not moved into and is standing in. */
  private bare: { home: MarketId; clutter: Clutter } | null = null;

  constructor(private readonly world: World, private readonly hands: Hands, private readonly interiors: Interiors) {
    world.addSpot({
      id: 'homes-keys', at: this.step, radius: 24, first: true, speaker: BITTU, prompt: () => this.ready ? 'Take the keys from Bittu' : null, use: () => this.handOver(),
    });
    this.boxes();
  }

  /** The game may have been closed while he stood in a home that he does not live in, and that door has to open again. */
  private stay(): void {
    const { player, state } = this.world;
    if (this.bare || state.phase !== 'exploring') return;
    const here = homeAt(player.x, player.y);
    const { home, visit } = propertyOf(state);
    if (here && here !== home && !visit) this.open(here);
  }

  // --- Keys ---

  private get ready(): Deal | null {
    const { deal } = propertyOf(this.world.state);
    return deal?.step === 'keys' && !dealIs(this.world.state, 'seized') ? deal : null;
  }

  update(dt: number): void {
    const { ready, keeper } = this;
    this.stay();
    if (ready && !keeper) {
      const { door } = doorOf(ready.home, ready.listing);
      Object.assign(this.step, { x: door.x + (ready.home === 'floor' ? -18 : 18), y: door.y + 10 });
      this.keeper = bittu(this.world, this.step);
    }
    // The bank has changed its mind before he got here.
    if (!ready && keeper) this.dismiss();
    this.keeper?.update(dt);
  }

  private dismiss(): void {
    this.keeper?.leave(400);
    this.keeper = null;
    Object.assign(this.step, { x: 0, y: -900 });
  }

  private handOver(): void {
    const { world } = this;
    const deal = this.ready!;
    const by = { at: this.step, name: BITTU };
    const lift = deal.home === 'flat' ? 'The lift is having a day off.' : 'Mind the first step. It was there before the house.';
    perform(world, lines(by, ['Seven keys. Four are for this door, one is for a door we never found.', `The lock is a little shy. It wants to be turned in a certain way. Watch my hand. ${lift}`]), () => this.unlock(deal));
  }

  /** Which way the key goes, shown once by a man who is already putting his helmet on. */
  private unlock(deal: Deal): void {
    const { world } = this;
    this.hands.start({ work: { verb: 'calls', count: 3, memory: true }, done: how => {
      world.apply(takeKeys);
      world.audio.play('doorOpen');
      if (how === 'spoilt') world.speak('Left, left, no. Right, left. I say please. It opens.', 2600);
      this.dismiss();
      pass(world, state => advanceMinutes(state, 5), () => {
        this.enter(deal.home);
        this.firstTime(deal.home);
      });
    } });
  }

  // --- An empty home ---

  /** Going into one of his own homes, furnished or not. */
  enter(home: MarketId): void {
    const { door } = dwelling(home);
    if (propertyOf(this.world.state).home !== home) this.open(home);
    this.world.teleport(door.x, door.y - 4);
  }

  private open(home: MarketId): void {
    if (this.bare?.home === home) return;
    this.bare?.clutter.clear();
    const { world } = this;
    const clutter = empty(world, this.interiors, home);
    this.bare = { home, clutter };
    const { door, middle } = dwelling(home);
    clutter.spot({ id: 'homes-out', at: door, radius: 16, prompt: 'Go out, and lock it twice', use: () => this.goOut(home) });
    clutter.spot({
      id: 'homes-floor', at: middle, radius: 18, prompt: () => once(world.state, 'floor-' + home) ? null : 'Sit on the floor with a flask of chai · 20 min', use: () => this.sitDown(home),
    });
  }

  goOut(home: MarketId): void {
    const { world } = this;
    const listing = propertyOf(world.state).held.find(one => one.home === home)?.listing ?? '';
    world.audio.play('doorClose');
    pass(world, state => state, () => {
      this.bare?.clutter.clear();
      this.bare = null;
      const { door } = doorOf(home, listing);
      world.teleport(door.x, door.y + 4);
    });
  }

  private firstTime(home: MarketId): void {
    const { world } = this;
    const { middle, beam } = dwelling(home);
    const glass = GLASS[home];
    const { x, y } = glass ? inside(home, roomsOf(home).main.x + glass.x - 14, -8) : beam;
    const { minuteOfDay } = world.state;
    const night = minuteOfDay < DAWN || minuteOfDay >= DUSK;
    const sun = world.scene.add.image(x, y, 'sunlight').setOrigin(0).setDepth(DEPTH_GLOW).setAlpha(0);
    if (night) sun.setTint(0x9fb8e8);
    this.bare?.clutter.image(sun);
    world.scene.tweens.add({ targets: sun, alpha: night ? 0.4 : 0.75, duration: 2200 });
    const hello = (text: string, ms: number, x: number): void => void world.scene.time.delayedCall(ms, () => world.float(text, 'gold', { x: middle.x + x, y: middle.y - 40 }));
    world.speak('Hello?', 1500);
    hello('hello', 900, 40);
    hello('ello', 1500, 80);
    hello('lo', 2100, 120);
    world.scene.time.delayedCall(2700, () => {
      world.audio.cue('level-up');
      world.speak(`It answers. There is nothing here except an echo and a rectangle of ${night ? 'moon' : 'sun'}, and both of them are mine.`, 5200);
      world.toast(HOMES[home].name, { text: 'Walk about in it. There is a good place on the floor.', tone: 'gold', icon: 'key' });
    });
  }

  private sitDown(home: MarketId): void {
    const { world } = this;
    pass(world, state => note(applyEffects(advanceMinutes(state, 20), { fun: 18, energy: 6, mood: 'happy' }), 'floor-' + home), () => {
      world.audio.cue('slurp');
      perform(world, [
        { text: 'The chai has walked here inside my jacket, and it is still hot.' }, { text: 'I rang Mum and held the phone up to the empty room. She said it looks very clean.' },
        { text: 'I came to this city with a bag. I would like to tell that boy about this floor. He would ask what is wrong with it.' },
      ], () => {});
    });
  }

  // --- Boxes ---

  private boxes(): void {
    const { world } = this;
    const { home, boxes } = propertyOf(world.state);
    if (home === 'room' || home === 'farmhouse') return;
    const { middle, door } = dwelling(home);
    world.addSpot({ id: 'homes-out-own', at: door, radius: 15, prompt: 'Go out', use: () => this.goOut(home) });
    for (let i = 0; i < boxes; i++) this.carton(i, { x: middle.x - 34 + i % 3 * 26, y: middle.y + 18 + Math.floor(i / 3) * 20 });
    if (boxes && !once(world.state, 'arrived-' + home)) {
      world.scene.time.delayedCall(1200, () => {
        world.apply(state => note(state, 'arrived-' + home));
        world.speak('Everything I own, in the wrong place. I have never been so pleased with a mess.', 4600);
      });
    }
  }

  private carton(i: number, at: Point): void {
    const { world } = this;
    const image = prop(world, CARTONS[i], at);
    world.shadow(image, true);
    const spot = world.addSpot({
      id: 'homes-box-' + i, at, radius: 12, prompt: 'Open the box · 10 min', use: () => this.hands.start({ work: { verb: 'turns', count: 6 }, done: () => {
        world.removeSpot(spot);
        world.scene.tweens.add({ targets: image, scaleY: 0.1, alpha: 0, duration: 260, onComplete: () => image.destroy() });
        world.audio.cue('pop');
        world.apply(state => patchProperty(applyEffects(advanceMinutes(state, 10), { fun: 3 }), { boxes: Math.max(0, propertyOf(state).boxes - 1) }));
        this.unpacked();
      } }),
    });
  }

  private unpacked(): void {
    const { world } = this;
    const { home, boxes, broke, care } = propertyOf(world.state);
    if (boxes === 2 && broke) return void perform(world, [{ text: `The newspaper is wet, or it is only quiet. It is ${broke}. In three pieces.` }, { text: 'I have put the pieces on the shelf. They are also moving in.' }], () => world.apply(state => patchProperty(state, { broke: '' })));
    if (boxes) return world.speak(UNPACK[boxes % UNPACK.length], 3800);
    world.audio.cue('quest');
    world.apply(state => applyEffects(state, { fun: 10, mood: 'happy' }));
    world.hud({ type: 'card', card: {
      kicker: `Day ${world.state.day}`, title: addressOf(world.state, home), lines: [
        care >= 0.8 ? 'Everything arrived, apart from one thing that was never going to.' : 'The van took the scenic route. Some of the furniture now has character.', 'There is one more thing to do: fill it with people. The Homes app knows who would come, any evening from five.',
      ], icon: 'homes', tone: 'gold', button: 'Put the kettle on',
    } });
  }
}
