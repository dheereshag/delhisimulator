import { seasonOf, weekday, type SeasonId } from '../../calendar.ts';
import { rupees } from '../../format.ts';
import type { SimState } from '../../types.ts';
import { nameOf } from '../dating/people.ts';
import { datingOf } from '../dating/state.ts';
import { affords, applyEffects, money } from '../effects.ts';
import { booked, cancelled, onTrip, patchTrip } from '../journey.ts';
import { hasPassport, issued, papersOf, visaStatus, type Country } from '../papers.ts';
import { VISAS } from '../papers/visas.ts';
import { onLeave, patchOffice } from '../office.ts';
import { tenancy } from '../property.ts';
import { track } from '../stats.ts';
import { flightsOf, patchFlights, patchTicket, ticketOf, type Ticket } from './state.ts';

/** There and back, on an ordinary day, before anybody has ticked anything. */
export const FARES: Record<Country, { base: number; season: Partial<Record<SeasonId, number>>; why: Partial<Record<SeasonId, string>> }> = {
  emirates: { base: 11_500, season: { winter: 1.2, summer: 0.65 }, why: { winter: 'Everybody wants the sun', summer: 'It is 46 degrees there' } },
  singapore: { base: 14_500, season: { spring: 1.15, monsoon: 0.8 }, why: { spring: 'School holidays', monsoon: 'It rains at four every day' } },
  japan: { base: 23_000, season: { spring: 1.35, smog: 1.15, monsoon: 0.8 }, why: { spring: 'The cherry trees set this price', smog: 'Red leaves cost extra', monsoon: 'Hot, wet and half empty' } },
  switzerland: { base: 28_000, season: { winter: 1.25, summer: 1.15, spring: 0.8 }, why: { winter: 'Snow', summer: 'Cows with flowers on', spring: 'Mud, and nobody else' } },
  britain: { base: 32_000, season: { summer: 1.25, winter: 0.8 }, why: { summer: 'The week in which it is dry', winter: 'Dark at four' } },
};

/** The fewest and the most days a ticket covers, the two flights included. */
export const LENGTHS = [3, 4, 5] as const;
export const FURTHEST = 28;

const SALE = { share: 0.7, ahead: 7 } as const;
const LOOK = 0.03;
const MOST_LOOKS = 6;

/** Every second Wednesday they call it madness, and take the suitcase out of the price. */
export const saleOn = (day: number): boolean => weekday(day) === 'Wed' && Math.floor(day / 7) % 2 === 0;

export function nextSale(day: number): number {
  let next = day + 1;
  while (!saleOn(next)) next++;
  return next;
}

const looksToday = ({ day, life: { flights: { looks } } }: SimState): number => looks.day === day ? looks.times : 0;

/** Counts a glance at the page. He can feel it being counted. */
export const look = (state: SimState): SimState =>
  looksToday(state) < MOST_LOOKS ? patchFlights(state, { looks: { day: state.day, times: looksToday(state) + 1 } }) : state;
/** From a borrowed phone he is somebody who has never been interested. */
export const forget = (state: SimState): SimState => patchFlights(state, { looks: { day: state.day, times: 0 } });
export const watched = (state: SimState): number => looksToday(state);

const notice = (ahead: number): number => ahead >= 14 ? 0.88 : ahead >= 7 ? 1 : ahead >= 3 ? 1.2 : 1.5;

export interface Fare { price: number; reasons: readonly string[]; sale: boolean }

/** What they want for it this minute, and why. The reasons are true. Nobody else at an airline will say that. */
export function fareFor(state: SimState, country: Country, from: number): Fare {
  const { base, season, why } = FARES[country];
  const { id } = seasonOf(from);
  const ahead = from - state.day;
  const sale = saleOn(state.day) && ahead >= SALE.ahead;
  const looks = looksToday(state);
  const price = base * (season[id] ?? 1) * notice(ahead) * (sale ? SALE.share : 1) * (1 + LOOK * looks);
  const reasons = [
    why[id], ahead >= 14 && 'Two weeks ahead', ahead < 7 && ahead >= 3 && 'Only a few days left', ahead < 3 && 'Tomorrow is expensive',
    sale && 'Sale today, suitcase not included', looks > 0 && `They have seen you look ${looks === 1 ? 'once' : `${looks} times`}`,
  ].filter((reason): reason is string => !!reason);
  return { price: Math.round(price / 10) * 10 - 1, reasons, sale };
}

// --- Boxes ---

interface Extra { label: string; text: string; price: number; /** Ticks itself when he is not looking. */ pushy?: boolean }

export const EXTRAS = {
  bag: { label: 'Suitcase, 23 kg', text: 'Without it, everything has to fit under a seat', price: 1800 },
  seat: { label: 'A seat of your choice', text: 'The others are given out by a machine that dislikes shoulders', price: 350 },
  sms: { label: 'Text messages', text: 'Tells you about the gate before the loudspeaker does', price: 49 },
  flex: { label: 'Change of mind', text: 'Another day at no charge, and most of the money back', price: 1200 },
  insurance: { label: 'Peace of mind', text: 'Pays ₹3,500 if the suitcase takes a journey of its own', price: 799, pushy: true },
  first: { label: 'Zone 1', text: 'You stand in front of the people who will overtake you', price: 650, pushy: true },
  meal: { label: 'Hot meal', text: 'Otherwise it is a sandwich', price: 420, pushy: true },
  tree: { label: 'A tree', text: 'Somewhere. They will not say where', price: 20, pushy: true },
} as const satisfies Record<string, Extra>;
export type ExtraId = keyof typeof EXTRAS;
export const EXTRA_IDS = Object.keys(EXTRAS) as ExtraId[];
export const isExtra = (id: string): id is ExtraId => Object.hasOwn(EXTRAS, id);

/** A suitcase belongs to every fare that is not on sale. */
export const included = ({ sale }: Pick<Fare, 'sale'>): readonly ExtraId[] => sale ? [] : ['bag'];

export interface Wish { country: Country; from: number; days: number; extras: readonly ExtraId[]; points: boolean; seat: Ticket['seat'] }

export interface Bill { fare: Fare; extras: number; points: number; total: number }

export function billFor(state: SimState, { country, from, extras, points }: Wish): Bill {
  const fare = fareFor(state, country, from);
  const free = included(fare);
  const boxes = extras.reduce((sum, id) => free.includes(id) ? sum : sum + EXTRAS[id].price, 0);
  const used = points ? Math.min(flightsOf(state).points, Math.floor(fare.price / 2)) : 0;
  return { fare, extras: boxes, points: used, total: fare.price + boxes - used };
}

// --- What could go wrong ---

export interface Check { label: string; good: boolean; note: string }

const daysOf = (from: number, days: number): number[] => Array.from({ length: days }, (_, i) => from + i);

/** Days on which somebody will be looking at his empty chair. */
export const uncovered = (state: SimState, from: number, days: number): number[] => daysOf(from, days).filter(day => !onLeave(state, day));

/** Nobody stops him from buying it. The door of the plane will. */
export function checksFor(state: SimState, country: Country, from: number, days: number): Check[] {
  const status = visaStatus(state, country);
  const { until = 0 } = papersOf(state).visas[country] ?? {};
  const last = from + days - 1;
  const missing = uncovered(state, from, days);
  return [
    { label: 'Passport', good: hasPassport(state), note: hasPassport(state) ? 'In your pocket' : issued(state) ? 'Lying at an embassy' : 'You have none' },
    { label: `Visa for ${VISAS[country].name.replace('The ', 'the ')}`, good: status === 'granted' && until >= last, note: status === 'granted' ? until >= last ? `Good until day ${until}` : `Runs out on day ${until}` : status === 'waiting' ? 'Still being read' : 'Not yet' },
    { label: 'Leave', good: !missing.length, note: missing.length ? `Not approved for day ${missing.join(', ')}` : 'Nobody expects you' },
    ...rentCheck(state, last),
    ...weddingCheck(state, from, last),
  ];
}

/** The one day of his life that has no second plane. */
function weddingCheck(state: SimState, from: number, last: number): Check[] {
  const { wedding } = datingOf(state);
  if (!wedding || wedding.day < from || wedding.day > last) return [];
  return [{ label: 'Your own wedding', good: false, note: `On day ${wedding.day}, in Delhi. ${nameOf(wedding.who)} will be there` }];
}

/** Whoever he pays does not take the sea as an excuse. Only said when it falls due before he is back. */
function rentCheck(state: SimState, last: number): Check[] {
  const { word, payTo, perDay } = tenancy(state);
  const { rentDueDay } = state;
  return rentDueDay < last ? [{ label: word, good: false, note: `Due on day ${rentDueDay}. ${payTo[0].toUpperCase()}${payTo.slice(1)} also takes it early, and ${rupees(perDay)} more for each day late` }] : [];
}

// --- Buying ---

export function buyProblem(state: SimState, wish: Wish): string | null {
  if (onTrip(state)) return 'You are travelling already';
  if (ticketOf(state)) return 'One ticket at a time';
  if (wish.from <= state.day) return 'That plane has gone';
  return affords(state, { cash: -billFor(state, wish).total }) ? null : 'More than you have';
}

export function buy(state: SimState, wish: Wish): SimState {
  if (buyProblem(state, wish)) return state;
  const { fare, points, total } = billFor(state, wish);
  const { country, from, days, extras, seat } = wish;
  const until = from + days - 1;
  const ticket: Ticket = { country, from, until, paid: total, extras: [...new Set([...included(fare), ...extras])], seat: extras.includes('seat') ? seat : 'middle', business: false, missed: 0 };
  return booked(freshStart(money(patchFlights(state, { points: flightsOf(state).points - points }), -total), ticket), country, from, until);
}

const freshStart = (state: SimState, ticket: Ticket): SimState =>
  patchFlights(state, { ticket, step: 'home', packed: [], jolts: 0, gateKnown: false, told: 0, hurried: false, tag: null, sim: false, purse: 'none', once: flightsOf(state).once.filter(id => !id.includes(':')), looks: { day: state.day, times: 0 } });

/** Eight in a hundred of what the seat cost comes back as points, once he has sat in it. */
export const pointsFor = ({ paid }: Ticket): number => Math.round(paid * 0.08);

export const REFUND = { flex: 0.85, plain: 0.5 } as const;
export const refundOf = ({ paid, extras, business }: Ticket): number => business ? 0 : Math.round(paid * (extras.includes('flex') ? REFUND.flex : REFUND.plain));

/** Given back before the plane has left, or after it has. */
export function giveBack(state: SimState): SimState {
  const ticket = ticketOf(state);
  if (!ticket || onTrip(state)) return state;
  const next = ticket.business ? backToWork(state, ticket) : state;
  return cancelled(money(patchFlights(next, { ticket: null, step: 'home', packed: [] }), refundOf(ticket)));
}

export const MOVE = 2500;
export const moveFee = ({ extras }: Ticket): number => extras.includes('flex') ? 0 : MOVE;

/** The bags stay as they are packed, and whoever comes along still does. */
const redated = (state: SimState, change: Pick<Ticket, 'from' | 'until'> & Partial<Ticket>): SimState =>
  patchTrip(patchTicket(state, change), { from: change.from, until: change.until });

/** The same journey on another day. The office has only one in mind. */
export function move(state: SimState, from: number): SimState {
  const ticket = ticketOf(state);
  if (!ticket || ticket.business || onTrip(state) || from <= state.day || !affords(state, { cash: -moveFee(ticket) })) return state;
  const until = from + ticket.until - ticket.from;
  return redated(money(state, -moveFee(ticket)), { from, until });
}

// --- The plane has left ---

export const REBOOK = 4500;
export const STANDBY = 0.6;

/** Tomorrow's plane. The day he flies home stays the same as long as there is a day between the two. */
export function tomorrowInstead(state: SimState, fee: number): SimState {
  const ticket = ticketOf(state);
  if (!ticket || !affords(state, { cash: -fee })) return state;
  const from = state.day + 1;
  const until = Math.max(ticket.until, from + 1);
  const next = patchFlights(money(state, -fee), { step: 'home', gateKnown: false, told: 0, hurried: false });
  return redated(next, { from, until, missed: ticket.missed + 1 });
}

// --- Somebody else pays ---

const SENT_EVERY = 28;
const SENT_TO: readonly Country[] = ['singapore', 'emirates'];
export const ALLOWANCE = 700;

/** From the third rung on, or in a company that lives on aeroplanes. Every four weeks somebody has to go, and it is Wednesday to Friday. */
export function companyTrip(state: SimState): { country: Country; from: number; days: number } | null {
  const { career, day } = state;
  const term = Math.floor(day / SENT_EVERY);
  if (!career.company || (career.company !== 'atlas' && career.rank < 2) || term < 1 || flightsOf(state).sentOn >= term) return null;
  if (day % SENT_EVERY > 10 || ticketOf(state) || onTrip(state) || !issued(state)) return null;
  const from = day + 7 + (10 - day % 7) % 7;
  return { country: SENT_TO[term % SENT_TO.length], from, days: 3 };
}

const declineTrip = (state: SimState): SimState => patchFlights(state, { sentOn: Math.floor(state.day / SENT_EVERY) });

export function acceptTrip(state: SimState): SimState {
  const offer = companyTrip(state);
  if (!offer) return state;
  const { country, from, days } = offer;
  const until = from + days - 1;
  const ticket: Ticket = { country, from, until, paid: 0, extras: ['bag', 'sms', 'flex'], seat: 'aisle', business: true, missed: 0 };
  return booked(freshStart(granted(declineTrip(state), from, days), ticket), country, from, until);
}

export const refuseTrip = (state: SimState): SimState => companyTrip(state) ? declineTrip(state) : state;

const SENT = 'It is not leave. It only looks like leave.';

/** Three days on the calendar of a boss who signed them himself. They are paid like any other. */
function granted(state: SimState, from: number, days: number): SimState {
  const { office } = state.life;
  const request = {
    id: office.nextId, kind: 'earned' as const, from, days, reason: 'travel', tone: 'plain', askedOn: state.day, answerAt: 0, answer: 'approved' as const,
    words: SENT, seen: true, moves: [], anyway: false,
  };
  return patchOffice(state, { nextId: office.nextId + 1, requests: [request, ...office.requests].slice(0, 12) });
}

/** Whoever does not go is expected at his desk. After a missed plane the ticket begins later than the days he was given. */
const backToWork = (state: SimState, { from }: Ticket): SimState =>
  patchOffice(state, { requests: state.life.office.requests.filter(one => one.words !== SENT || one.from > from || one.from + one.days <= from) });

/** What the journey is worth to the office, on top of what he saw of it. */
export function reportBack(state: SimState): SimState {
  const ticket = ticketOf(state);
  if (!ticket?.business) return state;
  return applyEffects(state, { cash: ALLOWANCE * (ticket.until - ticket.from + 1), xp: { charm: 12, smarts: 10 } });
}

/** One seat used: points, and a number that only ever grows. */
export const flew = (state: SimState): SimState => track(patchFlights(state, { flown: flightsOf(state).flown + 1 }), 'flights');

export const priceTag = (amount: number): string => amount ? rupees(amount) : 'Free';
