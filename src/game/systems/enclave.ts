import { within } from '../art/enclave/plan.ts';
import { did, enclaveOf, everDid, type Enclave } from '../life/enclave.ts';
import { finished } from '../life/enclave/stories.ts';
import { unlocked } from '../life/quests/arrivals.ts';
import { message } from '../life/social.ts';
import { raining } from '../weather.ts';
import { stageAt } from '../places.ts';
import { Cars } from './enclave/cars.ts';
import { CAST } from './enclave/cast.ts';
import { Crossings } from './enclave/crossings.ts';
import { Doors } from './enclave/doors.ts';
import { Games } from './enclave/games.ts';
import { Gate } from './enclave/gate.ts';
import { Jobs } from './enclave/jobs.ts';
import { Leisure } from './enclave/leisure.ts';
import { Residents } from './enclave/residents.ts';
import { Rooms } from './enclave/rooms.ts';
import { Shopping } from './enclave/shopping.ts';
import { Society } from './enclave/society.ts';
import { Stage } from './enclave/stage.ts';
import { openLeads } from './enclave/stories/index.ts';
import { Spin } from './enclave/spin.ts';
import { Strollers } from './enclave/strollers.ts';
import { Talk } from './enclave/talk.ts';
import { Hands } from './gali/hands.ts';
import type { System, World } from './world.ts';

const LEAD = 'enclave-lead';
/** Whoever stands about is moved along this often, in game minutes. */
const SETTLE = 5;
const HEARD_FROM = 3;

/** Orchid Enclave: one gate, one avenue, eight interiors, and everybody who works there or lives there. */
export function createEnclave(world: World): System {
  // Other systems may pass time or turn the lights down before this one has been built.
  let stage: Stage | undefined;
  let daylight = 1;
  let doors: Doors;
  let gate: Gate;
  let rooms: Rooms;
  let residents: Residents;
  let strollers: Strollers;
  let cars: Cars;
  let jobs: Jobs;
  let shopping: Shopping;
  let leisure: Leisure;
  let crossings: Crossings;
  let spin: Spin;
  let hands: Hands;
  let settled = -SETTLE;
  let resumed = false;
  /** What the leads and the marks over people's heads were last based on. */
  let known: { life: Enclave; around: boolean } | null = null;

  const here = (): boolean => within(world.player);
  const around = (): boolean => here() || rooms.room !== null;

  function build(): void {
    const ground = new Stage(world);
    hands = new Hands(world);
    const talk: Talk = new Talk(world, hands, who => rooms.find(who) ?? residents.find(who));
    rooms = new Rooms(world, talk);
    residents = new Residents(world, talk);
    strollers = new Strollers(world);
    cars = new Cars(world);
    gate = new Gate(world, ground.poles, talk, { name: CAST.mahipal.name, at: residents.find('mahipal')! }, () => cars.at);
    gate.offers();
    jobs = new Jobs(world, talk);
    shopping = new Shopping(world, talk, rooms);
    leisure = new Leisure(world, talk, rooms);
    crossings = new Crossings(world, talk, shopping);
    new Society(world, talk, rooms);
    new Games(world, talk);
    spin = new Spin(world, talk, residents);
    doors = new Doors(world, () => ground.finish());
    ground.light(daylight);
    stage = ground;
  }

  /** What he could follow up here, only while he is here to do it. */
  function lead(): void {
    const [next] = around() ? openLeads(world.state) : [];
    world.track(LEAD, next ? { title: 'Orchid Enclave', detail: next.next, icon: 'orchid', tone: 'info', order: 6, offer: true } : null);
  }

  /** A story has moved on, or he has: no need to wait for the next round of settling. */
  function follow(): void {
    const now = { life: enclaveOf(world.state), around: around() };
    if (known?.life === now.life && known.around === now.around) return;
    known = now;
    residents.mark();
    lead();
  }

  /** The first sight of a road with swept leaves. */
  function discover(): void {
    if (!doors.near || everDid(world.state, 'seen')) return;
    world.apply(state => did(state, 'seen'));
    world.toast('Orchid Enclave', { text: 'Thirty houses, two gates and one opinion. The road is swept as far as the ring, and not a hand further.', icon: 'orchid', tone: 'gold' });
  }

  /** Somebody from the lane has been going there for years, and nobody has ever asked him about it. */
  function hear(): void {
    if (world.state.day < HEARD_FROM || !unlocked(world.state, 'enclave') || everDid(world.state, 'heard') || everDid(world.state, 'seen')) return;
    world.apply(state => message(did(state, 'heard'), 'Qadir', 'This is Qadir, who sews in your lane. If you have a free hour on a Tuesday or a Friday, after lunch: I carry jackets to Orchid Enclave. South-east corner of the ring, where the road becomes clean. I go in at the side, and so do parcels.'));
    world.audio.cue('message');
  }

  function settle(jumped: boolean): void {
    const { day, minuteOfDay } = world.state;
    settled = day * 1440 + minuteOfDay;
    stage!.settle(minuteOfDay, raining(day, minuteOfDay), finished(world.state, 'union'));
    residents.settle(jumped);
    rooms.settle();
    strollers.settle();
    crossings.settle();
    jobs.settle();
    lead();
    hear();
  }

  /** Where he was when the game was saved is only known once everything has been built. */
  function resume(): void {
    resumed = true;
    if (here()) stage!.finish();
    rooms.resume(stageAt(world.player.x, world.player.y) === 'hall');
    settle(true);
  }

  return {
    create() {
      build();
      resumed = false;
      known = null;
    },
    update(dt) {
      if (!resumed) resume();
      hands.update(dt);
      doors.update();
      stage!.update(dt, doors.near, here());
      rooms.update(dt);
      crossings.update();
      jobs.update();
      if (enclaveOf(world.state).room !== 'valerian') shopping.undress();
      discover();
      follow();
      if (!here() || finished(world.state, 'driver')) spin.leave();
      if (!here()) return;
      gate.update(dt);
      residents.update(dt);
      strollers.update(dt);
      cars.update(dt);
      spin.update(dt);
      leisure.update(dt);
    },
    time({ day, minuteOfDay }) {
      if (!stage) return;
      const now = world.state.day * 1440 + world.state.minuteOfDay;
      if (now - settled >= SETTLE || world.state.day !== day) settle(now - day * 1440 - minuteOfDay > SETTLE);
    },
    light(day) {
      daylight = day;
      stage?.light(day);
    },
    destroy() {
      hands.drop();
      world.track(LEAD, null);
      for (const part of [stage, doors, gate, cars, jobs, crossings, spin]) part?.destroy();
    },
  };
}
