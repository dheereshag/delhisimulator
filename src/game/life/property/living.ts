import type { CastId } from '../../art/gig/cast.ts';
import { RENT } from '../../config.ts';
import { paidAhead, payRent, rentOwed } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { applyEffects, money } from '../effects.ts';
import { holding, rest, stretch, type Loan } from '../loans.ts';
import { FRIENDS, hearts, type FriendId } from '../social.ts';
import { livesWith } from '../dating/state.ts';
import { heldOf, note, once, patchHeld, patchProperty, propertyOf } from './base.ts';
import { build, coolDown, dealIs, leftIn, remember, rivals } from './deal.ts';
import { deedOf, HOMES, type HomeId, type MarketId } from './homes.ts';
import { FAULTS, type FaultId } from './listings.ts';
import type { Held, Lodger } from './slice.ts';

// --- Who lives there ---

interface LodgerKind {
  cast: CastId; name: string; says: string;
  /** Against what everybody else would pay, and how often a week goes by without it. */
  pays: number; forgets: number;
  /** What living with this person does to his mornings, when it is his own spare room. */
  fun: number; quirk: string;
  /** What this one can do in place of the rent. It is never worth the money, and always worth the evening. */
  favour: { label: string; does: string; fun: number };
}
export const LODGERS: Record<string, LodgerKind> = {
  student: { cast: 'lad', name: 'Anmol, a student', says: 'I am very quiet. I study tuba.', pays: 0.9, forgets: 0.18, fun: -1, quirk: 'The tuba has learned a second note.', favour: { label: 'a concert, and then a week without one', does: 'Two notes, forty minutes. The week after it was the quietest of my life.', fun: 10 } },
  nurse: { cast: 'chemist', name: 'Sister Molly, a nurse', says: 'I work nights. You will only know me by the clean cups.', pays: 1, forgets: 0.03, fun: 1, quirk: 'The cups are clean. I have still never seen her.', favour: { label: 'a check-up at the kitchen table', does: 'Drink more water. Sleep. Stand up straight. I have paid doctors who said less.', fun: 8 } },
  poet: { cast: 'kabir', name: 'Kabir, between two books', says: 'Money and I are on speaking terms, but only just.', pays: 1.15, forgets: 0.4, fun: 3, quirk: 'He has written about the fridge again. This time the fridge wins.', favour: { label: 'dinner, and a poem about you', does: 'It rhymed “deadline” with “bread line”, and I had to go and look out of the window for a moment.', fun: 14 } },
  banker: { cast: 'clerk', name: 'Mr. Tandon, in insurance', says: 'I have read your walls. You are under-insured.', pays: 1.1, forgets: 0, fun: -2, quirk: 'He has labelled the salt. And me.', favour: { label: 'your papers, put in order', does: 'Everything I own is in a folder now. The folder is insured.', fun: 6 } },
};
export type LodgerId = keyof typeof LODGERS;

const SPARE = 0.38;
/** Rupees a week: for the whole home when he lives elsewhere, or for one room of it. */
export function lodgerRent(state: SimState, home: MarketId, who: string): number {
  const whole = HOMES[home].rent || HOMES[home].price / 40;
  return Math.round(whole * 7 / 30 * (propertyOf(state).home === home ? SPARE : 1) * LODGERS[who].pays / 50) * 50;
}

/** A small room that nobody sleeps in. Two people who live together share the other one, and still want a door to close. */
const spareRoom = (state: SimState, home: MarketId): boolean => HOMES[home].spare && HOMES[home].beds > (livesWith(state) ? 2 : 1);

/** A tenant may not let a room, and nobody rents a home without an extra door. */
export function mayLet(state: SimState, { home, how, lodger, since }: Held): boolean {
  return how === 'own' && !lodger && (propertyOf(state).home !== home || spareRoom(state, home)) && holding(state, deedOf(home, since)) === 'his';
}

/** Two of them answer an advertisement, and not the same two every week. */
export function applicants({ day }: SimState): string[] {
  const all = Object.keys(LODGERS);
  const first = Math.floor(day / 7) % all.length;
  return [all[first], all[(first + 1 + Math.floor(day / 28) % 2) % all.length]];
}

export function letTo(state: SimState, home: MarketId, who: string): SimState {
  const held = heldOf(state, home);
  if (!held || !mayLet(state, held) || !LODGERS[who]) return state;
  return patchHeld(state, home, { lodger: { who, rent: lodgerRent(state, home, who), since: state.day, behind: 0 } });
}

/** Half of what is overdue, today, and nobody mentions the other half again. */
export const halfOf = ({ rent, behind }: Lodger): number => Math.round(rent * behind / 2);
export function takeHalf(state: SimState, home: MarketId): SimState {
  const lodger = heldOf(state, home)?.lodger;
  return lodger?.behind ? patchHeld(money(state, halfOf(lodger)), home, { lodger: { ...lodger, behind: 0 } }) : state;
}
/** Paid in something else, which only works under one roof. */
export function takeFavour(state: SimState, home: MarketId): SimState {
  const lodger = heldOf(state, home)?.lodger;
  if (!lodger?.behind || propertyOf(state).home !== home) return state;
  return patchHeld(applyEffects(state, { fun: LODGERS[lodger.who].favour.fun, mood: 'happy', xp: { charm: 6 } }), home, { lodger: { ...lodger, behind: 0 } });
}

export const giveNotice = (state: SimState, home: MarketId): SimState => patchHeld(state, home, { lodger: null });

/** Whether somebody else could live here with him: a second bed, or a second half of a large one, and nobody in it. */
export function roomForTwo(state: SimState): boolean {
  const { home } = propertyOf(state);
  return HOMES[home].beds - Number(!!heldOf(state, home)?.lodger) >= 2;
}

/** Everybody who sleeps where he sleeps, apart from him. The dog counts, and thinks so too. */
export function household(state: SimState): { lodger: string | null; dog: boolean } {
  return { lodger: heldOf(state, propertyOf(state).home)?.lodger?.who ?? null, dog: state.life.social.dog.staying };
}

export const guestsAllowed = (state: SimState): number => HOMES[propertyOf(state).home].guests;

// --- Every day ---

const SHOWS_EVERY = 9;
const BROKEN_FUN = 3;
/** Living around somebody else’s tuba. */
const TRAP_FUN = 2;

/** Something the seller did not mention introduces itself. Rain and roofs are not patient. */
function reveal(state: SimState, { home, faults, broken, since }: Held): SimState {
  const hidden = faults.filter(id => !(id in broken));
  if (!hidden.length || state.day <= since || (state.day - since) % SHOWS_EVERY) return state;
  return patchHeld(state, home, { broken: { ...broken, [hidden[0]]: state.day } });
}

function collectRent(state: SimState, { home, lodger }: Held): SimState {
  if (!lodger || state.day % 7) return state;
  const forgot = dayRoll(state.day, 80 + lodger.since) < LODGERS[lodger.who].forgets && lodger.behind < 2;
  if (forgot) return patchHeld(state, home, { lodger: { ...lodger, behind: lodger.behind + 1 } });
  // Whoever moved in on Friday has not lived here for a week.
  const first = Math.min(1, (state.day - lodger.since) / 7);
  return patchHeld(money(state, Math.round(lodger.rent * (first + lodger.behind))), home, { lodger: { ...lodger, behind: 0 } });
}

/** The lift and the guard of a home he does not live in cost the same as if he did. Never more than he has. */
function keepUp(state: SimState, { home, how }: Held): SimState {
  if (how !== 'own' || propertyOf(state).home === home || state.day % 7) return state;
  return money(state, -Math.min(state.balanceInr, Math.round(HOMES[home].upkeep * 7 / 30)));
}

function morning(state: SimState): SimState {
  const here = heldOf(state, propertyOf(state).home);
  if (!here) return state;
  const fun = (here.lodger ? LODGERS[here.lodger.who].fun : 0) - Object.keys(here.broken).length * BROKEN_FUN - (leftIn(state, here.home) ? TRAP_FUN : 0);
  return fun ? applyEffects(state, { fun }) : state;
}

/** Days for which a landlord holds a home for somebody who has the keys and sleeps elsewhere. */
export const HOLDS = 30;
/** After that he lets it to a couple with a tape measure, and sends the deposit back. */
function letGo(state: SimState, held: Held): SimState {
  return held.how === 'rent' && propertyOf(state).home !== held.home && state.day - held.since >= HOLDS ? handBack(state, held.home) : state;
}

/** Runs at the start of each day, after the wages and the bank. */
export function settleProperty(state: SimState): SimState {
  let next = coolDown(build(remember(rivals(state))));
  for (const { home } of propertyOf(next).held) {
    for (const rule of [reveal, collectRent, keepUp, letGo]) next = rule(next, heldOf(next, home)!);
  }
  return turnOut(morning(next));
}

// --- Losing it ---

/** Days late after which somebody who rents finds his boxes in the stairwell. */
export const PATIENCE = 30;
export type Loss = 'bank' | 'landlord';

export function lostTo(state: SimState, { home, how, since }: Held): Loss | null {
  if (how === 'own') return holding(state, deedOf(home, since)) === 'his' ? null : 'bank';
  return propertyOf(state).home === home && state.day - state.rentDueDay > PATIENCE ? 'landlord' : null;
}

/** The lock is changed. He has a week in Lane No. 9 to pay the bank and get it back; after the auction there is nothing to go back to. */
function turnOut(state: SimState): SimState {
  let next = state;
  if (dealIs(next, 'lost')) next = patchProperty(next, { deal: null });
  for (const held of propertyOf(next).held) {
    const loss = lostTo(next, held);
    if (!loss) continue;
    const sold = loss === 'landlord' || holding(next, deedOf(held.home, held.since)) === 'lost';
    if (propertyOf(next).home === held.home) next = note(moveTo(next, 'room'), loss === 'bank' ? 'turned-out' : 'evicted');
    next = sold ? patchProperty(next, { held: propertyOf(next).held.filter(({ home }) => home !== held.home) }) : patchHeld(next, held.home, { lodger: null });
  }
  return next;
}

/** Keys against deposit, for a home that was only rented. */
export function handBack(state: SimState, home: HomeId): SimState {
  const held = heldOf(state, home);
  if (held?.how !== 'rent') return state;
  return patchProperty({ ...state, balanceInr: state.balanceInr + held.deposit }, { held: propertyOf(state).held.filter(one => one !== held) });
}

/** Days until something is due in a place that he comes back to. A new home begins with a whole month. */
const AGAIN = 7;

/** Changes his address. A new month begins there, and the meter with it. */
export function moveTo(state: SimState, home: HomeId, { boxes = 0, care = 1, broke = '' } = {}): SimState {
  const key = 'slept:' + (heldOf(state, home)?.listing ?? home);
  const known = home === 'room' || (once(state, key) && heldOf(state, home)?.how === 'own');
  const next = { ...note(state, key), rentDueDay: state.day + (known ? AGAIN : RENT.everyDays), paidUnits: state.meterUnits };
  return patchProperty(next, { home, movedOn: state.day, packed: false, boxes, care, broke, visit: null });
}

/** What is still to pay where he is moving out, because nobody says goodbye to somebody who owes them. */
export const owedHere = (state: SimState): number => state.day > state.rentDueDay ? rentOwed(state) : 0;

/** What it comes to by phone. Sushma aunty likes it in her hand, and her bank likes it better the other way. */
export const owedByPhone = (state: SimState): number => rentOwed(state) + (state.life.property.home === 'room' ? RENT.byPhoneInr : 0);
export function payHere(state: SimState): SimState {
  const owed = owedByPhone(state);
  return state.balanceInr < owed || paidAhead(state) ? state : money(payRent(state), rentOwed(state) - owed);
}

// --- Mr. Khanna ---

export const khannaLoan = (state: SimState): Loan | null => {
  const { home, held } = propertyOf(state);
  const here = held.find(one => one.home === home && one.how === 'own') ?? held.find(one => one.how === 'own');
  const loan = here && state.life.loans.active.find(one => one.asset === deedOf(here.home, here.since));
  return loan && loan.auctionDay === null ? loan : null;
};

/** He comes after the second missed Saturday, and is more embarrassed each time. */
export const KHANNA_COMES = 2;
export const REST_WEEKS = 3;
export const LONGER = 80;
export function khannaWaits(state: SimState): boolean {
  const last = propertyOf(state).did['khanna-out'];
  return (khannaLoan(state)?.late ?? 0) >= KHANNA_COMES && (last === undefined || state.day - last >= 7);
}
export const mayRest = (state: SimState): boolean => propertyOf(state).khanna.on === 0;

export function askRest(state: SimState): SimState {
  const loan = khannaLoan(state);
  return loan && mayRest(state) ? patchProperty(rest(state, loan.id, REST_WEEKS), { khanna: { ...propertyOf(state).khanna, on: state.day } }) : state;
}

export function askLonger(state: SimState): SimState {
  const loan = khannaLoan(state);
  return loan && !propertyOf(state).khanna.longer ? patchProperty(stretch(state, loan.id, LONGER), { khanna: { ...propertyOf(state).khanna, longer: true } }) : state;
}

// --- Repairs ---

export const trouble = (state: SimState, home: string = propertyOf(state).home): FaultId[] => Object.keys(heldOf(state, home)?.broken ?? {}) as FaultId[];
const HANDY = 0.35;

/** With his own hands it costs the material. A man with a bag costs all of it, and he brings the bag. */
export const mendPrice = (fault: FaultId, self: boolean): number => Math.round(FAULTS[fault].mend * (self ? HANDY : 1) / 10) * 10;

export function mend(state: SimState, home: MarketId, fault: FaultId, self: boolean): SimState {
  const held = heldOf(state, home);
  const price = mendPrice(fault, self);
  if (!held || !(fault in held.broken) || state.balanceInr < price) return state;
  const { [fault]: _, ...broken } = held.broken;
  const next = patchHeld(money(state, -price), home, { broken, faults: held.faults.filter(id => id !== fault) });
  return applyEffects(next, { fun: self ? 6 : 2, xp: self ? { smarts: 8 } : {} });
}

// --- The society ---

export interface Motion { id: string; ask: string; yes: string; no: string; standing: { yes: number; no: number }; cash: number; fun: number }
/** Sundays at eleven. Everybody has read the paper, and nobody has read the paper. */
export const MOTIONS: readonly Motion[] = [
  { id: 'pigeons', ask: 'That the pigeons be asked to leave', yes: 'Carried. A letter will be written to them.', no: 'Defeated. The pigeons were present throughout.', standing: { yes: 1, no: 0 }, cash: 0, fun: 3 },
  { id: 'lift', ask: 'That the lift be repaired, and not only discussed', yes: 'Carried, after eleven years. ₹300 from every flat. Somebody is crying.', no: 'Deferred to the committee that deferred it.', standing: { yes: 3, no: -1 }, cash: -300, fun: 2 },
  { id: 'guard', ask: 'That the guard be given a chair with a back', yes: 'Carried. He will salute sitting down, which is only fair.', no: 'Defeated. He heard. He is just outside.', standing: { yes: 2, no: -2 }, cash: -100, fun: 5 },
  { id: 'cricket', ask: 'That children play cricket quietly', yes: 'Carried. They have been told. You can hear them being told.', no: 'Defeated by four aunties and a wicketkeeper.', standing: { yes: -1, no: 2 }, cash: 0, fun: 4 },
  { id: 'water', ask: 'That a second pump be bought before the summer', yes: 'Carried. ₹200 each, and the top floor claps.', no: 'Defeated by the ground floor, who have water.', standing: { yes: 2, no: 0 }, cash: -200, fun: 2 },
  { id: 'dogs', ask: 'That no dog use the lift alone', yes: 'Carried. With somebody is allowed. The dog abstained.', no: 'Defeated. She has better manners than block C.', standing: { yes: 0, no: 1 }, cash: 0, fun: 4 },
  { id: 'lamp', ask: 'That the lamp on the second landing be replaced', yes: 'Carried. ₹50 each. The second landing has seen its own feet.', no: 'Defeated. People have learned to count the steps.', standing: { yes: 2, no: 0 }, cash: -50, fun: 3 },
  { id: 'music', ask: 'That music end at ten, birthdays excepted', yes: 'Carried. By Tuesday there are nine birthdays.', no: 'Defeated, to music.', standing: { yes: 1, no: 1 }, cash: 0, fun: 4 },
  { id: 'chair', ask: 'That nobody keep a parking place with a kitchen chair', yes: 'Carried. The chairs are gone. There are stools now.', no: 'Defeated by everybody who owns a chair.', standing: { yes: -1, no: 1 }, cash: 0, fun: 3 },
  { id: 'tomatoes', ask: 'That Mrs. Pillai’s tomatoes on the roof be legal', yes: 'Carried. There are tomatoes for everybody, and one for the minutes.', no: 'Defeated. She has noted who.', standing: { yes: 2, no: -2 }, cash: 0, fun: 5 },
];
export const MEETING = { opens: 660, closes: 780 } as const;

/** Whatever has not been voted on yet, and when that is done, all of it again. */
export function motionOf(state: SimState): Motion {
  const { motions } = propertyOf(state).society;
  const open = MOTIONS.filter(({ id }) => !(id in motions));
  const paper = open.length ? open : MOTIONS;
  return paper[Math.floor(state.day / 7) % paper.length];
}
export function meetingNow(state: SimState): boolean {
  const { home, society } = propertyOf(state);
  return home === 'flat' && state.day % 7 === 0 && state.minuteOfDay >= MEETING.opens && state.minuteOfDay < MEETING.closes && society.met !== state.day;
}

/** What it is worth to have stood up and said something, when the room was still listening at the end. */
const HEARD = { standing: 2, charm: 15 } as const;
export function vote(state: SimState, yes: boolean, heard = false): SimState {
  const motion = motionOf(state);
  const { society } = propertyOf(state);
  const standing = Math.max(-10, Math.min(20, society.standing + motion.standing[yes ? 'yes' : 'no'] + (heard ? HEARD.standing : 0)));
  const cash = yes ? -Math.min(state.balanceInr, -motion.cash) : 0;
  return patchProperty(applyEffects(state, { cash, fun: motion.fun, xp: heard ? { charm: HEARD.charm } : {} }), { society: { standing, met: state.day, motions: { ...society.motions, [motion.id]: yes } } });
}

/** It has always been waiting for somebody to be polite to it, or for ₹300 from every flat. */
export function liftMood(state: SimState, roll: number): 'good' | 'slow' | 'stuck' {
  const mended = propertyOf(state).society.motions.lift === true;
  return roll < (mended ? 0.03 : 0.16) ? 'stuck' : roll < (mended ? 0.1 : 0.45) ? 'slow' : 'good';
}

/** Days until a man at a gate has made up his mind about a face. */
export const SALUTES = 21;
export const saluted = (state: SimState): boolean => propertyOf(state).home !== 'room' && state.day - propertyOf(state).movedOn >= SALUTES;

// --- Guests ---

export const PARTY_PRICE = 90;
export const PARTY_EVERY = 7;
const COMES = 2;

/** Whoever would come, the closest first, and no more than fit. */
export function guestList(state: SimState): FriendId[] {
  return (Object.keys(FRIENDS) as FriendId[]).filter(id => id !== 'mom' && id !== 'guddi' && hearts(state, id) >= COMES).sort((a, b) => hearts(state, b) - hearts(state, a)).slice(0, guestsAllowed(state));
}

export function mayHost(state: SimState): boolean {
  const { did, home, boxes } = propertyOf(state);
  return home !== 'room' && !boxes && guestList(state).length > 0 && (did.party === undefined || state.day - did.party >= PARTY_EVERY) && state.minuteOfDay >= 1020 && state.minuteOfDay < 1320;
}

export function host(state: SimState): SimState {
  const guests = guestList(state);
  const first = !once(state, 'warmed-' + propertyOf(state).home);
  const next = applyEffects(state, { cash: -guests.length * PARTY_PRICE, fun: 14 + guests.length * 2, mood: 'happy', friends: Object.fromEntries(guests.map(id => [id, first ? 45 : 25])), xp: { charm: 10 } });
  return note(note(next, 'party'), 'warmed-' + propertyOf(state).home);
}
export const partyPrice = (state: SimState): number => guestList(state).length * PARTY_PRICE;
