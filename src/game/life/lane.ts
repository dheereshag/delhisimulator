import { festivalOn, seasonOf } from '../calendar.ts';
import type { SimState } from '../types.ts';
import { dayRoll, puddles, rainOn, skyAt } from '../weather.ts';
import { applyEffects, type Effects } from './effects.ts';
import type { Gali } from './gali.ts';
import { patchLife } from './index.ts';

/** What the neighbours call him when he is not there. */
export const TIERS = [
  { at: 0, name: 'The new tenant', gives: 'Somewhere to sleep and an opinion about it' },
  { at: 20, name: 'Number 11', gives: 'A chalked space at the stand with your name on it' },
  { at: 45, name: 'One of ours', gives: 'Warnings before the trouble, a ladder, and half the trouble moved' },
  { at: 75, name: 'Family, unfortunately', gives: 'Everybody comes when you call' },
] as const;

export function tierOf(respect: number): 0 | 1 | 2 | 3 {
  return (TIERS.filter(({ at }) => respect >= at).length - 1) as 0 | 1 | 2 | 3;
}

const HOUSEHOLDS = 24;

/** Kanta's water list. Whoever is thought well of fills his bucket early, and nobody has ever admitted it. */
export function waterList({ life: { gali: { respect } } }: SimState): { place: number; of: number; name: string; next: typeof TIERS[number] | null } {
  const tier = tierOf(respect);
  return { place: HOUSEHOLDS - Math.floor(respect / 100 * (HOUSEHOLDS - 1)), of: HOUSEHOLDS, name: TIERS[tier].name, next: TIERS[tier + 1] ?? null };
}

const patch = (state: SimState, change: Partial<Gali>): SimState => patchLife(state, 'gali', change);

export function respectBy(state: SimState, points: number): SimState {
  const { respect } = state.life.gali;
  const next = Math.max(0, Math.min(100, respect + points));
  return next === respect ? state : patch(state, { respect: next });
}

export const didToday = (state: SimState, id: string): boolean => state.life.gali.did[id] === state.day;

/** Good news travels as far as the tap and back once a day. The better he is known, the less of it is news. */
const NEWS_A_DAY = [6, 5, 4, 3] as const;

/** How much more respect small things can still earn him today. */
export function goodwill({ day, life: { gali: { respect, talked } } }: SimState): number {
  return Math.max(0, NEWS_A_DAY[tierOf(respect)] - (talked.day === day ? talked.points : 0));
}

/** Counts once a day. The second bucket is carried for nothing, like everybody else's. */
export function kindness(state: SimState, id: string, points: number, effects: Effects = {}): SimState {
  if (didToday(state, id)) return state;
  const { did, talked } = state.life.gali;
  const earned = Math.min(points, goodwill(state));
  const today = { day: state.day, points: earned + (talked.day === state.day ? talked.points : 0) };
  return respectBy(applyEffects(patch(state, { did: { ...did, [id]: state.day }, talked: today }), effects), earned);
}

export const keeps = (state: SimState, thing: string): boolean => state.life.gali.kept.includes(thing);

export function keep(state: SimState, thing: string): SimState {
  return keeps(state, thing) ? state : patch(state, { kept: [...state.life.gali.kept, thing] });
}

// --- Water, in both of its problems ---

const WATER_HOURS = [[300, 450], [1020, 1080]] as const;

/** The tap runs from five to half past seven, and for one hour in the evening. */
export const waterOn = (minute: number): boolean => WATER_HOURS.some(([from, to]) => minute >= from && minute < to);

/** 0 is dry, 0.3 is over the shoes, 1 is over the knees. Only the monsoon goes past the shoes. */
export function floodAt(day: number, minute: number): number {
  const wet = puddles(day, minute);
  return seasonOf(day).id === 'monsoon' ? Math.max(0, (wet - 0.2) / 0.8) : wet * 0.25;
}

/** The council digs up the lane by the turning for a fortnight. It says one week on the board. */
export const digging = (day: number): boolean => day >= 24 && day <= 38;

// --- Mornings ---

export interface Outlook { day: number; sunday: boolean; flood: number; fog: number; stormed: boolean; wedding: boolean; digging: boolean; respect: number }

/** When most people find out what the lane is like today. */
const LEAVING = 460;

export function outlook(day: number, respect: number): Outlook {
  const at = LEAVING;
  return {
    day, respect, sunday: day % 7 === 0, flood: floodAt(day, at), fog: skyAt(day, at).fog, digging: digging(day),
    stormed: rainOn(day - 1).length > 0 && floodAt(day, at) < 0.3,
    // Weddings follow the season, and never a festival.
    wedding: ['winter', 'spring', 'smog'].includes(seasonOf(day).id) && !festivalOn(day),
  };
}

interface Rule {
  /** Whether this could happen today at all. */
  when?: (o: Outlook) => boolean;
  /** How much likelier than an ordinary one. */
  weight?: number;
}

const FLOODED = 0.45;
const FOGGY = 0.6;

/** Everything that has ever been in his way. What each one looks like is in systems/gali/mornings. */
export const MORNINGS = {
  gate: { when: ({ respect }) => respect < TIERS[1].at },
  facing: {}, locked: {}, tanker: { when: ({ day }) => seasonOf(day).id !== 'monsoon' }, pipe: { when: o => !o.digging },
  cricket: { weight: 2 }, drain: {}, tent: { when: o => o.wedding }, cook: { when: o => o.wedding }, cement: {},
  cow: {}, buffalo: {}, cylinder: { when: o => !o.sunday }, wires: { when: o => o.stormed, weight: 6 }, flood: { when: o => o.flood >= FLOODED, weight: 60 },
  sewer: { when: o => o.digging, weight: 4 }, handcart: { when: o => !o.digging }, sari: {}, pups: {}, cot: {}, school: { when: o => !o.sunday },
  ticket: {}, fog: { when: o => o.fog >= FOGGY, weight: 14 }, pump: {}, nothing: { weight: 0.6 },
} as const satisfies Record<string, Rule>;
export type MorningId = keyof typeof MORNINGS;
export const MORNING_IDS = Object.keys(MORNINGS) as MorningId[];

/** The first two mornings are his. After that, about four in six are not. */
const QUIET_DAYS = 2;
const BUSY_SHARE = 0.68;
const REST = 10;
const SALT = { any: 901, which: 902, eased: 903 } as const;

const LAND_ONLY = new Set<MorningId>(['flood']);

/** What could be in the way on this day, given what already has been lately. */
export function candidates(o: Outlook, seen: Readonly<Record<string, number>>): MorningId[] {
  if (o.flood >= FLOODED) return [...LAND_ONLY];
  return MORNING_IDS.filter(id => {
    const rule: Rule = MORNINGS[id];
    return (rule.when?.(o) ?? true) && (seen[id] === undefined || o.day - seen[id] >= REST);
  });
}

export function morningOn(o: Outlook, seen: Readonly<Record<string, number>>): MorningId | null {
  if (o.day <= QUIET_DAYS) return null;
  if (o.flood < FLOODED && dayRoll(o.day, SALT.any) >= BUSY_SHARE) return null;
  const found = candidates(o, seen);
  const weigh = (id: MorningId): number => (MORNINGS[id] as Rule).weight ?? 1;
  let left = dayRoll(o.day, SALT.which) * found.reduce((sum, id) => sum + weigh(id), 0);
  return found.find(id => (left -= weigh(id)) < 0) ?? found.at(-1) ?? null;
}

/** Nobody can move the weather for him, but most other things have wheels. */
export const STUBBORN: ReadonlySet<MorningId> = new Set<MorningId>(['flood', 'fog', 'nothing', 'ticket', 'sari', 'wires', 'sewer']);

/** Sets up the day, once. */
export function dawn(state: SimState): SimState {
  const { day, life: { gali } } = state;
  if (gali.today.day === day) return state;
  const morning = morningOn(outlook(day, gali.respect), gali.seen);
  const eased = morning !== null && gali.respect >= TIERS[2].at && !STUBBORN.has(morning) && dayRoll(day, SALT.eased) < 0.5;
  return patch(state, {
    today: { day, morning, state: morning === null ? 'done' : eased ? 'eased' : 'open' },
    seen: morning ? { ...gali.seen, [morning]: day } : gali.seen,
  });
}

/** One morning dealt with, however he managed it. Solving it well is worth more than solving it. */
export function settle(state: SimState, points: number, effects: Effects = {}): SimState {
  const { today, solved } = state.life.gali;
  if (today.state === 'done') return state;
  return respectBy(applyEffects(patch(state, { today: { ...today, state: 'done' }, solved: solved + 1 }), effects), points);
}

/** By late morning everything has been moved by somebody whose shop it was in front of. */
export const LATE = 690;
/** And before this nobody has put anything there yet. */
export const EARLY = 300;

export function clearLate(state: SimState): SimState {
  const { today } = state.life.gali;
  return today.state === 'open' && state.minuteOfDay >= LATE ? patch(state, { today: { ...today, state: 'done' } }) : state;
}

// --- Money between neighbours ---

export const SHUTTER = { amount: 2000, days: 21 } as const;

export function lend(state: SimState): SimState {
  if (state.life.gali.loan || state.balanceInr < SHUTTER.amount) return state;
  return respectBy(applyEffects(patch(state, { loan: { day: state.day, back: false } }), { cash: -SHUTTER.amount }), 8);
}

export function loanDue(state: SimState): boolean {
  const { loan } = state.life.gali;
  return !!loan && !loan.back && state.day - loan.day >= SHUTTER.days;
}

export function takeBack(state: SimState): SimState {
  if (!loanDue(state)) return state;
  return applyEffects(patch(state, { loan: { ...state.life.gali.loan!, back: true } }), { cash: SHUTTER.amount });
}

// --- Noise ---

/** Too early for anybody, or under the window of a nurse who has just come off nights. */
export function rudeHorn(minute: number, nearLeela: boolean): boolean {
  return minute < 480 || minute >= 1320 || (nearLeela && minute >= 540 && minute < 960);
}
