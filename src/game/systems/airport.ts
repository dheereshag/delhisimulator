import { place } from '../art/airport/plan.ts';
import { landed } from '../life/flights/arrival.ts';
import { board, FIRST_GATE, missed, newGate } from '../life/flights/hall.ts';
import { flightsOf, goTo, patchFlights } from '../life/flights/state.ts';
import { abroadIn, onTrip, tripOf, type Country } from '../life/journey.ts';
import { stageAt } from '../places.ts';
import { advanceMinutes } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { Companion } from './abroad/companion.ts';
import { Arrivals, LANDINGS } from './airport/arrivals.ts';
import { Cabin, SEATED } from './airport/cabin.ts';
import { Departures, STANDS } from './airport/departures.ts';
import { Fence } from './airport/fence.ts';
import { HomeSide } from './airport/homeSide.ts';
import type { HomewardId } from './airport/arrivals/outside.ts';
import { passOver, rideHome } from './airport/landing.ts';
import { missedIt, turnBack } from './airport/missed.ts';
import { registerAirport, type Stage } from './airport/people.ts';
import { Skies } from './airport/skies.ts';
import { declare } from './missions/busy.ts';
import type { Point, System, World } from './world.ts';

const FADE = 300;
/** Minutes to the other end of the building for somebody who will not run. */
const STROLL = 20;

/** Tickets, the airport, the plane, and the ones that only pass overhead. */
class Airport implements System {
  private stage: Stage | null = null;
  private showing = '';
  private skies!: Skies;
  private fence!: Fence;
  private home!: HomeSide;
  private companion!: Companion;
  private moving = false;
  private asking = false;
  /** He was at the door before most of the others, and there is still room for his bag. */
  private first = false;
  private daylight = 1;

  constructor(private readonly world: World) {}

  create(): void {
    const { world } = this;
    registerAirport(world);
    declare(world, 'journey', () => !!this.stage || this.moving || onTrip(world.state));
    this.skies = new Skies(world);
    this.fence = new Fence(world, this.skies, () => this.home.walkIn());
    this.home = new HomeSide(world, () => this.through(() => {
      world.apply(state => goTo(state, 'kerb'));
      this.stand(place(STANDS.kerb!));
    }));
    this.companion = new Companion(world);
    world.scene.events.on('journey:home', this.fly);
  }

  // --- From one place to the next ---

  /** Something changes while it is dark. */
  private through(change: () => void, then: () => void = () => {}): void {
    if (this.moving) return;
    this.moving = true;
    const { cameras, time } = this.world.scene;
    this.world.occupy(true);
    cameras.main.fadeOut(FADE, 12, 10, 8);
    time.delayedCall(FADE + 30, () => {
      change();
      cameras.main.fadeIn(FADE, 12, 10, 8);
      this.world.occupy(false);
      this.moving = false;
      this.follow();
      then();
    });
  }

  private close(): void {
    this.stage?.destroy();
    this.stage = null;
    this.showing = '';
  }

  private stand({ x, y }: Point): void {
    this.world.teleport(x, y);
  }

  private goHome(): void {
    this.close();
    this.home.arrive();
  }

  private onStage(): string {
    const { state, player } = this.world;
    const here = stageAt(player.x, player.y);
    if (here === 'cabin') return 'cabin';
    if (here !== 'airport' || abroadIn(state)) return '';
    return onTrip(state) ? 'arrivals' : 'hall';
  }

  /** Fainting carries him off without using a door, and a saved game puts him back without using one. */
  private follow(): void {
    const wanted = this.onStage();
    if (wanted === this.showing) return;
    this.close();
    this.showing = wanted;
    this.stage = this.open(wanted);
    this.stage?.light?.(this.daylight);
  }

  private open(wanted: string): Stage | null {
    const { world } = this;
    if (wanted === 'hall') return this.hall();
    if (wanted === 'cabin') return new Cabin(world, this.first, () => this.through(() => { this.close(); passOver(world); }));
    if (wanted === 'arrivals') return new Arrivals(world, this.entering, way => this.outside(way));
    return null;
  }

  // --- Leaving ---

  private hall(): Stage {
    const { world } = this;
    return new Departures(world, {
      home: () => turnBack(world, () => this.through(() => this.goHome())),
      dash: () => this.dash(),
      board: early => {
        this.first = early;
        this.sit(state => state);
      },
    });
  }

  private sit(ready: (state: SimState) => SimState): void {
    this.through(() => {
      this.close();
      this.world.apply(state => board(ready(state)));
      this.stand(SEATED);
    });
  }

  /** Through the whole building, past everybody who has time. */
  private dash(): void {
    const { world } = this;
    const gate = newGate(world.state) ?? FIRST_GATE;
    world.play('runway', { skin: 'hall', gate }, ({ finished, score, extra = {} }) => this.through(() => {
      this.close();
      world.apply(state => patchFlights(advanceMinutes(state, extra.minutes ?? STROLL), { gateKnown: true }));
      this.stand(place({ x: 1440, y: 226 }));
    }, () => world.speak(!finished ? 'I walked. With dignity, and with a stitch.' : score > 70 ? 'Made it. Somewhere behind me a trolley is still turning.' : `I am at gate ${gate}. Parts of me are still at gate ${FIRST_GATE}.`, 3600)));
  }

  private miss(): void {
    if (this.asking) return;
    this.asking = true;
    missedIt(this.world, !!this.stage, {
      aboard: () => this.sit(state => goTo(state, 'gate')),
      home: () => { if (this.stage) this.through(() => this.goHome()); },
    }, () => { this.asking = false; });
  }

  // --- Arriving ---

  /** The country he is about to enter, or null on the way home. */
  private get entering(): Country | null {
    const trip = tripOf(this.world.state);
    return trip?.leg === 'out' ? trip.country : null;
  }

  /** The last door opens, over there or here. */
  private outside(way: HomewardId | null): void {
    const { world, entering } = this;
    if (!entering) return this.homecoming(way ?? 'queue');
    this.through(() => {
      this.close();
      world.apply(landed);
      world.scene.events.emit('journey:land', entering);
    });
  }

  private homecoming(way: HomewardId): void {
    let line = '';
    this.through(() => {
      line = rideHome(this.world, way);
      this.goHome();
      if (way === 'scooter') this.home.bringScooter();
    }, () => this.world.speak(line, 6000));
  }

  /** He has set off for home, and it is dark. */
  private readonly fly = (): void => {
    this.close();
    this.world.apply(state => goTo(state, 'cabin'));
    this.stand(SEATED);
    this.follow();
  };

  /** Whoever faints in an airport wakes up at home, and whoever faints over the sea cannot have. */
  private rescue(): void {
    const { state } = this.world;
    const { step } = flightsOf(state);
    if (this.showing || step === 'home') return;
    if (!onTrip(state)) return this.world.apply(s => goTo(s, 'home'));
    if (abroadIn(state)) return;
    this.through(() => this.stand(step === 'cabin' ? SEATED : place(LANDINGS[step] ?? LANDINGS.passport!)), () => this.world.speak('I fainted in public. A stranger held my feet up and another one held my passport. I still have both.', 4600));
  }

  // --- Every frame ---

  update(dt: number): void {
    if (!this.moving) this.follow();
    this.stage?.update(dt);
    this.skies.update(dt, this.showing !== '');
    this.fence.update(dt);
    this.home.update();
    this.companion.update(dt);
    if (this.moving || !this.world.free) return;
    if (missed(this.world.state)) this.miss();
    else this.rescue();
  }

  time(before: SimState): void {
    this.home.time(before);
    this.skies.time();
  }

  light(day: number): void {
    this.daylight = day;
    this.stage?.light?.(day);
    this.skies?.light(day);
    this.fence?.light(day);
  }

  command(action: string, arg = ''): boolean {
    return this.home.command(action, arg);
  }

  destroy(): void {
    this.world.scene.events.off('journey:home', this.fly);
    this.close();
    for (const part of [this.skies, this.fence, this.home, this.companion]) part.destroy();
  }
}

export const createAirport = (world: World): System => new Airport(world);
