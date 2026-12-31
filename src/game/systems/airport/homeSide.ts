import type Phaser from 'phaser';
import { dwellingOf, frontOf } from '../../art/homes/plan.ts';
import { vehicles } from '../../art/vehicles.ts';
import { headingFrame } from '../../art/voxel.ts';
import { rupees } from '../../format.ts';
import { affords } from '../../life/effects.ts';
import { caseBack, traceNews } from '../../life/flights/arrival.ts';
import { uncovered } from '../../life/flights/fares.ts';
import { CAB, cabTime, mayEnter } from '../../life/flights/hall.ts';
import { closeBags, decode, encode, mayCheck, misplaced, packedByHabit, pileFor, pocket } from '../../life/flights/packing.ts';
import { at, flightsOf, note, once, patchFlights, ticketOf, unnote } from '../../life/flights/state.ts';
import { abroadIn, caseLost, onTrip } from '../../life/journey.ts';
import { WAKE_POS } from '../../map.ts';
import { stageAt } from '../../places.ts';
import { advanceMinutes, takeTime } from '../../simulation.ts';
import { registerTurntable } from '../../textures.ts';
import type { SimState } from '../../types.ts';
import { DEPTH_GLOW } from '../depth.ts';
import type { Point, Spot, World } from '../world.ts';
import { order } from './orders.ts';
import { RODE } from './arrivals/outside.ts';
import { prop } from './people.ts';

const CAB_KEY = 'vehicle-car-3';
const BUS = { price: 60, minutes: 80 } as const;
/** A day, for a scooter that has never slept so expensively. */
const PARKING = 200;
const ON_FOOT = 12;
/** Days before the flight on which the suitcase comes down from the cupboard. */
const PACKS = 4;
/** Whoever has less pays what he has. The conductor has seen the suitcase. */
const busFare = ({ balanceInr }: SimState): number => Math.max(0, Math.min(BUS.price, Math.floor(balanceInr)));
/** On the main road, where the lane ends. No cab has ever come further. */
const MOUTH: Point = { x: 178, y: 352 };
const DRIVER = 'Mr Gill, cab since four yesterday';

/** The suitcase by the bed, the cab at the kerb, and everything the airline writes in between. */
export class HomeSide {
  private suitcase: { image: Phaser.GameObjects.Image; spot: Spot } | null = null;
  private cab: { image: Phaser.GameObjects.Image; lamp: Phaser.GameObjects.Image; spot: Spot } | null = null;
  private marked = '';

  constructor(private readonly world: World, private readonly go: () => void) {}

  private get bed(): Point {
    const { x, y } = dwellingOf(this.world.state.life.property.home)?.wake ?? WAKE_POS;
    return { x: x + 20, y: y + 5 };
  }

  private get kerb(): Point {
    const { home } = this.world.state.life.property;
    return dwellingOf(home) ? frontOf(this.world.state).kerb : MOUTH;
  }

  // --- The suitcase ---

  private get packing(): boolean {
    const { state } = this.world;
    const ticket = ticketOf(state);
    return !!ticket && !onTrip(state) && at(state, 'home') && ticket.from - state.day <= PACKS;
  }

  private showCase(): void {
    if (this.packing === !!this.suitcase) return;
    if (this.suitcase) {
      this.world.removeSpot(this.suitcase.spot);
      this.suitcase.image.destroy();
      this.suitcase = null;
      return;
    }
    const { world, bed } = this;
    const image = prop(world, 'case0', bed);
    world.shadow(image);
    const spot = world.addSpot({ id: 'fly:pack', at: bed, radius: 15, prompt: () => flightsOf(world.state).packed.length ? 'Open the suitcase again' : 'Pack for the journey', use: () => this.pack() });
    this.suitcase = { image, spot };
  }

  private pack(): void {
    const { world } = this;
    const ticket = ticketOf(world.state);
    if (!ticket) return;
    const { packed, hook } = flightsOf(world.state);
    world.play('packing', { floor: false, checked: mayCheck(world.state), hook, pile: pileFor(ticket.country, ticket.from), ...encode(packed) }, ({ extra = {}, finished }) => {
      const next = decode(extra);
      if (!next.length && !finished) return;
      world.apply(state => closeBags(state, next));
      if (finished) world.speak(misplaced(next).length ? 'It is shut. Something in there will be discussed at the airport.' : 'It is shut. I have checked for the passport twice, and I will check again on the stairs.', 3800);
    });
  }

  /** Whoever has not packed by three in the morning does it in four minutes. */
  private grab(state: SimState): SimState {
    if (flightsOf(state).packed.some(({ id }) => id === 'papers')) return closeBags(state, flightsOf(state).packed);
    const kept = flightsOf(state).packed;
    return closeBags(state, kept.length ? pocket(kept, 'papers') : packedByHabit(state));
  }

  /** Bags in hand. A scooter that he parked there for a plane he missed has long come home. */
  private setOff(state: SimState): SimState {
    return this.grab(unnote(state, RODE));
  }

  // --- The cab ---

  private showCab(): void {
    const { world } = this;
    const here = cabTime(world.state) && !stageAt(this.kerb.x, this.kerb.y);
    if (here === !!this.cab) return;
    if (this.cab) return this.sendCab();
    const { x, y } = this.kerb;
    if (!world.scene.textures.exists(CAB_KEY)) registerTurntable(world.scene, CAB_KEY, vehicles[CAB_KEY]);
    const image = world.scene.add.image(x, y, CAB_KEY, headingFrame(0, 32)).setDepth(y);
    const lamp = world.glow(x + 36, y - 6, 0.8, { tint: 0xfff0c0, always: true }).setDepth(DEPTH_GLOW).setAlpha(0.6);
    const spot = world.addSpot({ id: 'fly:cab', at: { x, y: y + 6 }, radius: 40, riding: false, prompt: 'To the airport', speaker: DRIVER, use: () => this.leave() });
    this.cab = { image, lamp, spot };
    world.shadow(image);
  }

  private sendCab(): void {
    if (!this.cab) return;
    const { image, lamp, spot } = this.cab;
    this.cab = null;
    this.world.removeSpot(spot);
    lamp.destroy();
    image.destroy();
  }

  private leave(): void {
    const { world } = this;
    const { state } = world;
    const packed = flightsOf(state).packed.length > 0;
    world.menu({
      title: packed ? 'Airport? Hop in. If I close my eyes, talk to me.' : 'Airport? And where is the suitcase, sir?',
      options: [
        { id: 'cab', label: `Go by cab · ${rupees(CAB.price)} · about ${CAB.minutes} min`, icon: 'fly-cab', disabled: !affords(state, { cash: -CAB.price }) },
        { id: 'bus', label: `The night bus · ${busFare(state) ? rupees(busFare(state)) : 'and a kind conductor'} · ${BUS.minutes} min`, icon: 'walk', disabled: !mayEnter(state, BUS.minutes) },
        ...(packed ? [] : [{ id: 'pack', label: 'One moment. I will pack', icon: 'fly-case' as const }]),
      ],
    }, id => id === 'cab' ? this.ride() : id === 'bus' ? this.bus() : world.speak('The suitcase stands next to my bed. It is as empty as I am.', 3000), { from: { at: this.cab?.image ?? world.player, speaker: DRIVER } });
  }

  /** He sits in the back and drives. */
  private ride(): void {
    const { world } = this;
    world.dismount();
    world.play('runway', { skin: 'road' }, ({ extra = {}, score }) => {
      world.audio.play('cash');
      world.apply(state => patchFlights(takeTime(this.setOff(state), extra.minutes ?? CAB.minutes, { cash: -CAB.price }), { jolts: extra.jolts ?? 0 }));
      this.go();
      world.toast(score > 70 ? 'Mr Gill is awake' : 'We are there', { text: extra.jolts > 2 ? 'The suitcase has made friends with every hole on the way.' : '“You should do this for money,” he says. I have just paid him.', icon: 'fly-cab' });
    });
  }

  private bus(): void {
    this.world.dismount();
    this.world.apply(state => patchFlights(takeTime(this.setOff(state), BUS.minutes, { cash: -busFare(state), energy: -4 }), { jolts: 2 }));
    this.go();
    this.world.speak('The night bus stopped at every tree. My suitcase had a seat. I did not.', 4200);
  }

  /** On his own two wheels, with the suitcase between his knees. */
  walkIn(): void {
    const { world } = this;
    const ticket = ticketOf(world.state);
    if (!ticket) return;
    if (!world.state.riding && !world.state.pushing) return this.onFoot();
    const cost = PARKING * (ticket.until - ticket.from + 1);
    if (!affords(world.state, { cash: -cost })) return world.speak(`The parking alone is ${rupees(cost)}. My scooter would live better than I do.`);
    world.dismount();
    world.audio.play('cash');
    world.apply(state => note(patchFlights(takeTime(this.setOff(state), ON_FOOT, { cash: -cost }), { jolts: 4 }), RODE));
    this.go();
    world.speak('With a suitcase between my knees. Two policemen saluted. I think that they meant it.', 4000);
  }

  private onFoot(): void {
    const { world } = this;
    world.apply(state => patchFlights(advanceMinutes(this.setOff(state), ON_FOOT), { jolts: 0 }));
    this.go();
    world.speak('I arrived on foot. The road was not made for that, and it said so with every horn it has.', 4000);
  }

  /** From wherever he is, for people who live in their telephone. */
  private call(): void {
    const { world } = this;
    if (!cabTime(world.state) || !world.free) return world.toast('No cab now', { text: 'It comes on the morning of the flight, from three o’clock on.', icon: 'fly-cab' });
    if (!affords(world.state, { cash: -CAB.price })) return world.toast('Not enough for a cab', { text: 'The night bus stops at the same kerb. Mr Gill will show you where.', icon: 'fly-cab' });
    this.ride();
  }

  // --- What the airline writes ---

  /** The evening before, and the morning on which there is only one thing to do. */
  private remind(): void {
    const { world } = this;
    const { state } = world;
    const ticket = ticketOf(state);
    if (!ticket || onTrip(state) || !world.free) return;
    const { day, minuteOfDay } = state;
    const key = `eve:${ticket.from}`;
    if (day === ticket.from - 1 && minuteOfDay >= 17 * 60 && !once(state, key)) {
      const open = uncovered(state, ticket.from, ticket.until - ticket.from + 1);
      world.apply(s => note(s, key));
      world.audio.cue('message');
      world.toast('Tomorrow, 6:40', { text: open.length ? `The plane leaves tomorrow, and the office expects you at work on day ${open[0]}.` : 'The alarm is set to 3:15. The suitcase stands by the bed. Mum has called twice.', icon: 'fly-plane', tone: open.length ? 'bad' : 'gold' });
    }
  }

  private mark(): void {
    const { state } = this.world;
    const key = cabTime(state) ? 'go' : '';
    if (key === this.marked) return;
    this.marked = key;
    this.world.track('fly-cab', key ? { title: 'Cab to the airport', detail: 'It waits at the kerb. The Fly app can call it as well', icon: 'fly-cab', order: 0, tone: 'gold', target: this.kerb } : null);
  }

  update(): void {
    this.showCase();
    this.showCab();
    this.mark();
    this.remind();
  }

  /** A new day somewhere else, and still the same shirt. */
  time(before: SimState): void {
    const { world } = this;
    if (before.day === world.state.day || !abroadIn(world.state) || !caseLost(world.state)) return;
    const news = traceNews(world.state);
    world.apply(caseBack);
    world.audio.cue('message');
    world.toast(caseLost(world.state) ? 'About the suitcase' : 'The suitcase is here', { text: news ?? '', icon: 'fly-case', tone: caseLost(world.state) ? 'info' : 'good' });
  }

  /** At his own kerb, with everything he has left. */
  arrive(): void {
    const { x, y } = frontOf(this.world.state).door;
    this.world.teleport(x, y + 8);
  }

  /** It has waited at the airport all this time, under a tree, and under the birds in the tree. */
  bringScooter(): void {
    const { kerb } = this;
    this.world.park(kerb.x - 30, kerb.y);
  }

  command(action: string, arg: string): boolean {
    if (!action.startsWith('fly:')) return false;
    const name = action.slice(4);
    if (name === 'cab') this.call();
    else return order(this.world, name, arg);
    return true;
  }

  destroy(): void {
    this.sendCab();
    if (this.suitcase) {
      this.world.removeSpot(this.suitcase.spot);
      this.suitcase.image.destroy();
    }
    this.world.track('fly-cab', null);
  }
}
