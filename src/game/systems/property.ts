import { rupees } from '../format.ts';
import {
  askWitness, callOff, closed, dealIs, FAULTS, giveNotice, HOMES, isForSale, letTo, listingOf, LODGERS, meet, meetingAt, payHere, payHome, payRental, payToken, propertyOf, readAgreement, repay, sellHome, SHARE, SHOWS, station, takeHalf, takeHelp, toOffice, TRIES, trouble, type Deal, type FaultId, type Station,
} from '../life/property.ts';
import { prepay } from '../life/loans.ts';
import { tenancy } from '../life/property/tenancy.ts';
import { PLACES, stageAt } from '../places.ts';
import { formatClock } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { doorOf } from '../art/homes/plan.ts';
import { Hands } from './gali/hands.ts';
import { Arrival } from './property/arrival.ts';
import { FrontDoors } from './property/doors.ts';
import { Interiors } from './property/interiors.ts';
import { Leftover } from './property/leftover.ts';
import { Living } from './property/living.ts';
import { Moving } from './property/moving.ts';
import { Registry, Site } from './property/registry.ts';
import { Viewing } from './property/viewing.ts';
import type { Point, System, World } from './world.ts';

/** What he has to do next about the home he is getting. */
const NEXT: Record<Deal['step'], string> = {
  token: 'Pay the holding deposit, in the Homes app', money: 'Arrange the money in the Homes app', papers: 'Agreement and two witnesses, in the Homes app', registry: 'The Permit House, 10 to 5', wait: 'Ask at the site office of Sky 2', keys: 'Bittu is at the door with the keys',
};
/** What the next queue at the registry is for. */
const QUEUES: Record<Station, string> = { stamp: 'stamp paper, at Always Right', photo: 'four photographs, at Always Right', thumb: 'both thumbs, at Records', sign: 'hand in the deed, at Records' };
function nextStep(state: SimState, { step }: Deal): string {
  if (dealIs(state, 'seized')) return 'Pay what is overdue, in the Bank app';
  const queue = station(state);
  return queue ? `${NEXT[step]}: ${QUEUES[queue]}` : NEXT[step];
}

function targetOf({ step, home, listing }: Deal): Point | undefined {
  if (step === 'registry') return PLACES.permit.door;
  if (step === 'wait') return PLACES.colony.curb;
  if (step !== 'keys') return undefined;
  return home === 'villa' ? PLACES.enclave.curb : doorOf(home, listing).door;
}

/** Bittu’s hours, told apart: the day, and whether he is not there yet, there, or gone home. */
const showing = ({ day, minuteOfDay }: SimState): string => `${day} ${minuteOfDay < SHOWS.from} ${minuteOfDay < SHOWS.to}`;

type Change = (state: SimState, arg: string) => SimState;

/** What the Homes app may do by itself. Everything else has to be walked to. */
const DESK: Record<string, Change> = {
  see: (state, id) => { const listing = listingOf(id); return listing ? meet(state, listing) : state; },
  token: (state, how) => payToken(state, how === 'receipt'),
  loan: (state, arg) => { const [weeks, more] = arg.split(':'); return payHome(state, Number(weeks), more ? SHARE.more : SHARE.own); },
  rental: payRental, off: callOff, help: takeHelp, repay,
  agreement: (state, clause) => toOffice(readAgreement(state, clause)),
  witness: (state, who) => toOffice(askWitness(state, who)),
  pay: payHere,
  prepay: (state, arg) => { const [id, amount] = arg.split(':').map(Number); return prepay(state, id, amount); },
  let: (state, arg) => { const [home, who] = arg.split(':'); return isForSale(home) ? letTo(state, home, who) : state; },
  half: (state, home) => isForSale(home) ? takeHalf(state, home) : state,
  notice: (state, home) => isForSale(home) ? giveNotice(state, home) : state,
  sell: (state, home) => isForSale(home) ? sellHome(state, home) : state,
};
const PAYS = new Set(['token', 'loan', 'prepay', 'rental', 'pay', 'repay', 'sell', 'half']);

/** A home of his own, from the first advertisement to the last box and everything that leaks after it. The rules are in life/property.ts. */
export function createProperty(world: World): System {
  const { home } = world.state.life.property;
  let interiors: Interiors;
  let doors: FrontDoors;
  let viewing: Viewing;
  let registry: Registry;
  let site: Site;
  let arrival: Arrival;
  let moving: Moving;
  let living: Living;
  let leftover: Leftover;
  let hands: Hands;
  let leaving = false;
  /** What the objective was last written from. Much happens here without a minute going by. */
  let followed: ReturnType<typeof propertyOf> | null = null;
  let followedOn = '';
  let stopped = false;

  const toast = (title: string, text: string, tone: 'good' | 'bad' | 'gold' | 'info' = 'info'): void => {
    world.toast(title, { text, tone, icon: 'homes' });
    world.audio.cue('message');
  };

  /** What the phone has to say about any of it in the morning. */
  function news(before: SimState): void {
    const [was, now] = [propertyOf(before), propertyOf(world.state)];
    if (was === now) return;
    const known = trouble(before);
    for (const fault of trouble(world.state) as FaultId[]) if (!known.includes(fault)) toast(FAULTS[fault].name, FAULTS[fault].trouble, 'bad');
    for (const id of Object.keys(now.gone)) if (!(id in was.gone) && was.visit !== id) toast('Bittu', `${listingOf(id)?.address}: gone. A couple with a tape measure. I warned you about couples.`);
    if (now.did.remembered !== was.did.remembered) toast('Bittu', `Small thing. The seller has remembered another buyer, from Canada. The price is ${rupees(now.deal?.price ?? 0)} now. You did not ask for a receipt, no?`, 'bad');
    if (was.deal?.step === 'wait' && now.deal?.step === 'keys') toast('Sky 2 is ready', 'I am also surprised. Bittu is at the front door with your keys.', 'gold');
    for (const { home: id, how, deposit } of was.held) if (how === 'rent' && was.home !== id && now.home === was.home && !now.held.some(one => one.home === id)) toast(HOMES[id].name, `A month of keys and no slippers. The landlord has let it to somebody who sleeps there, and sent the ${rupees(deposit)} back.`);
    for (const { home: id, lodger } of now.held) if (lodger?.behind && lodger.behind > (was.held.find(one => one.home === id)?.lodger?.behind ?? 0)) toast(LODGERS[lodger.who].name, 'About this week’s rent. I would like to talk about the weather first.');
  }

  function desk(action: string, arg = ''): boolean {
    const before = world.state;
    world.apply(state => DESK[action](state, arg));
    if (world.state === before) return true;
    world.audio.play(PAYS.has(action) ? 'cash' : 'switch');
    if (action === 'pay') toast(`Paid until day ${world.state.rentDueDay}`, `${rupees(before.balanceInr - world.state.balanceInr)} to ${tenancy(before).payTo}.`, 'good');
    if (action === 'see') toast('Bittu', `${world.state.minuteOfDay < SHOWS.from ? 'From nine.' : 'I am already there.'} ${listingOf(arg)?.address}, until eight. Bring nothing. Bring money.`, 'gold');
    if (action === 'loan') toast('Yamuna Bank and you', 'It is agreed. Next: read the agreement and find two witnesses, in the Homes app.', 'gold');
    if (action === 'rental') toast('Bittu', 'I am at the front door, with the keys and a small speech.', 'gold');
    if (propertyOf(world.state).deal?.step === 'registry' && propertyOf(before).deal?.step !== 'registry') toast('Registry day', 'The Permit House, 10 to 5, not on Sundays, and not at lunch. Your witnesses will meet you there.', 'gold');
    return true;
  }

  /** The bank or the landlord has changed the lock while he was somewhere, probably in bed. */
  function turnedOut(): void {
    // Every other move is made by hand, and brings its own place to stand.
    if (leaving || !world.free || home === 'room' || propertyOf(world.state).home !== 'room') return;
    const { player: { x, y }, state } = world;
    const stage = stageAt(x, y);
    // Abroad, on a trip or in traffic he hears of it later. On the street he only finds that his key does nothing.
    if (state.riding || state.pushing || (stage !== null && stage !== home)) return;
    leaving = true;
    world.settle(now => now, stage === home ? { x: 112, y: 134 } : { x, y });
  }

  function follow(): void {
    const now = propertyOf(world.state);
    const hour = showing(world.state);
    const held = dealIs(world.state, 'seized');
    if (now === followed && hour === followedOn && held === stopped) return;
    [followed, followedOn, stopped] = [now, hour, held];
    const { deal, visit, viewed } = now;
    if (visit) return look(viewed[visit]?.tries ?? 0);
    if (!deal) return appointment();
    world.track('homes', { title: HOMES[deal.home].name, detail: nextStep(world.state, deal), target: targetOf(deal), icon: 'homes', order: 4 });
  }

  /** Bittu is standing in front of a door that is on no map. */
  function appointment(): void {
    const listing = meetingAt(world.state);
    const waits = listing && !closed(world.state, listing) && world.state.minuteOfDay < SHOWS.to;
    world.track('homes', waits ? { title: 'Look at a home with Bittu', detail: `${listing.address}, ${world.state.minuteOfDay < SHOWS.from ? `from ${formatClock(SHOWS.from)}` : `until ${formatClock(SHOWS.to)}`}`, target: doorOf(listing.home, listing.id).door, icon: 'homes', order: 4 } : null);
  }

  function look(tries: number): void {
    world.track('homes', { title: 'Look before you like it', detail: tries < TRIES ? `${tries} of ${TRIES} things tried. Wall, tap, window, floor, switches, ceiling` : 'Talk to Bittu, or think about it outside', progress: tries / TRIES, icon: 'homes', order: 1, alone: true });
  }

  return {
    create() {
      leaving = false;
      followed = null;
      hands = new Hands(world);
      interiors = new Interiors(world);
      arrival = new Arrival(world, hands, interiors);
      doors = new FrontDoors(world, id => arrival.enter(id));
      viewing = new Viewing(world, hands, interiors);
      registry = new Registry(world, hands);
      site = new Site(world);
      moving = new Moving(world);
      living = new Living(world, hands);
      leftover = new Leftover(world, hands);
    },
    update(dt) {
      hands.update(dt);
      for (const each of [arrival, viewing, registry, site, living, leftover]) each.update(dt);
      moving.update(dt);
      doors.update();
      turnedOut();
      follow();
    },
    time(before) {
      news(before);
    },
    light(day) {
      interiors?.light(day);
      doors?.light(day);
    },
    command(action, arg) {
      if (!action.startsWith('homes:')) return false;
      const name = action.slice(6);
      if (name === 'move') viewing.move(arg ?? '');
      else if (name === 'party') living.party();
      else if (name === 'back') moving.back();
      else return Object.hasOwn(DESK, name) && desk(name, arg);
      return true;
    },
    destroy() {
      viewing?.destroy();
      moving?.destroy();
      hands?.drop();
    },
  };
}
