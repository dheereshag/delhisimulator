import type { SimState } from '../../types.ts';
import { dayRoll, skyAt } from '../../weather.ts';
import { applyEffects } from '../effects.ts';
import { departed, LEAVES, onTrip, tripOf } from '../journey.ts';
import { hasPassport, hasVisa } from '../papers.ts';
import { at, flightsOf, goTo, once, paidFor, patchFlights, past, STEPS, ticketOf, type Step } from './state.ts';

/** The phone, the cab, and the two times that are printed in red. */
export const WAKE = 3 * 60 + 15;
export const CAB = { from: 3 * 60, price: 650, minutes: 38 } as const;
export const BAGS_SHUT = 5 * 60 + 40;
export const GATE_SHUT = 6 * 60 + 20;
/** With less than this left the bag may miss the plane that he does not. */
export const LATE_BAG = 10;

/** Not on his first journey. He has enough to think about. */
export function delayOf(state: SimState, day = ticketOf(state)?.from ?? state.day): number {
  if (!flightsOf(state).flown) return 0;
  const { fog, smog } = skyAt(day, 5 * 60);
  const roll = dayRoll(day, 731);
  if (roll > 0.14 + 0.4 * Math.max(fog, smog)) return 0;
  return 40 + 10 * Math.floor(dayRoll(day, 732) * 6);
}
/** It is never said at once. */
export const DELAY_NEWS = 5 * 60 + 25;
export const DELAY_PARTS = 3;

export const gateShuts = (state: SimState): number => GATE_SHUT + delayOf(state);
export const leavesAt = (state: SimState): number => LEAVES + delayOf(state);

export const FIRST_GATE = 9;
/** The first time always, because one has to learn it, and later more often than not. */
export function newGate(state: SimState): number | null {
  const day = ticketOf(state)?.from ?? state.day;
  return !flightsOf(state).flown || dayRoll(day, 741) < 0.55 ? 24 + Math.floor(dayRoll(day, 742) * 16) : null;
}
export const GATE_NEWS = 5 * 60 + 35;
export const gateChanged = (state: SimState): boolean => newGate(state) !== null && state.minuteOfDay >= GATE_NEWS;

/** It is the morning of the flight, and he still can get there. */
export const flightDay = (state: SimState): boolean => ticketOf(state)?.from === state.day && !onTrip(state);
/** Whoever has a suitcase has to be there before the counter shuts, whoever has none before the gate does. */
export const lastEntry = (state: SimState): number => paidFor(state, 'bag') ? BAGS_SHUT : gateShuts(state);
/** They let him in, and with this many minutes on the road there is still a point in it. */
export const mayEnter = (state: SimState, minutes = 0): boolean =>
  flightDay(state) && at(state, 'home') && state.minuteOfDay >= CAB.from && state.minuteOfDay < lastEntry(state) - minutes;
export const cabTime = (state: SimState): boolean => mayEnter(state, CAB.minutes);

/** The plane has gone, or the counter for his bag has, and he is on the wrong side of it. */
export function missed(state: SimState): boolean {
  const ticket = ticketOf(state);
  if (!ticket || onTrip(state) || state.day < ticket.from) return false;
  if (state.day > ticket.from || state.minuteOfDay >= gateShuts(state)) return true;
  return state.minuteOfDay >= lastEntry(state) && !past(state, 'desk');
}

/** What the man at the counter finds before he finds the bag. */
export function turnedAway(state: SimState): 'passport' | 'visa' | null {
  const ticket = ticketOf(state);
  if (!ticket || !hasPassport(state)) return 'passport';
  return hasVisa(state, ticket.country) ? null : 'visa';
}

const next = (step: Step): Step => STEPS[STEPS.indexOf(step) + 1];
/** On to whatever comes after this. Out of turn it changes nothing. */
export const through = (state: SimState, step: Step): SimState => at(state, step) ? goTo(state, next(step)) : state;

/** The door has closed. From here on everything at home goes on without him. */
export function board(state: SimState): SimState {
  if (!at(state, 'gate') || !tripOf(state)) return state;
  return through(departed(patchFlights(state, { gateKnown: true })), 'gate');
}

export const ZONES = 4;
/** What is printed on his pass, and what nobody goes by. */
export const zoneOf = (state: SimState): number => paidFor(state, 'first') ? 1 : 2 + (ticketOf(state)?.from ?? 0) % (ZONES - 1);

/** One of the queues has a man who goes for tea. */
export const QUEUES = 3;
export const paceOf = (day: number, lane: number): number => [1, 1.35, 1.9][(lane + Math.floor(dayRoll(day, 751) * QUEUES)) % QUEUES];

export const NAP = { minutes: 20, energy: 7 } as const;
export const SANDWICH = { hp: 5, fun: 2 } as const;

/** The sandwich exists once per journey. So does the feeling. */
export function sandwich(state: SimState): SimState {
  const id = `sandwich:${ticketOf(state)?.from}`;
  return once(state, id) ? state : applyEffects(patchFlights(state, { once: [...flightsOf(state).once.filter(one => !one.startsWith('sandwich:')), id] }), SANDWICH);
}
