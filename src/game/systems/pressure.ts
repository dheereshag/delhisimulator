import { claims, clamp, counter, describe, missCall, missedFrom, pressing, pressureOf, refresh, ring, ringing, settleClaim, TIME, trouble } from '../life/pressure.ts';
import { tierIn } from '../life/respect.ts';
import { stageAt } from '../places.ts';
import { advanceMinutes } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { Hands } from './gali/hands.ts';
import { Boot } from './missions/boot.ts';
import { declare, othersBusy } from './missions/busy.ts';
import { NewsBoy } from './missions/news.ts';
import { Perks } from './missions/perks.ts';
import { Follower, Waiters } from './missions/pursuit.ts';
import { Reckoning } from './missions/reckoning.ts';
import type { System, World } from './world.ts';

const LINE = 'pressure';

/** Everybody who would like a word with him, and what the city says about it. */
export function createPressure(world: World): System {
  let hands: Hands;
  let boot: Boot;
  let waiters: Waiters;
  let follower: Follower;
  let reckoning: Reckoning;
  let news: NewsBoy;
  let perks: Perks;
  let shown: unknown;
  let clock = '';

  const undisturbed = (): boolean => !othersBusy(world, 'pressure') && !reckoning.here;

  /** Nobody is stranded: the boot only goes on where he could walk to the counter. */
  const standing = (): boolean => !world.state.riding && !stageAt(world.scooter.x, world.scooter.y);

  /** Nothing at all while the file is empty. */
  function report(): void {
    const { state } = world;
    const [first] = pressing(state);
    const count = trouble(state);
    if (!count || reckoning.here) return world.track(LINE, null);
    const [known] = tierIn(state, 'lane') >= 2 ? waiters.places : [];
    world.track(LINE, {
      title: count === 1 ? 'Somebody has a question' : `${count} slips in your file`, icon: `slip-${count}`, tone: count > 2 ? 'bad' : 'info', order: count > 2 ? 4 : 15,
      detail: known ? `${known.claim.who} is waiting here, the lane says` : describe(first), target: known?.at, standing: !known,
    });
  }

  /** A new matter is told once. After that Calls counts how often they have rung. */
  function buzz(): void {
    const { state } = world;
    const caller = world.free ? ringing(state) : null;
    // This evening they have all come in person.
    if (!caller || othersBusy(world, 'pressure') || reckoning.here || reckoning.due()) return;
    const { id, who, about } = caller;
    const first = !missedFrom(state, id);
    world.apply(now => missCall(now, id));
    if (!first) return;
    world.audio.cue('phone', { volume: 0.06 });
    world.toast(`${who} would like a word`, { text: `About ${about}. It is in Calls, in your file.`, icon: `slip-${trouble(state)}` });
  }

  /** Over the telephone, from the Calls app. */
  function telephone(id: string, act: (state: SimState) => SimState): void {
    const claim = claims(world.state).find(one => one.id === id);
    if (!claim) return;
    // At once: behind the open phone the street stands still, and nothing fades.
    world.apply(state => act(advanceMinutes(state, TIME.call)));
    world.toast(claim.who, { text: claim.sum !== null && !claims(world.state).some(one => one.id === id) ? '“Received. Thank you. It is so quiet when somebody pays.”' : '“Tomorrow, then. I will write it down, in ink.”', icon: 'calls' });
  }

  const COMMANDS: Record<string, (id: string) => void> = {
    'pressure:ring': id => telephone(id, state => ring(state, id)),
    // Where money is not the point he has to go himself.
    'pressure:pay': id => { if (claims(world.state).some(one => one.id === id && one.sum !== null)) telephone(id, state => settleClaim(state, id)); },
  };

  return {
    create() {
      hands = new Hands(world);
      reckoning = new Reckoning(world, hands, () => !othersBusy(world, 'pressure'));
      boot = new Boot(world);
      follower = new Follower(world, undisturbed);
      waiters = new Waiters(world, () => undisturbed() && !follower.matter, () => follower.matter);
      news = new NewsBoy(world);
      perks = new Perks(world);
      declare(world, 'pressure', () => !!follower.matter || reckoning.busy);
      shown = null;
      world.apply(refresh);
    },
    update(dt) {
      hands.update(dt);
      boot.update();
      reckoning.update(dt);
      waiters.update(dt);
      follower.update(dt);
      news.update(dt);
      const { life: { pressure }, minuteOfDay } = world.state;
      const now = `${Math.floor(minuteOfDay)}${reckoning.here}`;
      if (shown === pressure && now === clock) return;
      [shown, clock] = [pressure, now];
      report();
      perks.show();
    },
    time(before) {
      const fresh = refresh(world.state);
      const next = settled(standing() ? clamp(fresh) : fresh, before);
      if (next !== world.state) world.apply(() => next);
      buzz();
      news.time();
      perks.morning();
    },
    command(action, arg = '') {
      if (!Object.hasOwn(COMMANDS, action)) return false;
      COMMANDS[action](arg);
      return true;
    },
    destroy() {
      follower.clear();
      waiters.destroy();
      reckoning.clear();
      boot.destroy();
      news.destroy();
      perks.destroy();
    },
  };
}

/** Whoever has put things in order overnight finds his wheel free in the morning. */
const settled = (state: SimState, before: SimState): SimState => pressureOf(state).clamped && trouble(state) < 2 && state.day !== before.day ? counter(state) : state;
