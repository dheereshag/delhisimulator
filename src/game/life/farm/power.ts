import type { SimState } from '../../types.ts';
import { dayRoll, powerCut } from '../../weather.ts';
import { applyEffects } from '../effects.ts';
import { farmOf, patchFarm } from '../farm.ts';
import { payRate } from '../rate.ts';
import type { Power } from './state.ts';

// The farm's own meter. Farms get their power at night, because by day the city needs it for lifts.

export const POWER_OFFICE = 'power:yellowfield';
/** The connection, what the lineman would like for hurrying, and how long he takes without it. */
export const LINE = { fee: 500, tea: 200, days: 4 } as const;
export const TARIFF = { unit: 6, fixed: 40, every: 14, due: 7, grace: 7, late: 0.1, leastLate: 50, reconnect: 250 } as const;
/** Water that one unit lifts out of the ground. */
export const LITRES_PER_UNIT = 50;

const NIGHT = { from: 22 * 60, until: 6 * 60 } as const;
const NOON = { from: 11 * 60, until: 14 * 60 } as const;

export const powerOf = (state: SimState): Power => farmOf(state).power;
export const patchPower = (state: SimState, change: Partial<Power>): SimState => patchFarm(state, { power: { ...powerOf(state), ...change } });

/** Every second week the farms get three hours at noon as well. */
export const noonWeek = (day: number): boolean => Math.floor((day - 1) / 7) % 2 === 1;
export const feederHours = (day: number): string => noonWeek(day) ? '10 PM to 6 AM, and 11 AM to 2 PM this week' : '10 PM to 6 AM';
const onRota = (day: number, minute: number): boolean => minute >= NIGHT.from || minute < NIGHT.until || (noonWeek(day) && minute >= NOON.from && minute < NOON.until);

/** The transformer has burnt out, for everybody. */
export const dark = (state: SimState): boolean => state.day < powerOf(state).darkUntil;
/** There is something in the wire at this minute. */
export const live = (state: SimState): boolean => !dark(state) && onRota(state.day, state.minuteOfDay) && !powerCut(state.day, state.minuteOfDay);
/** On some nights the bulbs are orange and the motors hum without turning. */
export const weak = (day: number): boolean => dayRoll(day, 760) < 0.2;

export type Supply = 'none' | 'meter' | 'hook';
export function supplyOf(state: SimState): Supply {
  const { hookedOn, joinedOn, cut } = powerOf(state);
  if (hookedOn) return 'hook';
  return joinedOn && state.day >= joinedOn && !cut ? 'meter' : 'none';
}

// --- Getting it ---

export const canJoin = (state: SimState): boolean => !powerOf(state).joinedOn && !powerOf(state).bill;
const join = (state: SimState, days: number): SimState => patchPower(applyEffects(state, { cash: -LINE.fee }), { joinedOn: state.day + days, billedOn: state.day + days });
export const applyForLine = (state: SimState): SimState => !canJoin(state) || state.balanceInr < LINE.fee ? state : join(state, LINE.days);
export function hurryLine(state: SimState): SimState {
  if (!canJoin(state)) return state;
  const paid = payRate(state, POWER_OFFICE, LINE.tea);
  return paid === state || paid.balanceInr < LINE.fee ? state : join(paid, 1);
}

// --- Paying for it ---

export const unbilled = (state: SimState): number => powerOf(state).units - powerOf(state).billed;
export const billNow = (state: SimState): number => Math.round(TARIFF.fixed + unbilled(state) * TARIFF.unit);
/** What opens the line again, or keeps it open. */
export const owing = (state: SimState): number => (powerOf(state).bill?.amount ?? 0) + (powerOf(state).cut ? TARIFF.reconnect : 0);

export function payFarmBill(state: SimState): SimState {
  const { bill, paid } = powerOf(state);
  if (!bill || state.balanceInr < owing(state)) return state;
  return patchPower(applyEffects(state, { cash: -owing(state) }), { bill: null, cut: false, paid: paid + Number(!bill.late) });
}

/** Adds to what he owes. A new bill never hides an old one. */
export function owe(state: SimState, amount: number, units = 0): SimState {
  const { bill } = powerOf(state);
  return patchPower(state, { bill: bill ? { ...bill, amount: bill.amount + amount, units: bill.units + units } : { amount, units, dueOn: state.day + TARIFF.due, late: false } });
}

function reminded(state: SimState): SimState {
  const { bill, cut } = powerOf(state);
  if (!bill || state.day <= bill.dueOn) return state;
  if (!bill.late) return patchPower(state, { bill: { ...bill, late: true, amount: bill.amount + Math.max(TARIFF.leastLate, Math.round(bill.amount * TARIFF.late)) } });
  return cut || state.day <= bill.dueOn + TARIFF.grace ? state : patchPower(state, { cut: true });
}

/** A bill every fortnight, a late fee after a week, and after two a man with a ladder. */
export function billOvernight(state: SimState): SimState {
  const now = reminded(state);
  const { joinedOn, billedOn, units, cut } = powerOf(now);
  if (!joinedOn || cut || now.day - billedOn < TARIFF.every) return now;
  return patchPower(owe(now, billNow(now), unbilled(now)), { billed: units, billedOn: now.day });
}
