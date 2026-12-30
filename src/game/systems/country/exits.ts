import { place, SPOTS } from '../../art/country/plan.ts';
import { WORLD_WIDTH } from '../../config.ts';
import { applyEffects } from '../../life/effects.ts';
import { advanceMinutes } from '../../simulation.ts';
import { MARKET_ROAD } from '../../surface.ts';
import type { SimState } from '../../types.ts';
import type { World } from '../world.ts';
import { wanted } from '../gali/wanted.ts';

const FADE = 260;
/** How near the edge of either map he is before the other one begins. */
const EDGE = 16;
/** Where the market road comes back into the picture, on the side that drives west. */
const CITY_EDGE = { x: WORLD_WIDTH - 30, y: MARKET_ROAD.middle - 20 } as const;
/** Nobody comes back into the city faster than this, or finds a bumper this close when the light returns. */
const [ENTERS, CLEAR] = [190, 340];
/** Somebody always stops for a man who is walking to the city. */
const LIFT = 40;
export const BUS = { fare: 20, minutes: 45, from: 5 * 60, until: 21 * 60 } as const;
export const busRuns = ({ minuteOfDay }: Pick<SimState, 'minuteOfDay'>): boolean => minuteOfDay >= BUS.from && minuteOfDay < BUS.until;
/** The stop just before the last signboard. */
export const CITY_STOP = { x: WORLD_WIDTH - 96, y: MARKET_ROAD.bottom + 12 } as const;

/** The two ends of the highway, and the bus that connects them for people without wheels. */
export class Exits {
  private moving = false;

  constructor(private readonly world: World, private readonly arrive: () => void) {}

  update(inside: boolean): void {
    const { world } = this;
    if (this.moving || !world.free) return;
    const { x, y } = world.player;
    const { velocity } = world.player.body!;
    // The edge of the map is as hard as a wall, so the fast ones leave a little before it.
    const edge = EDGE + Math.abs(velocity.x) * (FADE + 60) / 1000;
    const going = velocity.x || wanted(world).x;
    if (inside) {
      if (x < edge && going < 0 && Math.abs(y - place(SPOTS.arrival).y) < 60) this.pass('home');
    } else if (x > WORLD_WIDTH - edge && going > 0 && y > MARKET_ROAD.top - 8 && y < MARKET_ROAD.bottom + 24) this.pass('out');
  }

  private pass(way: 'out' | 'home'): void {
    const { riding } = this.world.state;
    if (!riding) return way === 'out' ? this.tooFar() : this.lift();
    this.fade(() => this.move(way));
  }

  /** Fourteen kilometres is a long way to push anything. */
  private tooFar(): void {
    const { player } = this.world;
    player.setX(WORLD_WIDTH - EDGE - 6);
    this.world.speak(this.world.state.pushing ? 'Fourteen kilometres of pushing. No.' : 'Fourteen kilometres on foot. There is a bus stop right behind me.');
  }

  /** The last bus has gone, or there is a scooter to push: a truck stops all the same. */
  private lift(): void {
    const { world } = this;
    this.moving = true;
    world.player.setVelocity(0, 0);
    world.pass(state => advanceMinutes(state, LIFT), () => {
      this.moving = false;
      this.move('home');
      world.speak(world.state.pushing ? 'A truck stopped. The scooter rode with the cauliflowers, and I rode with the driver’s opinions.' : 'A truck stopped before I had put my thumb out. He only wanted somebody to hear the second verse.', 4600);
    });
  }

  private move(way: 'out' | 'home'): void {
    const { world } = this;
    const kept = { ...world.motion };
    const { x, y } = way === 'out' ? place(SPOTS.arrival) : CITY_EDGE;
    world.rideTo(x, y);
    // The road goes on, and so does he, at the speed he had.
    const speed = Math.min(way === 'home' ? ENTERS : Infinity, Math.max(90, Math.hypot(kept.vx, kept.vy)));
    const heading = way === 'out' ? 0 : Math.PI;
    if (!world.state.riding) return;
    Object.assign(world.motion, kept, { heading, vx: Math.cos(heading) * speed, vy: 0, slip: 0, sliding: 0, lean: 0 });
    world.player.setVelocity(world.motion.vx, 0);
  }

  /** The bus stops wherever anybody looks at it. Whoever is short pays what he has. */
  ride(to: 'village' | 'city'): void {
    const { world } = this;
    const { x, y } = to === 'village' ? place(SPOTS.busStop) : CITY_STOP;
    world.pass(state => applyEffects(advanceMinutes(state, BUS.minutes), { cash: -Math.min(BUS.fare, Math.max(0, state.balanceInr)) }), () => {
      world.teleport(x, y);
      this.arrive();
    });
  }

  private fade(move: () => void): void {
    const { scene } = this.world;
    this.moving = true;
    scene.cameras.main.fadeOut(FADE, 12, 10, 8);
    scene.time.delayedCall(FADE + 20, () => {
      move();
      this.arrive();
      scene.cameras.main.fadeIn(FADE * 1.6, 12, 10, 8);
      this.moving = false;
      // The city sends out its traffic a frame after he is back.
      scene.time.delayedCall(40, () => this.makeRoom());
    });
  }

  private makeRoom(): void {
    const { traffic, player } = this.world;
    for (const vehicle of [...traffic.vehicles]) if (Math.abs(vehicle.x - player.x) < CLEAR && Math.abs(vehicle.y - player.y) < CLEAR / 4) traffic.remove(vehicle);
  }
}
