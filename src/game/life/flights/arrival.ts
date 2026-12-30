import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { affords, applyEffects, money, type Effects } from '../effects.ts';
import { arrived, caseLost, CLOCKS, ended, homeAt, landsAt, patchTrip, takeOut, things, tripOf, type Country, type Thing } from '../journey.ts';
import { flew, pointsFor, reportBack } from './fares.ts';
import { delayOf } from './hall.ts';
import { itemOf, without } from './packing.ts';
import { at, flightsOf, goTo, note, once, paidFor, patchFlights, ticketOf } from './state.ts';

// --- The suitcase ---

const LOST = { usual: 0.08, hurried: 0.45 } as const;
export const COMPENSATION = { airline: 2500, insurance: 3500 } as const;

/** It takes a plane of its own, never on the first journey and never on the way home. */
export function strays(state: SimState): boolean {
  const { hurried, flown } = flightsOf(state);
  return paidFor(state, 'bag') && flown > 1 && dayRoll(tripOf(state)?.from ?? 0, 761) < (hurried ? LOST.hurried : LOST.usual);
}

/** Two days, a form, and enough money for a T-shirt with a fish on it. */
export function reportLost(state: SimState): SimState {
  if (caseLost(state) || !tripOf(state)) return state;
  const cash = COMPENSATION.airline + (paidFor(state, 'insurance') ? COMPENSATION.insurance : 0);
  return applyEffects(patchTrip(state, { caseDue: state.day + 2 }), { cash });
}

const CITIES = ['Frankfurt', 'Doha', 'Addis Ababa', 'Seoul', 'Lisbon'] as const;
const viaOf = (state: SimState): string => CITIES[Math.floor(dayRoll(tripOf(state)?.from ?? 0, 762) * CITIES.length)];

/** What the airline writes about it, day by day. */
export function traceNews(state: SimState): string | null {
  const due = tripOf(state)?.caseDue;
  if (!due) return null;
  const via = viaOf(state);
  return due - state.day === 1 ? `Your suitcase has been seen in ${via}. It is in good health and has not asked about you.` : `Your suitcase is back from ${via}. It has more stamps than you.`;
}
export const caseBack = (state: SimState): SimState => {
  const due = tripOf(state)?.caseDue;
  return due && state.day >= due ? patchTrip(state, { caseDue: null }) : state;
};

// --- Customs ---

/** Which kitchens may not come in. */
const FORBIDDEN: Partial<Record<Country, readonly string[]>> = { japan: ['sweets', 'noodles'], singapore: ['pickle'], switzerland: ['sweets'], britain: ['pickle'], emirates: [] };

export const foodIn = (state: SimState): Thing[] => things(state).filter(({ id }) => itemOf(id)?.food && !caseLost(state));
export const taken = (state: SimState, country: Country): Thing[] => foodIn(state).filter(({ id }) => FORBIDDEN[country]?.includes(id));

export const HONEST_MINUTES = 4;
export const CAUGHT_MINUTES = 45;

/** What the table keeps. */
export const confiscate = (state: SimState, country: Country): SimState => without(state, taken(state, country).map(({ id }) => id));

/** Coming home: this much may come in without a conversation. */
export const FREE_WORTH = 15_000;
const DUTY = 0.35;
export const boughtFor = (state: SimState): number => things(state).filter(({ id }) => !itemOf(id)).reduce((sum, { worth }) => sum + worth, 0);
export const dutyOn = (state: SimState): number => Math.round(Math.max(0, boughtFor(state) - FREE_WORTH) * DUTY / 10) * 10;
/** Customs has spoken, one way or another. Nobody pays twice for the same watch. */
export const cleared = (state: SimState): SimState => patchTrip(state, { things: things(state).map(one => itemOf(one.id) ? one : { ...one, worth: 0 }) });

// --- Money and a number ---

/** Three ways of losing a little. `share` goes with everything he pays there. */
export const PURSES = {
  booth: { label: 'The booth with the friendly sign', share: 0.06, fee: 0, line: 'No commission, says the sign. The rate says the rest.' },
  card: { label: 'Just use the card', share: 0.035, fee: 0, line: 'My bank will ring me about it at three in the morning.' },
  machine: { label: 'The cash machine by the lift', share: 0.02, fee: 200, line: 'It asked whether I wanted its own exchange rate. I have a mother. I said no.' },
} as const;
export type PurseId = keyof typeof PURSES;

export const takePurse = (state: SimState, id: PurseId): SimState => affords(state, { cash: -PURSES[id].fee }) ? money(patchFlights(state, { purse: id }), -PURSES[id].fee) : state;
/** Multiply a price abroad by this. 1 until he has any of their money. */
export function moneyLoss(state: SimState): number {
  const { purse } = flightsOf(state);
  return purse === 'none' ? 1 : 1 + PURSES[purse].share;
}

export const SIM = { app: 450, counter: 800, minutes: 10 } as const;
/** Without one there are no messages, no maps and no office. */
export const hasSim = (state: SimState): boolean => flightsOf(state).sim;
export const buySim = (state: SimState, price: number): SimState => hasSim(state) || !affords(state, { cash: -price }) ? state : money(patchFlights(state, { sim: true }), -price);

// --- Somebody with a sign ---

export const COUSIN = 'bunty';
/** What Bunty was sent, in one piece and not on its way to Doha. */
export const forBunty = (state: SimState): Thing[] => caseLost(state) ? [] : things(state).filter(({ gift, spoilt }) => gift === COUSIN && !spoilt);

const THANKS: Record<string, Effects> = { cooker: { cash: 1500, fun: 6 }, bat: { cash: 1000, fun: 6 } };
/** He pays for what it cost, for the petrol, and for not having had to ask twice. */
export function deliver(state: SimState): SimState {
  return forBunty(state).reduce((next, { id }) => applyEffects(patchFlights(takeOut(next, id), { sim: true }), THANKS[id] ?? {}), state);
}

// --- Between the two clocks ---

/** He lands: his body is still at home. */
export const lagBehind = (state: SimState, hours: number): SimState => patchFlights(state, { lag: { hours, since: state.day } });
const FADES = 2;
/** Hours his body still is behind (positive) or ahead of the clock on the wall. It is over in two days. */
export function lagOf(state: SimState): number {
  const { lag } = flightsOf(state);
  if (!lag) return 0;
  const left = 1 - (state.day - lag.since) / (FADES + 1);
  return left <= 0 || state.day < lag.since ? 0 : lag.hours * left;
}

const ALARM = 7 * 60;
/**
 * When a night's sleep ends by itself. Whoever has flown east lies awake first and wakes late in his body, whoever
 * has flown west is wide awake long before the birds.
 */
export function wakesAt(state: SimState): number {
  const lag = Math.abs(lagOf(state));
  return lag < 1 ? ALARM : Math.round(Math.max(3 * 60 + 20, ALARM - 50 * lag) / 10) * 10;
}
/** What sleeping at the wrong hour costs him in the morning. */
export const lagCost = (state: SimState): number => Math.round(Math.abs(lagOf(state)) * 3);

// --- In the air ---

/** The hands of the clock jump while he sleeps against a window. Never backwards. */
function flyUntil(state: SimState, minute: number, minutes: number): SimState {
  const left = minute - state.minuteOfDay;
  return served(state, advanceMinutes(state, left > 30 ? left : minutes));
}

/** In the air and at the gate somebody feeds him every few hours. He is tired at the end of it, and not ill. */
const WORN = { hp: 8, energy: 45 } as const;
export const served = (before: SimState, after: SimState): SimState => {
  const { needs } = after.life;
  const energy = Math.max(needs.energy, Math.min(before.life.needs.energy, WORN.energy));
  return { ...after, health: Math.max(after.health, before.health - WORN.hp), life: { ...after.life, needs: { ...needs, energy } } };
};

/** From the seat to the first queue on the other side, whichever side that is. */
export function touchDown(state: SimState): SimState {
  const trip = tripOf(state);
  if (!trip || !at(state, 'cabin')) return state;
  const { country, leg } = trip;
  const { out, back } = CLOCKS[country];
  const next = leg === 'out' ? flyUntil(state, landsAt(country) + delayOf(state), out) : flyUntil(state, homeAt(country), back);
  return goTo(flew(next), 'passport');
}

/** Whoever has slept on the way has given his body a start. */
export const rested = (state: SimState): SimState => note(state, 'rested:');
const SLEPT = 0.6;
const lagAfter = (state: SimState, hours: number): SimState => {
  const slept = once(state, 'rested:');
  const next = patchFlights(state, { once: flightsOf(state).once.filter(id => id !== 'rested:') });
  return lagBehind(next, slept ? hours * SLEPT : hours);
};

/** He steps out into it. */
export const landed = (state: SimState): SimState => {
  const country = tripOf(state)?.country;
  return country ? goTo(lagAfter(arrived(state), CLOCKS[country].ahead), 'cabin') : state;
};

// --- Home ---

/** The key turns, the trip is a story, and the ticket is a bookmark. */
export function comeHome(state: SimState): SimState {
  const ticket = ticketOf(state);
  if (!ticket) return ended(state);
  const home = goTo(lagAfter(reportBack(ended(patchTrip(state, { caseDue: null }))), -CLOCKS[ticket.country].ahead), 'home');
  return patchFlights(home, { ticket: null, points: flightsOf(home).points + pointsFor(ticket), packed: [], sim: false, purse: 'none' });
}
