import { PITCHES, UPGRADES, type HelperId, type SpotId, type SupplyId, type UpgradeId } from '../life/stall/gear.ts';
import { stirUp } from '../life/stall/events.ts';
import { dismiss, giveRest, hire, move, practised, rename, setOrder, setPrice, treat, upgrade, walkOut } from '../life/stall/owner.ts';
import { catchUp, fetch, stallOf } from '../life/stall/trade.ts';
import type { SimState } from '../types.ts';
import { Apron } from './stall/apron.ts';
import { Caller } from './stall/caller.ts';
import { Cart, registerStallThings } from './stall/cart.ts';
import { Counter, whyClosed } from './stall/counter.ts';
import { Evening } from './stall/evening.ts';
import { Guests, registerGuestWords } from './stall/guests.ts';
import { APRON as RAGHU, Raghu } from './stall/raghu.ts';
import { siteOf } from './stall/sites.ts';
import type { Point, System, World } from './world.ts';

interface Parts { cart: Cart; apron: Apron; counter: Counter; guests: Guests; caller: Caller; evening: Evening; raghu: Raghu }
/** Near enough to take the marker away. */
const THERE = 60;

type Change = (state: SimState, arg: string) => SimState;

const packs = (state: SimState, arg: string): SimState => {
  const [id, count] = arg.split(':');
  return setOrder(state, id as SupplyId, Number(count));
};

/** What the phone may ask for, as `stall:<name>`. */
const ORDERS: Record<string, Change> = {
  price: (state, arg) => setPrice(state, Number(arg)),
  order: packs,
  fetch: (state, arg) => fetch(state, arg as SupplyId),
  hire: (state, arg) => hire(state, arg as HelperId),
  dismiss, treat, rest: giveRest,
  name: rename,
};

/** Helping Raghu, and then a stall of his own that sells, grows and gets visitors. */
export function createStall(world: World): System {
  let parts: Parts | null = null;
  let seen: unknown = null;
  let goal: Point | null = null;

  function create(): void {
    registerStallThings(world.scene);
    registerGuestWords(world.scene);
    const cart = new Cart(world);
    const apron = new Apron(world, () => whyClosed(world.state, cart.open));
    parts = { cart, apron, counter: new Counter(world, cart, apron), guests: new Guests(world), caller: new Caller(world), evening: new Evening(world), raghu: new Raghu(world) };
    refresh();
  }

  function refresh(): void {
    if (!parts) return;
    seen = world.state.life.stall;
    parts.cart.sync();
    parts.counter.sync();
    parts.caller.sync(parts.cart.open);
    parts.cart.stepOut(parts.caller.isHelper);
    parts.raghu.point();
  }

  function settle(): void {
    if (!parts || !stallOf(world.state).owned) return;
    const { event, till } = stallOf(world.state);
    const { state, lapsed } = stirUp(catchUp(world.state, parts.apron.worn));
    const gone = walkOut(state);
    const next = gone?.state ?? state;
    if (next !== world.state) world.apply(() => next);
    parts.evening.report({ lapsed, quit: gone?.name ?? null });
    parts.cart.sold(Math.round(stallOf(world.state).till.takings - till.takings));
    announce(event);
  }

  function announce(before: SimState['life']['stall']['event']): void {
    const { event } = stallOf(world.state);
    if (!event || event.day === before?.day || !parts) return;
    world.audio.cue('message', { volume: 0.1 });
  }

  function buy(id: string): void {
    const before = world.state;
    if (Object.hasOwn(UPGRADES, id)) world.apply(state => upgrade(state, id as UpgradeId));
    if (world.state === before) return;
    world.audio.play('cash');
    world.audio.cue('level-up', { volume: 0.1 });
  }

  function relocate(id: string): void {
    parts?.apron.takeOff('I put the cups in the box. The rest is tied down.');
    const before = world.state;
    world.apply(state => move(state, id as SpotId));
    if (world.state === before) return;
    world.audio.play('cash');
    world.toast(`The stall is now at ${PITCHES[id as SpotId].name.toLowerCase()}`, { text: 'Two men and a rope moved it. Nothing fell off that was still needed.', icon: 'stall-move' });
    show();
  }

  /** Puts the stall on the map until he gets there, or whoever can bring him closer to having one. */
  function show(): void {
    const stall = stallOf(world.state);
    goal = stall.owned || practised(world.state) ? siteOf(stall).at : RAGHU;
    const title = stall.owned ? stall.name : goal === RAGHU ? 'Raghu’s tea stall' : 'The empty pitch';
    world.track('stall:way', { title, detail: goal === RAGHU ? 'In the market, 8 AM to 9 PM' : PITCHES[stall.spot as SpotId]?.name, icon: 'stall-cart', target: goal, order: 27 });
  }

  function arrive(): void {
    if (!goal || Math.hypot(world.player.x - goal.x, world.player.y - goal.y) > THERE) return;
    goal = null;
    world.track('stall:way', null);
  }

  return {
    create,
    update(dt) {
      if (!parts || world.state.zone !== 'street' && !parts.guests.count) return;
      if (seen !== world.state.life.stall) refresh();
      parts.apron.update(dt);
      parts.cart.update(dt, parts.guests.count > 0);
      parts.guests.update(dt, parts.cart.tended || parts.apron.worn);
      parts.caller.update(dt);
      parts.raghu.update();
      arrive();
    },
    time() {
      settle();
      refresh();
    },
    light: day => parts?.cart.light(day),
    command(action, arg = '') {
      const [area, name] = action.split(':');
      if (area !== 'stall') return false;
      if (name === 'help') return parts?.raghu.ask(), true;
      if (name === 'upgrade') buy(arg);
      else if (name === 'move') relocate(arg);
      else if (name === 'find') show();
      else if (ORDERS[name]) world.apply(state => ORDERS[name](state, arg));
      else return false;
      refresh();
      return true;
    },
    destroy() {
      parts?.apron.destroy();
      parts = null;
    },
  };
}
