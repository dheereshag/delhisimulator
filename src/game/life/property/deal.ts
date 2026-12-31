import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { applyEffects, money } from '../effects.ts';
import { buyOnLoan, closeLoan, holding, owedOn, quotes, type Quote } from '../loans.ts';
import { askingPrice, payRate, refuseRate } from '../rate.ts';
import { befriend, FRIENDS, hearts, type FriendId } from '../social.ts';
import { patchLife } from '../index.ts';
import { forget, heldOf, note, patchDeal, patchHeld, patchProperty, propertyOf } from './base.ts';
import { deedOf, type MarketId } from './homes.ts';
import { asking, listingOf, LISTINGS, rentOf, type Listing } from './listings.ts';
import type { Deal, Held } from './slice.ts';

/** What a buyer puts on the table on the first day, and off again if he forgets to ask for paper. */
export const TOKEN = 5000;
const RECEIPT_MINUTES = 25;
/** What a price that came down does for his charm, once it is worth money. */
const HAGGLED = 15;
/** Without a receipt, how often the seller remembers another buyer, and what that costs. */
const FORGETS = 0.5;
const REMEMBERED = 0.03;
/** Shares of the price: his own money, the government, and Bittu. */
export const SHARE = { own: 0.25, more: 0.5, duty: 0.07, joint: 0.06, agent: 0.03 } as const;

const round = (amount: number): number => Math.round(amount / 100) * 100;

/** Days until whoever was quicker has thought better of it. */
const AGAIN = 21;
/** Why nobody can sell or let him this one now, or null. */
export function closed(state: SimState, { id, home }: Listing): string | null {
  const { deal, gone } = propertyOf(state);
  if (deal && deal.listing !== id) return 'One home at a time';
  if (heldOf(state, home)) return 'You have one like this already';
  if (gone[id] !== undefined && state.day - gone[id] < AGAIN) return 'Somebody was quicker';
  return null;
}

/** Bittu has one scooter, so there is one visit at a time, and nobody gets the same speech twice in a day. */
export const SHOWS = { from: 540, to: 1200 } as const;
export const shownToday = (state: SimState, { id }: Listing): boolean => propertyOf(state).viewed[id]?.on === state.day;
export function meet(state: SimState, listing: Listing): SimState {
  if (closed(state, listing) || propertyOf(state).deal || state.minuteOfDay >= SHOWS.to || shownToday(state, listing)) return state;
  const did = Object.fromEntries(Object.entries(propertyOf(state).did).filter(([id]) => !id.startsWith('meet:')));
  return note(patchProperty(state, { did }), 'meet:' + listing.id);
}

const LOOKERS = 0.12;
/** Somebody else liked it as well. It starts two days after he has seen it, and a handshake ends it for good. */
export function rivals(state: SimState): SimState {
  const { viewed, deal, gone, held } = propertyOf(state);
  const his = [deal?.listing, ...held.map(({ listing }) => listing)];
  const lost = Object.entries(viewed).filter(([id, { on }], i) => !his.includes(id) && state.day - on >= 2 && !(id in gone) && dayRoll(state.day, 90 + i) < LOOKERS);
  return lost.length ? patchProperty(state, { gone: { ...gone, ...Object.fromEntries(lost.map(([id]) => [id, state.day])) } }) : state;
}

export function agree(state: SimState, listing: Listing, price: number, how: Deal['how']): SimState {
  if (closed(state, listing) || propertyOf(state).deal) return state;
  const deal: Deal = {
    home: listing.home, listing: listing.id, how, price, asked: how === 'rent' ? rentOf(listing) : asking(listing), step: how === 'rent' ? 'money' : 'token', startedOn: state.day,
    token: 0, receipt: false, weeks: 0, upFront: 0, joint: false, papers: [], stamped: [], readyOn: 0, promised: 0, united: false,
  };
  return patchProperty(state, { deal });
}

export function payToken(state: SimState, receipt: boolean): SimState {
  const { deal } = propertyOf(state);
  if (deal?.step !== 'token' || state.balanceInr < TOKEN) return state;
  const paid = money(receipt ? advanceMinutes(state, RECEIPT_MINUTES) : state, -TOKEN);
  const proud = deal.price < deal.asked ? applyEffects(paid, { xp: { charm: HAGGLED } }) : paid;
  return patchDeal(proud, { step: 'money', token: TOKEN, receipt });
}

/** The morning after "between brothers". A dated receipt has a very good effect on the memory. */
export function remember(state: SimState): SimState {
  const { deal } = propertyOf(state);
  if (deal?.step !== 'money' || deal.how !== 'own' || deal.receipt || state.day !== deal.startedOn + 1) return state;
  return dayRoll(state.day, 71) < FORGETS ? note(patchDeal(state, { price: round(deal.price * (1 + REMEMBERED)) }), 'remembered') : state;
}

export interface Bill { own: number; duty: number; agent: number; token: number; now: number; loan: number }

/** Everything that has to be there on the same afternoon. */
export function billOf({ price, joint, token }: Pick<Deal, 'price' | 'joint' | 'token'>, share: number = SHARE.own): Bill {
  const [own, duty, agent] = [round(price * share), round(price * (joint ? SHARE.joint : SHARE.duty)), round(price * SHARE.agent)];
  return { own, duty, agent, token, now: own + duty + agent - token, loan: price - own };
}

/** What the bank offers for the rest. The price of the papers has to be left over too. */
export function offers(state: SimState, deal: Deal, share: number = SHARE.own): Quote[] {
  const bill = billOf(deal, share);
  const usable = { ...state, balanceInr: state.balanceInr + deal.token - bill.duty - bill.agent };
  return quotes(usable, 'home', deal.price, bill.own);
}

/** Pays his share, the duty and the agent, and signs for the rest. `weeks` 0 is all of it now. */
export function payHome(state: SimState, weeks: number, share: number = SHARE.own): SimState {
  const { deal } = propertyOf(state);
  if (deal?.step !== 'money' || deal.how !== 'own') return state;
  const bill = billOf(deal, weeks ? share : 1);
  if (state.balanceInr < bill.now) return state;
  // The token was a part of his share, so it is on the table again when the shares are counted.
  const ready = money({ ...state, balanceInr: state.balanceInr + deal.token }, -bill.duty - bill.agent);
  const paid = weeks ? buyOnLoan(ready, { kind: 'home', price: deal.price, weeks, label: 'your home', asset: deedOf(deal.home, deal.startedOn), upFront: bill.own }) : money(ready, -deal.price);
  if (paid === ready) return state;
  const next = patchDeal(paid, { step: 'papers', weeks, upFront: bill.now + bill.token });
  return deal.home === 'flat' ? patchLife(next, 'quests', { flatPaid: bill.now + bill.token }) : next;
}

// --- Rent ---

/** One month in the seller’s drawer, one month for living, and half a month for the man with the scooter. */
export function moveInCost({ price }: Pick<Deal, 'price'>): { deposit: number; first: number; agent: number; now: number } {
  const agent = round(price / 2);
  return { deposit: price, first: price, agent, now: price * 2 + agent };
}

export function payRental(state: SimState): SimState {
  const { deal } = propertyOf(state);
  if (deal?.step !== 'money' || deal.how !== 'rent') return state;
  const { now } = moveInCost(deal);
  return state.balanceInr < now ? state : patchDeal(money(state, -now), { step: 'keys', upFront: now });
}

// --- Help, with strings ---

interface Helper { who: FriendId; amount: number; hearts: number; days: number; says: string; string: string }
export const HELPERS: readonly Helper[] = [
  { who: 'mom', amount: 20_000, hearts: 0, days: 0, says: 'It is from the wedding tin. Yours, before you ask.', string: 'Her name goes on the papers too, which makes the duty smaller. She will come and look at the curtains.' },
  { who: 'rohit', amount: 10_000, hearts: 4, days: 28, says: 'I will not say a word about it. I will only look at you.', string: 'Back within 28 days, or he starts telling it as a story.' },
  { who: 'uncle', amount: 15_000, hearts: 5, days: 42, says: 'I wrote it down, and then I ate the paper. Pay me when you remember.', string: 'Back within 42 days. He is too polite to ask, and everybody else is not.' },
  { who: 'priya', amount: 12_000, hearts: 6, days: 35, says: 'I made a spreadsheet. You have a row. It is green for now.', string: 'Back within 35 days. The row can change colour.' },
];

export const helpful = (state: SimState, { who, hearts: least }: Helper): boolean => hearts(state, who) >= least && !(who in propertyOf(state).owes) && propertyOf(state).did['help-' + who] === undefined;

export function takeHelp(state: SimState, who: string): SimState {
  const helper = HELPERS.find(one => one.who === who);
  const { deal, owes } = propertyOf(state);
  if (!helper || deal?.step !== 'money' || deal.how !== 'own' || !helpful(state, helper)) return state;
  const next = patchProperty({ ...note(state, 'help-' + who), balanceInr: state.balanceInr + helper.amount }, { owes: { ...owes, [who]: { amount: helper.amount, due: helper.days ? state.day + helper.days : 0 } } });
  return who === 'mom' ? patchDeal(next, { joint: true }) : next;
}

/** Money that was lent for one home goes back when there is no home, as far as it is still there. */
function handBackHelp(state: SimState, { startedOn }: Deal): SimState {
  return Object.entries(propertyOf(state).owes).reduce((next, [who, { amount }]) => {
    if ((propertyOf(next).did['help-' + who] ?? -1) < startedOn || next.balanceInr < amount) return next;
    const { [who]: _, ...owes } = propertyOf(next).owes;
    return forget(patchProperty({ ...next, balanceInr: next.balanceInr - amount }, { owes }), 'help-' + who);
  }, state);
}

export function repay(state: SimState, who: string): SimState {
  const { owes } = propertyOf(state);
  const debt = owes[who];
  if (!debt || state.balanceInr < debt.amount) return state;
  const { [who]: _, ...rest } = owes;
  return befriend(patchProperty({ ...state, balanceInr: state.balanceInr - debt.amount }, { owes: rest }), who as FriendId, 60);
}

/** Nobody sends men. It only gets a little colder every week. */
export function coolDown(state: SimState): SimState {
  return Object.entries(propertyOf(state).owes).reduce((next, [who, { due }]) =>
    due && state.day > due && (state.day - due) % 7 === 1 ? befriend(next, who as FriendId, -40) : next, state);
}

// --- Papers ---

interface Clause { id: string; text: string }
/** The agreement as the seller’s cousin has typed it. These lines are all right, and four of them are in it. */
const FAIR: readonly Clause[] = [
  { id: 'price', text: 'The price is the price, and has been counted twice.' },
  { id: 'walls', text: 'The walls, floors, taps and doors stay where they are.' },
  { id: 'bills', text: 'Bills until today are the seller’s. Bills from tomorrow are not.' },
  { id: 'keys', text: 'All keys are handed over, including the one nobody recognises.' },
  { id: 'letters', text: 'Letters for the seller are sent on. Wedding cards may be kept.' },
  { id: 'nails', text: 'The nails stay in the walls. What hung on them does not.' },
];

/** One line is not like the others. Whoever signs it finds the thing in his new home, and somebody who will move it for a price. */
export const TRAPS = {
  cousin: {
    text: 'The seller’s cousin may keep his motorcycle in the living room, for ever.', price: 1500, prompt: 'A motorcycle', gone: 'It has left. The small carpet has stayed, and I have to admit that it goes with the room.',
    says: ['There is a motorcycle in my living room. It has its own small carpet.', 'The cousin says that it is in the agreement. It is in the agreement.'],
  },
  band: {
    text: 'The seller’s brother may keep his tuba here, and visit it on Tuesdays.', price: 1200, prompt: 'A tuba', gone: 'The tuba has gone to live with somebody deaf. The silence has an echo.',
    says: ['There is a tuba in my living room. It has been dusted. Nothing else has.', 'The brother says that it is a shy instrument, and that it is in the agreement.'],
  },
  pickle: {
    text: 'Forty jars of the seller’s pickle stay here until they are ready.', price: 900, prompt: 'Forty jars', gone: 'Thirty-nine jars have left. One was for me, I decided.',
    says: ['There are forty jars of pickle here. The label says: ready in nine years.', 'The seller’s aunt has rung. They must be turned on Fridays. It is in the agreement.'],
  },
} as const;
export type TrapId = keyof typeof TRAPS;

const placeInBook = (listing: string): number => LISTINGS.findIndex(({ id }) => id === listing);
export const trapIn = (listing: string): TrapId => (Object.keys(TRAPS) as TrapId[])[placeInBook(listing) % 3];

/** Every seller has a different cousin, and hides the line in a different place. */
export function clausesOf(listing: string): Clause[] {
  const at = placeInBook(listing);
  const fair = Array.from({ length: 4 }, (_, i) => FAIR[(at + i) % FAIR.length]);
  const id = trapIn(listing);
  const line = 1 + at * 2 % 4;
  return [...fair.slice(0, line), { id, text: TRAPS[id].text }, ...fair.slice(line)];
}

export function readAgreement(state: SimState, struck: string): SimState {
  const { deal } = propertyOf(state);
  if (deal?.step !== 'papers' || deal.papers.includes('agreement') || dealIs(state, 'seized')) return state;
  const next = patchDeal(state, { papers: [...deal.papers, 'agreement'] });
  return struck === trapIn(deal.listing) ? next : note(next, 'trap:' + deal.listing);
}

/** What stands in this home because of a line that nobody read. */
export function leftIn(state: SimState, home: string): TrapId | null {
  const listing = heldOf(state, home)?.listing;
  return listing && propertyOf(state).did['trap:' + listing] !== undefined ? trapIn(listing) : null;
}
export function clearTrap(state: SimState, home: string, cost = 0): SimState {
  const held = heldOf(state, home);
  return held && state.balanceInr >= cost ? forget(money(state, -cost), 'trap:' + held.listing) : state;
}

export const WITNESS_PRICE = 200;
const TRUSTS = 3;
const FAMILY: readonly FriendId[] = ['mom', 'guddi'];
/** Everybody in town who would stand in a queue for him. */
export const willing = (state: SimState): FriendId[] => (Object.keys(FRIENDS) as FriendId[]).filter(id => !FAMILY.includes(id) && hearts(state, id) >= TRUSTS);
export const witnesses = ({ papers }: Deal): string[] => papers.filter(id => id.startsWith('witness:')).map(id => id.slice(8));

export function askWitness(state: SimState, who: string): SimState {
  const { deal } = propertyOf(state);
  if (deal?.step !== 'papers' || dealIs(state, 'seized') || witnesses(deal).length >= 2 || witnesses(deal).includes(who)) return state;
  const hired = who.startsWith('hired');
  if (hired ? state.balanceInr < WITNESS_PRICE : !willing(state).includes(who as FriendId)) return state;
  const next = patchDeal(hired ? money(state, -WITNESS_PRICE) : state, { papers: [...deal.papers, 'witness:' + who] });
  return readyForOffice(next) ? patchDeal(next, { step: 'registry' }) : next;
}

const readyForOffice = (state: SimState): boolean => {
  const { deal } = propertyOf(state);
  return !!deal && deal.papers.includes('agreement') && witnesses(deal).length === 2;
};
/** The agreement may be the last thing he does. */
export const toOffice = (state: SimState): SimState => propertyOf(state).deal?.step === 'papers' && readyForOffice(state) ? patchDeal(state, { step: 'registry' }) : state;

// --- Registry day ---

export const STATIONS = ['stamp', 'photo', 'thumb', 'sign'] as const;
export type Station = (typeof STATIONS)[number];
export const OFFICE = { opens: 600, lunch: [780, 840], closes: 1020 } as const;
export const PHOTO_PRICE = 60;
export const REGISTRY = 'registry';
const HINT = 600;

export type Office = 'open' | 'lunch' | 'closed';
export function office({ day, minuteOfDay }: SimState): Office {
  if (day % 7 === 0 || minuteOfDay < OFFICE.opens || minuteOfDay >= OFFICE.closes) return 'closed';
  return minuteOfDay >= OFFICE.lunch[0] && minuteOfDay < OFFICE.lunch[1] ? 'lunch' : 'open';
}

/** What has to be done next at the registry, or null when he is not there for that. */
export function station(state: SimState): Station | null {
  const { deal } = propertyOf(state);
  return deal?.step === 'registry' && !dealIs(state, 'seized') ? STATIONS.find(id => !deal.stamped.includes(id)) ?? null : null;
}

export function stampAt(state: SimState, id: Station, minutes: number, cost = 0): SimState {
  if (station(state) !== id || state.balanceInr < cost) return state;
  const { stamped } = propertyOf(state).deal!;
  return patchDeal(advanceMinutes(money(state, -cost), minutes), { stamped: [...stamped, id] });
}

/** What the file needs to fall upwards, or null when nobody asks today. */
export const hint = (state: SimState): number | null => askingPrice(state, REGISTRY, HINT);

/** Quick for money, slow for nothing, and slow but remembered for a good answer. */
export function fileDeed(state: SimState, way: 'pay' | 'wait' | 'push'): SimState {
  if (station(state) !== 'sign') return state;
  const settled = way === 'pay' ? payRate(state, REGISTRY, HINT) : way === 'push' ? refuseRate(state, REGISTRY) : state;
  if (way === 'pay' && settled === state) return state;
  return afterDeed(stampAt(settled, 'sign', { pay: 5, wait: 75, push: 40 }[way]));
}

function afterDeed(state: SimState): SimState {
  const { deal } = propertyOf(state);
  if (deal?.stamped.length !== STATIONS.length) return state;
  const promise = listingOf(deal.listing)?.promise;
  if (!promise) return patchDeal(state, { step: 'keys' });
  return patchDeal(state, { step: 'wait', promised: state.day + promise, readyOn: state.day + 35 + Math.floor(dayRoll(state.day, 73) * 15) });
}

// --- A tower that is nearly there ---

const SOONER = 12;
/** What a builder pays for every late day once forty buyers are standing in his office. */
const INTEREST = 100;

/** Alone he gets a biscuit. Together they get a date. */
export function unite(state: SimState): SimState {
  const { deal } = propertyOf(state);
  if (deal?.step !== 'wait' || deal.united || state.day <= deal.promised) return state;
  return patchDeal(applyEffects(state, { fun: 6, xp: { charm: 20 } }), { united: true, readyOn: Math.max(state.day + 3, deal.readyOn - SOONER) });
}

/** The whole price back, as the law says, and the law had to be read to him. */
export function refund(state: SimState): SimState {
  const { deal } = propertyOf(state);
  if (deal?.step !== 'wait' || state.day < deal.promised + 7) return state;
  const asset = deedOf(deal.home, deal.startedOn);
  const loan = state.life.loans.active.find(one => one.asset === asset);
  const repaid = { ...state, balanceInr: state.balanceInr + deal.price };
  const free = loan ? closeLoan(repaid, loan.id) : repaid;
  const next = patchProperty(free, { deal: null, gone: { ...propertyOf(state).gone, [deal.listing]: state.day } });
  return deal.home === 'flat' ? patchLife(next, 'quests', { flatPaid: 0 }) : next;
}

/** Every morning of the wait. */
export function build(state: SimState): SimState {
  const { deal } = propertyOf(state);
  if (deal?.step !== 'wait' || dealIs(state, 'seized')) return state;
  if (state.day >= deal.readyOn) return patchDeal(state, { step: 'keys' });
  return deal.united ? money(state, INTEREST) : state;
}

/** Walking away. The token is what it costs, and before a token it costs nothing. */
export function callOff(state: SimState): SimState {
  const { deal } = propertyOf(state);
  return deal && (deal.step === 'token' || deal.step === 'money') ? handBackHelp(patchProperty(state, { deal: null }), deal) : state;
}

// --- Keys ---

/** The keys are in his hand, and his name is on everything except the lift and the electricity. */
export function takeKeys(state: SimState): SimState {
  const { deal, held } = propertyOf(state);
  if (deal?.step !== 'keys' || dealIs(state, 'seized')) return state;
  const { home, listing, how, price, joint, startedOn } = deal;
  const faults = [...(listingOf(listing)?.faults ?? [])].filter(id => id !== 'pillar');
  // Only the flats have a society with a book to be written into.
  const open: Held['open'] = how === 'rent' ? [] : home === 'flat' ? ['society', 'power'] : ['power'];
  const one: Held = { home, listing, how, price, deposit: how === 'rent' ? price : 0, since: startedOn, faults, broken: {}, joint, open, lodger: null };
  return patchProperty(state, { deal: null, held: [...held, one] });
}

/** A bank that has lost patience does not wait for the keys. Until the auction the deal only stands still. */
export function dealIs(state: SimState, how: 'seized' | 'lost'): boolean {
  const { deal } = propertyOf(state);
  return !!deal && holding(state, deedOf(deal.home, deal.startedOn)) === how;
}

// --- Selling ---

const QUICK = 0.94;
/** Six buyers, one of them serious. */
export const salePrice = (state: SimState, home: MarketId): number => {
  const held = heldOf(state, home);
  return held?.how === 'own' ? round(held.price * QUICK * 1.002 ** ((state.day - held.since) / 7)) : 0;
};
export const owedFor = (state: SimState, home: MarketId): number => {
  const held = heldOf(state, home);
  return held ? owedOn(state, deedOf(home, held.since)) : 0;
};

/** Nobody sells the floor he is standing on, so he has to live somewhere else first. */
export function sellHome(state: SimState, home: MarketId): SimState {
  const held = heldOf(state, home);
  if (held?.how !== 'own' || propertyOf(state).home === home || held.lodger) return state;
  const asset = deedOf(home, held.since);
  const loan = state.life.loans.active.find(one => one.asset === asset);
  const paid = { ...state, balanceInr: state.balanceInr + salePrice(state, home) };
  const free = loan ? closeLoan(paid, loan.id) : paid;
  return free === paid && loan ? state : patchProperty(free, { held: propertyOf(state).held.filter(one => one.home !== home) });
}

export const clearOpen = (state: SimState, home: MarketId, what: 'society' | 'power'): SimState => {
  const held = heldOf(state, home);
  return held ? patchHeld(state, home, { open: held.open.filter(one => one !== what) }) : state;
};
