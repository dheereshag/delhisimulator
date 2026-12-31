import { dayOfYear, SEASONS, weekday, YEAR } from '../../calendar.ts';
import type { SimState } from '../../types.ts';

type When = Pick<SimState, 'day' | 'minuteOfDay'>;

const between = ({ minuteOfDay }: When, from: number, until: number): boolean => minuteOfDay >= from && minuteOfDay < until;

/** The weekly market fills the ground at Sweetwell on Wednesdays. */
export const MARKET = { day: 'Wed', from: 9 * 60, until: 20 * 60 } as const;
/** Traders arrive late, because being waited for lowers the price. */
export const RING = { from: 16 * 60, until: 20 * 60 } as const;
/** The state buys at one price, from a window, on any day. */
export const COUNTER = { from: 9 * 60, until: 14 * 60 } as const;
const FAIR = { days: 2, from: 11 * 60, until: 22 * 60 } as const;

export const marketDay = (day: number): boolean => weekday(day) === MARKET.day;
/** A fair on a Wednesday has the ground to itself. */
export const stallDay = (day: number): boolean => marketDay(day) && !fairDay(day);
export const marketOpen = (now: When): boolean => stallDay(now.day) && between(now, MARKET.from, MARKET.until);
export const ringOpen = (now: When): boolean => marketDay(now.day) && between(now, RING.from, RING.until);
export const counterOpen = (now: When): boolean => between(now, COUNTER.from, COUNTER.until);

/** Days left in this season after today. */
const seasonLeft = (day: number): number => (SEASONS.find(({ from }) => from > dayOfYear(day))?.from ?? YEAR + 1) - 1 - dayOfYear(day);
/** Each season is seen off with two days of noise. */
export const fairDay = (day: number): boolean => seasonLeft(day) < FAIR.days;
export const fairOpen = (now: When): boolean => fairDay(now.day) && between(now, FAIR.from, FAIR.until);
export const daysToFair = (day: number): number => Math.max(0, seasonLeft(day) - FAIR.days + 1);
