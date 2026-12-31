import * as z from 'zod';
import type { SimState } from '../../types.ts';
import { COUNTRIES } from '../papers/state.ts';

/** Where he is between his own door and somebody else's country, in the order in which it happens. */
export const STEPS = ['home', 'kerb', 'desk', 'border', 'trays', 'gate', 'cabin', 'passport', 'belt', 'customs', 'out'] as const;
export type Step = typeof STEPS[number];

const day = z.int().min(0);
const count = z.int().min(0).default(0);
const list = z.array(z.string()).default([]);

const ticketSchema = z.object({
  country: z.enum(COUNTRIES),
  from: day,
  until: day,
  /** What he paid, boxes included. Half of it can come back. */
  paid: z.number().min(0),
  /** Boxes that were ticked when he pressed the button, whoever ticked them. */
  extras: list,
  seat: z.enum(['window', 'middle', 'aisle']).default('middle'),
  /** The office pays, and wants something for it. */
  business: z.boolean().default(false),
  /** Planes that have left without him on this ticket. */
  missed: count,
});
export type Ticket = z.infer<typeof ticketSchema>;

const placedSchema = z.object({ id: z.string(), bag: z.enum(['case', 'cabin', 'worn']), x: z.int(), y: z.int(), turn: z.int().min(0).max(3) });
export type Placed = z.infer<typeof placedSchema>;

export const flightsSchema = z.object({
  ticket: ticketSchema.nullable().default(null),
  /** How often he has looked at a fare today. The airline counts too. */
  looks: z.object({ day, times: z.int().min(0) }).default({ day: 0, times: 0 }),
  points: count,
  /** Flights he has sat in, there and back counted apart. */
  flown: count,
  step: z.enum(STEPS).default('home'),
  /** What has begun on this plane. A game that is closed in the air goes on from there. */
  aboard: list,
  /** How his things lie in the two bags. */
  packed: z.array(placedSchema).default([]),
  /** Tied to the handle, for the belt at the other end. */
  tag: z.string().nullable().default(null),
  /** A scale with a hook, which does not lie. */
  hook: z.boolean().default(false),
  /** Hard jolts on the way to the airport. */
  jolts: count,
  /** He has seen that the gate has changed, and what has been said about the time. */
  gateKnown: z.boolean().default(false),
  told: count,
  /** Hands the bag over so late that it may not come along. */
  hurried: z.boolean().default(false),
  /** Hours between his body and the clock, and the day it began. */
  lag: z.object({ hours: z.number(), since: day }).nullable().default(null),
  /** A number that works there, and what he loses whenever he pays. */
  sim: z.boolean().default(false),
  purse: z.enum(['none', 'booth', 'card', 'machine']).default('none'),
  /** Planes he has written down at the fence. */
  spotted: list,
  spottedOn: day.default(0),
  /** Small things that happen once. */
  once: list,
  /** The last company trip he was offered, by the week. */
  sentOn: count,
});
export type Flights = z.infer<typeof flightsSchema>;

export const initialFlights = (): Flights => flightsSchema.parse({});

export const flightsOf = (state: SimState): Flights => state.life.flights;
export const patchFlights = (state: SimState, change: Partial<Flights>): SimState =>
  ({ ...state, life: { ...state.life, flights: { ...flightsOf(state), ...change } } });

export const ticketOf = (state: SimState): Ticket | null => flightsOf(state).ticket;
export const patchTicket = (state: SimState, change: Partial<Ticket>): SimState => {
  const ticket = ticketOf(state);
  return ticket ? patchFlights(state, { ticket: { ...ticket, ...change } }) : state;
};

export const paidFor = (state: SimState, extra: string): boolean => !!ticketOf(state)?.extras.includes(extra);

export const once = (state: SimState, id: string): boolean => flightsOf(state).once.includes(id);
export const note = (state: SimState, id: string): SimState => once(state, id) ? state : patchFlights(state, { once: [...flightsOf(state).once, id] });
export const unnote = (state: SimState, id: string): SimState => patchFlights(state, { once: flightsOf(state).once.filter(one => one !== id) });

export const at = (state: SimState, step: Step): boolean => flightsOf(state).step === step;
/** He has got at least this far. */
export const past = (state: SimState, step: Step): boolean => STEPS.indexOf(flightsOf(state).step) > STEPS.indexOf(step);
export const goTo = (state: SimState, step: Step): SimState => patchFlights(state, step === 'cabin' ? { step, aboard: [] } : { step });
/** Whatever starts in the air starts once, also for somebody who closes the game and comes back. */
export const begun = (state: SimState, id: string): boolean => flightsOf(state).aboard.includes(id);
export const begin = (state: SimState, id: string): SimState => begun(state, id) ? state : patchFlights(state, { aboard: [...flightsOf(state).aboard, id] });
