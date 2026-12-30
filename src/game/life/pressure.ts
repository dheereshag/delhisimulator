import { rupees } from '../format.ts';
import { absoluteMinute, daysLate, payRent, rentOwed } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { money } from './effects.ts';
import { certificatePrice, certify, currentOwned, insure, missingPaper, premium } from './garage.ts';
import { patchLife } from './index.ts';
import { arrears, payArrears } from './loans.ts';
import type { Pressure, Slip } from './missions/slips.ts';
import { points, workOff } from './office/standing.ts';
import { earn, tierIn, type District } from './respect.ts';
import { tenancy } from './property/tenancy.ts';

/**
 * Trouble, in file slips from zero to five. Nobody is after him for anything that is not written down somewhere else:
 * the rent, the bank, the boss, the papers of what he drives, and what he promised in a mission.
 */
export { initialPressure, pressureSchema, type Pressure, type Slip } from './missions/slips.ts';

export const MOST = 5;
/** The first two days are for finding the toilet. */
export const GENTLE_DAYS = 2;
const DAY = 1440;
const GROWS = 2 * DAY;
/** One matter alone never fills the file. */
const MOST_EACH = 3;
/** What each settlement costs in minutes. */
export const TIME = { call: 5, talk: 10, counter: 30 } as const;
/** Added to a sum by whoever had to walk for it. */
export const SHOE_LEATHER = 100;
/** Quiet days after an evening with all of them. */
export const PEACE = { all: 2, planned: 7 } as const;
const NOTICED = 25;
/** Points that half an honest hour with the boss takes off the file. */
const GOODWILL = 6;

export type Pursuer = 'aunty' | 'bank' | 'boss' | 'police' | 'friend';

/** One thing somebody wants from him. */
export interface Claim {
  id: string;
  who: string;
  look: Pursuer;
  /** As in "about the rent". */
  about: string;
  /** What would settle it here and now, or null when money is not the point. */
  sum: number | null;
  district: District;
  settle: (state: SimState) => SimState;
}

export const pressureOf = ({ life: { pressure } }: SimState): Pressure => pressure;
const patch = (state: SimState, change: Partial<Pressure>): SimState => patchLife(state, 'pressure', change);

function rent(state: SimState): Claim[] {
  if (!daysLate(state)) return [];
  const { payTo, word } = tenancy(state);
  return [{ id: 'rent', who: payTo, look: 'aunty', about: `the ${word.toLowerCase()}`, sum: rentOwed(state), district: 'lane', settle: payRent }];
}

const loans = ({ life: { loans: { active } } }: SimState): Claim[] => active.filter(({ late, auctionDay }) => late > 0 && auctionDay === null).map(loan => ({
  id: `loan:${loan.id}`, who: 'Mr. Soni from the bank', look: 'bank', about: `the ${loan.label}`, sum: arrears(loan), district: 'market', settle: state => payArrears(state, loan.id),
}));

function boss(state: SimState): Claim[] {
  if (!state.career.company || points(state) < NOTICED) return [];
  return [{ id: 'boss', who: 'Your boss', look: 'boss', about: 'your file', sum: null, district: 'offices', settle: next => workOff(next, GOODWILL) }];
}

function papers(state: SimState): Claim[] {
  const one = currentOwned(state);
  const missing = missingPaper(state, one);
  if (!missing) return [];
  const [sum, settle, name] = missing === 'insurance' ? [premium(one), insure, 'insurance'] as const : [certificatePrice(one), certify, 'smoke certificate'] as const;
  return [{ id: `paper:${missing}`, who: 'Constable Yadav', look: 'police', about: `the ${name}`, sum, district: 'permit', settle: next => settle(next, one.key) }];
}

const promises = ({ life: { pressure } }: SimState): Claim[] => pressure.promises.map(({ id, to, about }) => ({
  id: `promise:${id}`, who: to, look: 'friend', about, sum: null, district: 'market', settle: next => keepPromise(next, id),
}));

/** Everything that somebody could rightly be after him for today, as it stands in everybody's books. */
export const claims = (state: SimState): Claim[] => state.day <= GENTLE_DAYS ? [] : [...rent(state), ...loans(state), ...boss(state), ...papers(state), ...promises(state)];

const awake = (state: SimState, { quiet }: Slip): boolean => absoluteMinute(state) >= quiet;

/** What is live now, most pressing first. */
export function pressing(state: SimState): Array<Claim & { slips: number }> {
  const { slips } = pressureOf(state);
  return claims(state).flatMap(claim => {
    const slip = slips[claim.id];
    return slip && awake(state, slip) ? [{ ...claim, slips: slip.slips }] : [];
  }).sort((a, b) => b.slips - a.slips);
}

export const trouble = (state: SimState): number => Math.min(MOST, pressing(state).reduce((sum, { slips }) => sum + slips, 0));

/** Brings the file up to date: new matters get a slip, settled ones go, and what is left alone grows. */
export function refresh(state: SimState): SimState {
  const now = absoluteMinute(state);
  const before = pressureOf(state).slips;
  const open = claims(state);
  let changed = Object.keys(before).length !== open.length;
  const slips = Object.fromEntries(open.map(claim => {
    const slip = before[claim.id];
    if (slip && (now < slip.grows || slip.slips >= MOST_EACH)) return [claim.id, slip];
    changed = true;
    const patience = claim.look === 'boss' && tierIn(state, 'offices') >= 3 ? GROWS + DAY : GROWS;
    return [claim.id, slip ? { ...slip, slips: slip.slips + 1, grows: now + patience } : { slips: 1, grows: now + patience, quiet: 0, rung: 0, missed: 0, rangOn: 0 }];
  }));
  return changed ? patch(state, { slips }) : state;
}

const touch = (state: SimState, id: string, change: Partial<Slip>): SimState => {
  const { slips } = pressureOf(state);
  return slips[id] ? patch(state, { slips: { ...slips, [id]: { ...slips[id], ...change } } }) : state;
};

/** Pays or does what was asked. Never more than he has. */
export function settleClaim(state: SimState, id: string, extra = 0): SimState {
  const claim = claims(state).find(one => one.id === id);
  if (!claim || state.balanceInr < (claim.sum ?? 0) + extra) return state;
  const settled = refresh(claim.settle(money(state, -extra)));
  // The boss is satisfied for a day, not for good.
  return pressureOf(settled).slips[id] ? touch(settled, id, { slips: 1, missed: 0, quiet: absoluteMinute(state) + DAY }) : settled;
}

/** One telephone call. The first "tomorrow" is traffic. The second is a character trait. */
export function ring(state: SimState, id: string): SimState {
  const claim = claims(state).find(one => one.id === id);
  const slip = pressureOf(state).slips[id];
  if (!claim || !slip) return state;
  const next = touch(state, id, { quiet: absoluteMinute(state) + DAY, rung: slip.rung + 1, missed: 0 });
  return slip.rung ? earn(next, claim.district, -3) : next;
}

/** They have looked for him long enough. One slip goes back into the drawer until tomorrow. */
export function shakeOff(state: SimState): SimState {
  const [first] = pressing(state);
  if (!first || trouble(state) >= 4) return state;
  return touch(state, first.id, { quiet: absoluteMinute(state) + DAY, slips: Math.max(1, first.slips - 1) });
}

// --- Things he said he would do ---

export function promise(state: SimState, id: string, to: string, about: string): SimState {
  const { promises: all } = pressureOf(state);
  return all.some(one => one.id === id) ? state : refresh(patch(state, { promises: [...all, { id, to, about }] }));
}

export function keepPromise(state: SimState, id: string): SimState {
  const { promises: all } = pressureOf(state);
  return all.some(one => one.id === id) ? refresh(patch(state, { promises: all.filter(one => one.id !== id) })) : state;
}

// --- The boot, at four ---

/** Something of his stops until he has stood in front of a counter. */
export const clamp = (state: SimState): SimState => trouble(state) >= 4 && !pressureOf(state).clamped ? patch(state, { clamped: true }) : state;

/** One visit clears two slips and the boot. */
export function counter(state: SimState): SimState {
  const now = absoluteMinute(state);
  const freed = pressing(state).slice(0, 2).reduce((next, { id, slips }) => touch(next, id, slips > 1 ? { slips: slips - 1 } : { quiet: now + DAY }), state);
  return patch(freed, { clamped: false });
}
export const counterMinutes = (state: SimState): number => tierIn(state, 'permit') >= 2 ? TIME.counter / 2 : TIME.counter;

// --- The Reckoning, at five ---

export const RECKONING = { from: 20 * 60, to: 23 * 60 } as const;
export const reckoningDue = (state: SimState): boolean => trouble(state) >= MOST && pressureOf(state).reckonedOn !== state.day;

/** Everybody has said it to his face. Those he persuaded wait a week, and nobody rings for two days. */
export function reckoned(state: SimState, agreed: readonly string[]): SimState {
  const now = absoluteMinute(state);
  const slips = Object.fromEntries(Object.entries(pressureOf(state).slips).map(([id, slip]) => {
    const days = agreed.includes(id) ? PEACE.planned : PEACE.all;
    return [id, { ...slip, slips: 1, rung: 0, missed: 0, quiet: now + days * DAY, grows: now + (days + 2) * DAY }];
  }));
  return patch(state, { slips, clamped: false, reckonedOn: state.day });
}

/** For the phone and the corner of the screen. */
export const describe = ({ who, about, sum }: Claim): string => `${who}, about ${about}${sum === null ? '' : ` · ${rupees(sum)}`}`;

export const chased = (state: SimState): SimState => patch(state, { chasedOn: state.day });

// --- They ring him ---

/** Minutes between two calls, and the hours in which people are allowed to ring about money. */
const RINGS = { every: 90, from: 9 * 60, to: 21 * 60 } as const;

/** Whoever would ring now. Nobody does it twice in a day, and whoever is too late in the queue tries again tomorrow. */
export function ringing(state: SimState): Claim | null {
  const { slips, buzzedAt } = pressureOf(state);
  if (state.minuteOfDay < RINGS.from || state.minuteOfDay >= RINGS.to || absoluteMinute(state) - buzzedAt < RINGS.every) return null;
  const rang = claims(state).filter(({ id }) => slips[id]?.rangOn === state.day).map(({ who }) => who);
  return pressing(state).find(({ who }) => !rang.includes(who)) ?? null;
}

/** It rang, and he did not hear it. It is counted, and nothing else comes of it. */
export function missCall(state: SimState, id: string): SimState {
  const missed = (pressureOf(state).slips[id]?.missed ?? 0) + 1;
  return patch(touch(state, id, { missed, rangOn: state.day }), { buzzedAt: absoluteMinute(state) });
}
export const missedFrom = (state: SimState, id: string): number => pressureOf(state).slips[id]?.missed ?? 0;
