import { rupees } from '../format.ts';
import { errand } from '../life/outings/letter.ts';
import { LAST_TRAIN, untilLast } from '../life/outings/metro.ts';
import { isTrip, patchOutings, type TripId } from '../life/outings/places.ts';
import { deliverPost, hang, settlePrints } from '../life/outings/wares.ts';
import { stageAt } from '../places.ts';
import type { SimState } from '../types.ts';
import { Street } from './crowd/street.ts';
import { Camera } from './trips/camera.ts';
import { FirstLook } from './trips/firstLook.ts';
import { GATE_MARK } from './trips/ground.ts';
import { Host } from './trips/host.ts';
import { furnish, type Going } from './trips/places/index.ts';
import { Shelf } from './trips/shelf.ts';
import { Site } from './trips/site.ts';
import { Station } from './trips/station.ts';
import type { System, World } from './world.ts';

/** Minutes before the last train at which he looks at his watch. */
const WARNINGS = [60, 20] as const;

/** Everything that exists only while he is at one of the five places. */
interface Stay { site: Site; host: Host; going: Going; friend: string | null }

/** Five places at the other end of the metro, and everything that leads there and back. */
export function createTrips(world: World): System {
  let street: Street;
  let station: Station;
  let camera: Camera;
  let shelf: Shelf;
  /** What the errand and the shelf were last drawn from. */
  let known: SimState['life']['outings'] | null = null;
  let stay: Stay | null = null;
  let look: FirstLook | null = null;
  let light = 1;

  function settle(): void {
    const here = stageAt(world.player.x, world.player.y);
    const { trip } = world.state.life.outings;
    if (stay?.site.place === here && (!trip || trip.friend === stay.friend)) return;
    leave();
    if (isTrip(here)) stay = open(here);
    else if (trip && world.free) world.apply(state => patchOutings(state, { trip: null }));
  }

  function open(place: TripId): Stay {
    const site = new Site(world, street, place, light);
    const host = new Host(world, site);
    station.stairs(host);
    return { site, host, going: furnish(host), friend: world.state.life.outings.trip?.friend ?? null };
  }

  function leave(): void {
    if (!stay) return;
    stay.going.destroy?.();
    stay.host.destroy();
    stay.site.destroy();
    stay = null;
    look?.end();
    look = null;
  }

  function mark(): void {
    const next = errand(world.state);
    world.track('letter', next && { title: 'The letter from 1991', detail: next.text, icon: 'postcard', target: GATE_MARK, order: 12 });
  }

  /** Post and prints arrive overnight. */
  function morning(): void {
    world.apply((state) => {
      const { state: settled, earned } = settlePrints(deliverPost(state));
      if (earned) world.toast('Your prints have sold', { icon: 'snapshot', tone: 'gold', text: `${rupees(earned)} from Kavya’s table` });
      return settled;
    });
  }

  function watchTheClock(before: SimState): void {
    const left = untilLast(world.state.minuteOfDay);
    const was = untilLast(before.minuteOfDay) ?? Infinity;
    if (left !== null && WARNINGS.some(at => was > at && left <= at)) world.toast(`Last train in ${left} minutes`, { icon: 'snooze', text: 'The stairs are at the left end.' });
    if (before.minuteOfDay < LAST_TRAIN && world.state.minuteOfDay >= LAST_TRAIN) world.toast('That was the last train', { icon: 'clear-night', tone: 'bad', text: 'It sounded very comfortable.' });
  }

  return {
    create: () => {
      street = new Street(world);
      station = new Station(world, place => { look = new FirstLook(world, place); });
      camera = new Camera(world, () => stay?.site.view.farLeft ?? null);
      shelf = new Shelf(world);
      mark();
    },
    update: (dt) => {
      if (stay) street.look();
      settle();
      stay?.site.update(dt);
      stay?.host.update(dt);
      stay?.going.update?.();
      if (look && !look.update(dt)) look = null;
      camera.update(dt);
      if (known === world.state.life.outings) return;
      known = world.state.life.outings;
      mark();
      shelf.refresh();
    },
    time: (before) => {
      if (before.day !== world.state.day) {
        morning();
        mark();
      }
      if (stay) watchTheClock(before);
    },
    light: (day) => {
      light = day;
      stay?.site.view.light(day);
    },
    command: (action, arg) => {
      if (action === 'trips:camera') camera.raise();
      else if (action === 'trips:hang' && arg) world.apply(state => hang(state, arg));
      else return station.command(action, arg);
      return true;
    },
    destroy: () => {
      camera.destroy();
      leave();
    },
  };
}
