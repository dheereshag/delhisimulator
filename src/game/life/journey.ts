import * as z from 'zod';
import type { SimState } from '../types.ts';
import { addStamp } from './papers.ts';
import { COUNTRIES, type Country } from './papers/state.ts';

/**
 * The trip he is on: the only thing that the airport and the countries know about each other.
 *
 *   booked   a ticket in his pocket; he is in Delhi
 *   out      past the gate, or in the air
 *   there    in the country. Everything until he is taken back to an airport belongs to life/abroad.ts
 *   back     on the way home
 *
 * The airport applies departed() and arrived(), and sends 'journey:land' (country) on the scene's events while the
 * picture is dark; whoever builds the country puts him at its arrival point and lights it up. When he has had enough,
 * or dueHome() says so, the country applies homeward() and sends 'journey:home', also in the dark. The airport brings
 * him to Delhi and applies ended().
 */
export type { Country } from './papers/state.ts';

export const LEGS = ['booked', 'out', 'there', 'back'] as const;
export type Leg = typeof LEGS[number];

/** One thing in his luggage. Whoever puts it there says what it is. */
const thingSchema = z.object({
  id: z.string(),
  name: z.string(),
  kg: z.number().min(0),
  /** The big one, the one he keeps with him, or on his body. */
  in: z.enum(['case', 'cabin', 'worn']).default('case'),
  /** What it cost. The green channel likes to know. */
  worth: z.number().min(0).default(0),
  /** Whom it is meant for, by any name that the giver of presents understands. */
  gift: z.string().nullable().default(null),
  /** It has leaked, cracked or lost its shape. */
  spoilt: z.boolean().default(false),
});
export type Thing = z.infer<typeof thingSchema>;
export type NewThing = z.input<typeof thingSchema>;

const day = z.int().min(0);

const tripSchema = z.object({
  country: z.enum(COUNTRIES),
  /** The day he flies out, and the day he flies back. Leave has to cover both. */
  from: day,
  until: day,
  leg: z.enum(LEGS).default('booked'),
  /** The day he landed there; 0 before that. */
  landed: day.default(0),
  things: z.array(thingSchema).default([]),
  /** The suitcase took another plane, and is brought to him on this day. Null while it is with him. */
  caseDue: day.nullable().default(null),
  /** Whoever comes along, by an id of life/dating.ts. */
  companion: z.string().nullable().default(null),
  /** What that somebody has said on this trip already, by place. */
  said: z.array(z.string()).default([]),
});
export type Trip = z.infer<typeof tripSchema>;

export const journeySchema = z.object({
  trip: tripSchema.nullable().default(null),
  /** Every journey that has ended, the last one last. */
  past: z.array(z.object({ country: z.enum(COUNTRIES), from: day, until: day })).default([]),
  /** Presents and other things he brought home, until somebody has unpacked them. */
  brought: z.array(thingSchema).default([]),
});
export type Journey = z.infer<typeof journeySchema>;

export const initialJourney = (): Journey => journeySchema.parse({});

export const journeyOf = (state: SimState): Journey => state.life.journey;
export const tripOf = (state: SimState): Trip | null => journeyOf(state).trip;

export const patchJourney = (state: SimState, change: Partial<Journey>): SimState =>
  ({ ...state, life: { ...state.life, journey: { ...journeyOf(state), ...change } } });

/** Changes the trip, if there is one. */
export function patchTrip(state: SimState, change: Partial<Trip>): SimState {
  const trip = tripOf(state);
  return trip ? patchJourney(state, { trip: { ...trip, ...change } }) : state;
}

// --- Where he is ---

export const leg = (state: SimState): Leg | null => tripOf(state)?.leg ?? null;

/** From the moment the plane leaves Delhi until he is back. Home, the office and the lane go on without him. */
export const onTrip = (state: SimState): boolean => ['out', 'there', 'back'].includes(leg(state) ?? '');
/** The country he is standing in, or null. */
export const abroadIn = (state: SimState): Country | null => leg(state) === 'there' ? tripOf(state)!.country : null;

/** Days on the ground there, the day he lands and the day he flies included. */
export const tripDays = (state: SimState): number => {
  const trip = tripOf(state);
  return trip ? trip.until - trip.from + 1 : 0;
};
/** 1 on the day he landed; 0 when he is not there. */
export const dayThere = (state: SimState): number => abroadIn(state) ? state.day - tripOf(state)!.landed + 1 : 0;

export const visits = (state: SimState, country: Country): number => journeyOf(state).past.filter(one => one.country === country).length;

// --- Clocks ---

interface Clocks {
  /** Hours that their clocks are ahead of Delhi's. */
  ahead: number;
  /** When the plane home leaves, by their clock. */
  home: number;
  /** Minutes in the air, out and back. */
  out: number;
  back: number;
}

/** All planes leave Delhi before sunrise, so that whoever flies west still lands on the same day and time never runs backwards. */
export const LEAVES = 6 * 60 + 40;

export const CLOCKS: Record<Country, Clocks> = {
  emirates: { ahead: -1.5, home: 14 * 60, out: 235, back: 195 },
  singapore: { ahead: 2.5, home: 15 * 60, out: 345, back: 350 },
  japan: { ahead: 3.5, home: 11 * 60, out: 450, back: 550 },
  switzerland: { ahead: -4.5, home: 9 * 60, out: 510, back: 470 },
  britain: { ahead: -5.5, home: 8 * 60 + 30, out: 560, back: 505 },
};

/** Their clock when he lands there, and Delhi's when he is back. Both on the day of the flight. */
export const landsAt = (country: Country): number => LEAVES + CLOCKS[country].out + CLOCKS[country].ahead * 60;
export const homeAt = (country: Country): number => CLOCKS[country].home + CLOCKS[country].back - CLOCKS[country].ahead * 60;

/** How long before the plane home he has to leave for the airport. */
export const HEAD_START = 150;

/** It is time to go to the airport. A country that does not say so to him will find him still there the next day. */
export function dueHome(state: SimState): boolean {
  const trip = tripOf(state);
  if (trip?.leg !== 'there') return false;
  return state.day > trip.until || (state.day === trip.until && state.minuteOfDay >= CLOCKS[trip.country].home - HEAD_START);
}

// --- Along the way ---

export function booked(state: SimState, country: Country, from: number, until: number, companion: string | null = null): SimState {
  if (onTrip(state)) return state;
  return patchJourney(state, { trip: tripSchema.parse({ country, from, until, companion }) });
}

/** The ticket is given back, or has lapsed. Only while he is still in Delhi. */
export const cancelled = (state: SimState): SimState => leg(state) === 'booked' ? patchJourney(state, { trip: null }) : state;

const go = (state: SimState, before: Leg, change: Partial<Trip>): SimState => leg(state) === before ? patchTrip(state, change) : state;

/** The door of the plane has closed behind him. */
export function departed(state: SimState): SimState {
  return leg(state) === 'booked' ? addStamp(go(state, 'booked', { leg: 'out' }), 'india', 'out') : state;
}

/** He is through the other border. The clock already shows their time. */
export function arrived(state: SimState): SimState {
  return leg(state) === 'out' ? addStamp(go(state, 'out', { leg: 'there', landed: state.day }), tripOf(state)!.country, 'in') : state;
}

/** Called by the country when he sets off for the airport. */
export function homeward(state: SimState): SimState {
  return leg(state) === 'there' ? addStamp(go(state, 'there', { leg: 'back' }), tripOf(state)!.country, 'out') : state;
}

/** Back in Delhi. What he carried is in `brought` until somebody unpacks it. */
export function ended(state: SimState): SimState {
  const trip = tripOf(state);
  if (trip?.leg !== 'back') return state;
  const { country, from, things } = trip;
  const { past: before, brought } = journeyOf(state);
  const past = [...before, { country, from, until: state.day }];
  // Presents from the journey before, which nobody has unpacked yet, are still for somebody.
  const waiting = brought.filter(({ gift }) => gift !== null);
  return addStamp(patchJourney(state, { trip: null, past, brought: [...waiting, ...things] }), 'india', 'in');
}

// --- Luggage ---

export const things = (state: SimState): readonly Thing[] => tripOf(state)?.things ?? [];
/** The suitcase is not where he is. */
export const caseLost = (state: SimState): boolean => tripOf(state)?.caseDue != null;

/** Whether he has it with him now. What is in a lost suitcase does not count. */
export const carries = (state: SimState, id: string): boolean => things(state).some(one => one.id === id && !(one.in === 'case' && caseLost(state)));

export const stow = (state: SimState, thing: NewThing): SimState => patchTrip(state, { things: [...things(state), thingSchema.parse(thing)] });

/** Takes one of them out again: eaten, given away, or taken off him at a counter. */
export function takeOut(state: SimState, id: string): SimState {
  const at = things(state).findIndex(one => one.id === id);
  return at < 0 ? state : patchTrip(state, { things: things(state).filter((_, i) => i !== at) });
}

/** Moves one between the bags and his body, or marks what has become of it. */
export function handle(state: SimState, id: string, change: Partial<Omit<Thing, 'id'>>): SimState {
  const at = things(state).findIndex(one => one.id === id);
  return at < 0 ? state : patchTrip(state, { things: things(state).map((one, i) => i === at ? { ...one, ...change } : one) });
}

export const weightOf = (state: SimState, bag: Thing['in']): number => things(state).reduce((sum, one) => one.in === bag ? sum + one.kg : sum, 0);
