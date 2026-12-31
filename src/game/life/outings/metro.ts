import { festivalOn } from '../../calendar.ts';
import { isSunday } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { money } from '../effects.ts';
import { track } from '../stats.ts';
import { patchOutings, TRIPS, withItem, type TripId } from './places.ts';

/** Kilometres up to which each fare holds. */
const SLABS = [[2, 11], [5, 21], [12, 32], [21, 43], [32, 54], [Infinity, 64]] as const;

/** First and last train home, and the last one worth taking into town. */
export const FIRST_TRAIN = 5.5 * 60;
export const LAST_TRAIN = 23 * 60;
export const LAST_OUT = 21.5 * 60;

export const CARD_DEPOSIT = 50;
export const TOP_UPS = [100, 200] as const;

type When = Pick<SimState, 'day' | 'minuteOfDay'>;

/** Sundays and holidays are one slab cheaper, except for the shortest hop. */
export function fare(km: number, day: number): number {
  const slab = SLABS.findIndex(([limit]) => km <= limit);
  const cheaper = isSunday(day) || festivalOn(day) ? 1 : 0;
  return SLABS[slab > 1 ? slab - cheaper : slab][1];
}

const quiet = (minute: number): boolean => minute < 8 * 60 || (minute >= 12 * 60 && minute < 17 * 60) || minute >= 21 * 60;

/** With the smart card: a tenth off, and another tenth outside the crush. */
export function cardFare(km: number, { day, minuteOfDay }: When): number {
  const full = fare(km, day);
  return Math.round(full * 0.9 * (quiet(minuteOfDay) ? 0.9 : 1) * 10) / 10;
}

export const hasCard = ({ life: { outings } }: SimState): boolean => outings.carded || outings.metroCard > 0;

export const topUpCost = (state: SimState, amount: number): number => amount + (hasCard(state) ? 0 : CARD_DEPOSIT);

export function topUp(state: SimState, amount: number): SimState {
  const cost = topUpCost(state, amount);
  if (state.balanceInr < cost) return state;
  return patchOutings(money(state, -cost), { carded: true, metroCard: round(state.life.outings.metroCard + amount) });
}

const round = (amount: number): number => Math.round(amount * 10) / 10;

export type Ticket = 'card' | 'token';

/** What a journey to or from a place costs with each way of paying. */
export function prices(state: SimState, place: TripId): Record<Ticket, number> {
  const { km } = TRIPS[place];
  return { card: cardFare(km, state), token: fare(km, state.day) };
}

export function canPay(state: SimState, place: TripId, ticket: Ticket): boolean {
  const price = prices(state, place)[ticket];
  return ticket === 'card' ? hasCard(state) && state.life.outings.metroCard >= price : state.balanceInr >= price;
}

/** The cheaper of the two that he can pay for. */
export const bestTicket = (state: SimState, place: TripId): Ticket | null =>
  canPay(state, place, 'card') ? 'card' : canPay(state, place, 'token') ? 'token' : null;

export function pay(state: SimState, place: TripId, ticket: Ticket): SimState {
  const price = prices(state, place)[ticket];
  return ticket === 'card' ? patchOutings(state, { metroCard: round(state.life.outings.metroCard - price) }) : money(state, -price);
}

/** Runs all day, but nobody should be sold a ticket to a place they cannot come back from. */
export const trainsOut = (minute: number): boolean => minute >= FIRST_TRAIN && minute < LAST_OUT;
export const trainsBack = (minute: number): boolean => minute >= FIRST_TRAIN && minute < LAST_TRAIN;

/** Minutes until the last train home, or null outside the hours in which it matters. */
export const untilLast = (minute: number): number | null => minute >= LAST_TRAIN - 60 && minute < LAST_TRAIN ? Math.ceil(LAST_TRAIN - minute) : null;

export function arrive(state: SimState, place: TripId, friend: string | null): SimState {
  const { visited, rides } = state.life.outings;
  const next = patchOutings(state, {
    visited: withItem(visited, place), rides: rides + 1, trip: { place, friend, day: state.day, said: [] },
  });
  return track(next, 'trips');
}

export const goHome = (state: SimState): SimState => patchOutings(state, { trip: null, rides: state.life.outings.rides + 1 });

/** How full the coach is, 0 to 1. */
export function crush({ day, minuteOfDay }: When): number {
  const hour = minuteOfDay / 60;
  const rush = Math.max(1 - Math.abs(hour - 9) / 2, 1 - Math.abs(hour - 18.5) / 2.5, 0);
  return isSunday(day) ? 0.3 + rush * 0.3 : 0.25 + rush * 0.75;
}
