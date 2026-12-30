import { weekday } from '../../calendar.ts';
import type { HouseId, PlanId } from '../gym.ts';

export interface House {
  name: string;
  /** Minutes of the day it is open, or null for always. */
  hours: readonly (readonly [from: number, to: number])[] | null;
  /** How much of a good session arrives. A better machine is not a better person. */
  gain: number;
  joining: number;
  card: number;
  prices: Record<PlanId, number>;
  /** An hour with a trainer, or 0 where he shouts at everybody for nothing. */
  coach: number;
  freeze: { price: number; days: number; times: number };
}

export const HOUSES: Record<HouseId, House> = {
  popular: {
    name: 'Popular Welding Works', hours: [[360, 660], [1020, 1320]], gain: 1, joining: 0, card: 0,
    prices: { day: 50, month: 250, quarter: 450, year: 1500 }, coach: 0, freeze: { price: 0, days: 7, times: 9 },
  },
  fittown: {
    name: 'FitTown', hours: [[360, 1320]], gain: 1.06, joining: 300, card: 0,
    prices: { day: 150, month: 600, quarter: 1100, year: 3600 }, coach: 250, freeze: { price: 100, days: 7, times: 2 },
  },
  twentyfour: {
    name: 'TwentyFour', hours: null, gain: 1.1, joining: 999, card: 250,
    prices: { day: 400, month: 1300, quarter: 2500, year: 7200 }, coach: 450, freeze: { price: 250, days: 7, times: 2 },
  },
};

/** A year here is eight weeks, so a month is one of them. */
export const PLANS: Record<PlanId, { label: string; days: number }> = {
  day: { label: 'Day pass', days: 1 }, month: { label: 'Month', days: 7 }, quarter: { label: 'Quarter', days: 14 }, year: { label: 'Year', days: 56 },
};
export const planLabel = (plan: PlanId): string => plan === 'day' ? PLANS.day.label : `${PLANS[plan].label} · ${PLANS[plan].days} days`;

const within = (minute: number, from: number, to: number): boolean => minute >= from && minute < to;

export const isOpen = (house: HouseId, minute: number): boolean => HOUSES[house].hours?.some(([from, to]) => within(minute, from, to)) ?? true;

/** Three hours every afternoon in which FitTown belongs to its women members. */
export const WOMENS_HOURS = [840, 1020] as const;
export const womensHours = (house: HouseId, minute: number): boolean => house === 'fittown' && within(minute, ...WOMENS_HOURS);

/** When there is somebody behind the desk at TwentyFour who can take a form. */
export const deskOpen = (day: number, minute: number): boolean => within(minute, 660, 960) && !['Sat', 'Sun'].includes(weekday(day));

// --- What it says in the contract ---

export type ClauseId = 'renews' | 'card' | 'freeze' | 'towel' | 'coach' | 'leaving' | 'refund' | 'mirror';
export interface Clause { id: ClauseId; no: number; text: string; /** He can have it crossed out before he signs. */ strike?: string }

/** The traps are all here, in full sentences. Nobody has ever read them. */
export const CLAUSES: readonly Clause[] = [
  { id: 'renews', no: 4, text: 'Membership renews itself on the last day, at the price of the day, unless the member objects seven days before.', strike: 'Cross it out' },
  { id: 'card', no: 6, text: 'The door card costs ₹250. It is returned on return of the card, in the box it came in. It does not come in a box.' },
  { id: 'freeze', no: 9, text: 'A member may freeze for seven days, twice, for ₹250 and a letter from a doctor. The freezer is not a guarantee of anything.' },
  { id: 'towel', no: 11, text: 'A towel is included. A towel that leaves the building has been bought, for ₹180.', strike: 'Cross it out' },
  { id: 'coach', no: 14, text: 'Hours with a trainer expire at midnight, including the hours that were bought at a quarter to.' },
  { id: 'leaving', no: 18, text: 'A member may leave by telephone, and then in person, between 11 and 4, Monday to Friday, within three days of the telephone.' },
  { id: 'refund', no: 19, text: 'Seventy percent of the unused days is paid back to members who can show this clause. Others are offered forty.' },
  { id: 'mirror', no: 22, text: 'The member agrees to be in the background of other members’ photographs.' },
];

// --- What it says on the walls of FitTown ---

export interface Offer { id: string; big: string; small: string; /** What the starburst says once it has been peeled off. */ truth: string }

export const OFFERS: readonly Offer[] = [
  { id: 'today', big: 'Joining free!', small: 'Only today', truth: 'Only today since 2019. The sun has bleached the date.' },
  { id: 'guarantee', big: '30 day body', small: 'Results guaranteed', truth: 'Under it: “Results not typical. Photographs not of members.”' },
  { id: 'machines', big: '100+ machines', small: 'Fully imported', truth: 'Eleven machines. They have counted the plates, one at a time.' },
];

/** Taken off the price for every lie he can hold up at the desk. */
export const PER_LIE = 0.05;
