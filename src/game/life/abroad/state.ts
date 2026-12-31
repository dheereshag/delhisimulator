import * as z from 'zod';
import type { SimState } from '../../types.ts';
import { money } from '../effects.ts';
import { moneyLoss } from '../flights.ts';
import { abroadIn, tripOf, type Country } from '../journey.ts';
import { CASH, inRupees } from './places.ts';

const count = z.int().min(0).default(0);
const list = z.array(z.string()).default([]);
const counts = z.record(z.string(), z.int().min(0)).default({});

/** Everything that belongs to one trip and is forgotten with the next. */
const staySchema = z.object({
  /** The day he flew, so that a new trip starts with an empty page. */
  from: count,
  spent: z.number().min(0).default(0),
  spentToday: z.number().min(0).default(0),
  day: count,
  /** What he told himself he would spend a day. 0 until he has said it. */
  budget: count,
  nights: count,
  /** Places he has already stood in with an open mouth. */
  seen: list,
  /** What he did, by id, in the order he did it. */
  done: list,
  /** Days on which the whole plan was ticked. */
  plans: count,
  office: z.boolean().default(false),
  called: count,
});
export type Stay = z.infer<typeof staySchema>;

export const abroadSchema = z.object({
  /** How often he has said each word to somebody who needed it. A word he has only heard counts 0. */
  words: counts,
  /** 1: got it wrong once. 2: got it right since. */
  manners: counts,
  /** Chapters of their stories, and the minute of the last one. */
  heard: counts,
  heardAt: counts,
  /** Quiet things that only happen to people who stand still. */
  found: list,
  /** For the string over his window. */
  board: list,
  /** Postcards bought, and the day each one arrives; 0 once it has. */
  cards: list,
  posted: counts,
  /** What people over there have promised to write, by day. */
  mail: z.array(z.object({ day: z.int().min(0), from: z.string(), text: z.string() })).default([]),
  /** Small habits he brought home, and the day of the last one. */
  habits: list,
  habitOn: count,
  /** Evenings out with each woman who has flown with him, over all the journeys. */
  evenings: counts,
  stay: staySchema.default(() => staySchema.parse({})),
});
export type Abroad = z.infer<typeof abroadSchema>;

export const initialAbroad = (): Abroad => abroadSchema.parse({});

export const abroadOf = (state: SimState): Abroad => state.life.abroad;
export const patchAbroad = (state: SimState, change: Partial<Abroad>): SimState =>
  ({ ...state, life: { ...state.life, abroad: { ...abroadOf(state), ...change } } });

export const stayOf = (state: SimState): Stay => abroadOf(state).stay;
export const patchStay = (state: SimState, change: Partial<Stay>): SimState => patchAbroad(state, { stay: { ...stayOf(state), ...change } });

/** A clean page when a new trip begins, and a clean column when a new day does. */
export function openStay(state: SimState): SimState {
  const trip = tripOf(state);
  if (!trip || !abroadIn(state)) return state;
  const fresh = stayOf(state).from === trip.from ? state : patchStay(state, staySchema.parse({ from: trip.from, day: state.day }));
  return stayOf(fresh).day === state.day ? fresh : patchStay(fresh, { day: state.day, spentToday: 0 });
}

export const withOne = (all: readonly string[], one: string): string[] => all.includes(one) ? [...all] : [...all, one];

// --- Money ---

/** What a price there takes out of his account, with whatever the bank and the booth keep. */
export const cost = (state: SimState, country: Country, price: number): number => Math.round(inRupees(country, price) * moneyLoss(state));
export const canPay = (state: SimState, country: Country, price: number): boolean => state.balanceInr >= cost(state, country, price);

/** Pays in local money, and writes it down. */
export function pay(state: SimState, country: Country, price: number): SimState {
  const rupees = cost(state, country, price);
  if (!rupees) return state;
  const { spent, spentToday } = stayOf(state);
  return patchStay(money(state, -rupees), { spent: spent + rupees, spentToday: spentToday + rupees });
}

/** Three promises a person can make to himself at an airport. */
export const BUDGETS = [
  { id: 'thrift', name: 'Count every coin', share: 0.75, xp: 14 },
  { id: 'middle', name: 'Be reasonable', share: 1.15, xp: 7 },
  { id: 'once', name: 'I am only here once', share: 2.2, xp: 0 },
] as const;
export const budgetFor = (country: Country, share: number): number => Math.round(CASH[country].day * share / 100) * 100;

/** 0 to 1 and beyond: how much of what he allowed himself is gone, over all the days so far. */
export function budgetUsed(state: SimState): number {
  const { budget, spent, from } = stayOf(state);
  return budget ? spent / (budget * Math.max(1, state.day - from + 1)) : 0;
}

export const didHere = (state: SimState, id: string): boolean => stayOf(state).done.includes(id);
export const noteDone = (state: SimState, id: string): SimState => patchStay(state, { done: withOne(stayOf(state).done, id) });
