import { rupees } from '../format.ts';
import { certify, currentOwned, dealerOffer, fallBack, inCar, insure, lend, ownedBy, patchOwned, repair, repairBill, sell, service, serviceBill, stash } from '../life/garage.ts';
import { deferInstalment, handOver } from '../life/loans.ts';
import { KERBSIDE } from '../life/garage/rooms.ts';
import { PLACES, stageAt } from '../places.ts';
import type { SimState } from '../types.ts';
import { Cabin } from './garage/cabin.ts';
import { Desk } from './garage/desk.ts';
import { Friends } from './garage/friends.ts';
import { Glass } from './garage/glass.ts';
import { Lot } from './garage/lot.ts';
import { Parked } from './garage/parked.ts';
import { Roadside } from './garage/roadside.ts';
import { Shops, type Way } from './garage/shops.ts';
import { Watch } from './garage/watch.ts';
import { Yard } from './garage/yard.ts';
import type { System, World } from './world.ts';

const OPEN_MARBLE = 'garage:marble';
/** Days a scooter spends with Rohit, whatever he says. */
const LENT_DAYS = 3;
/** Behind the yard’s fence there is nothing to see until the yard shows it. */
const NOWHERE = { x: 0, y: 0 } as const;

interface Part { update?(dt: number): void; time?(before: SimState): void; destroy?(): void }

/** Everything on wheels that can be his: buying it, driving it, looking after it, and losing it. */
export function createGarage(world: World): System {
  let parts: Part[] = [];
  let desk: Desk;
  let shops: Shops;
  const enterMarble = (way: Way): void => shops.enter('marble', way);

  const say = (words: string): void => world.toast(words, { icon: 'spanner', tone: 'good' });

  /** What the phone can do, with the key of a vehicle or the number of a loan. */
  const orders: Record<string, (key: string) => void> = {
    service: key => pay(state => service(state, key), `Serviced for ${rupees(serviceBill(ownedBy(world.state, key)!).cost)}. A man came, sat down next to it, and listened.`),
    repair: key => pay(state => repair(state, key), `Put right for ${rupees(repairBill(world.state, ownedBy(world.state, key)!))}`),
    insure: key => pay(state => insure(state, key), 'Insured for a year. Read page nine. Nobody reads page nine.'),
    certify: key => pay(state => certify(state, key), 'Certificate renewed. The machine said pass.'),
    sell: key => letGo(key, state => sell(state, key), `Sold for ${rupees(dealerOffer(world.state, ownedBy(world.state, key)!))}. He counted it twice, and drove off without looking back.`),
    lend: key => letGo(key, state => lend(state, key, 'Rohit', LENT_DAYS), 'Rohit has the key. He says two days. He means three.'),
    defer: id => pay(state => deferInstalment(state, Number(id)), 'The bank moves this instalment to the end. Once.'),
    hand: handItOver,
  };

  function pay(change: (state: SimState) => SimState, words: string): void {
    const before = world.state;
    world.apply(change);
    if (world.state === before) return world.audio.cue('error');
    world.audio.play('cash');
    say(words);
  }

  let riding = false;
  /** Where he got off, and which way it points, go into its papers. */
  function rememberPlace(): void {
    const { state, scooter: { x, y }, motion } = world;
    if (riding && !state.riding && !state.life.garage.trial) world.apply(next => stash(next, { x, y, heading: motion.heading }));
    riding = state.riding;
  }

  /** If it was the one he uses, he now uses another. */
  function letGo(key: string, change: (state: SimState) => SimState, words: string): void {
    const { x, y } = world.scooter;
    const using = currentOwned(world.state).key;
    if (key === using) world.dismount();
    pay(state => {
      const parked = stash(state, { x, y, heading: world.motion.heading });
      const next = change(parked);
      return next === parked ? state : next;
    }, words);
    const { key: now, at, heading } = currentOwned(world.state);
    if (now !== using) world.park(at.x, at.y, heading);
  }

  /** Nobody sells, lends or hands over anything while he sits in somebody else’s. */
  const outOnTrial = (order: string): boolean => !!world.state.life.garage.trial && ['sell', 'lend', 'hand'].includes(order);

  function handItOver(id: string): void {
    const loan = world.state.life.loans.active.find(one => one.id === Number(id));
    const { asset } = loan ?? {};
    if (asset) letGo(asset, state => fallBack(patchOwned(handOver(state, Number(id)), asset, { at: NOWHERE })), 'You drove it to the yard yourself. No truck, and half of the shame.');
  }

  return {
    create() {
      desk = new Desk(world);
      shops = new Shops(world, desk);
      const take = (place: 'used' | 'yard') => (key: string): void => shops.collect(key, PLACES[place]);
      parts = [desk, shops, new Parked(world), new Roadside(world), new Lot(world, desk, take('used')), new Yard(world, take('yard')), new Watch(world), new Friends(world), new Cabin(world), new Glass(world)];
      const { life: { garage } } = world.state;
      const { x, y } = inCar(world.state) && stageAt(world.scooter.x, world.scooter.y) === 'gali' ? KERBSIDE : world.scooter;
      if (!garage.trial) world.park(x, y, currentOwned(world.state).heading);
      world.scene.events.on(OPEN_MARBLE, enterMarble);
    },
    update(dt) {
      rememberPlace();
      parts.forEach(part => part.update?.(dt));
    },
    time: before => parts.forEach(part => part.time?.(before)),
    command(action, arg = '') {
      if (desk.command(action, arg)) return true;
      const order = action.startsWith('garage:') && orders[action.slice(7)];
      if (!order) return false;
      if (outOnTrial(action.slice(7))) world.toast('Give this one back first', { text: 'The one you are driving belongs to somebody, and somebody is counting.', icon: 'key', tone: 'bad' });
      else order(arg);
      return true;
    },
    destroy() {
      desk.drop();
      parts.forEach(part => part.destroy?.());
      world.scene.events.off(OPEN_MARBLE, enterMarble);
    },
  };
}

/** The marble showroom, for whoever hangs its door: `door` is where he comes out again, `curb` where cars wait for him. */
export function openMarbleShowroom(world: World, way: Way): void {
  world.scene.events.emit(OPEN_MARBLE, way);
}
