import { absoluteMinute } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { applyEffects, money } from '../effects.ts';
import type { Gig, Job } from '../gig.ts';
import { patchLife } from '../index.ts';
import { raise } from '../missions/raise.ts';
import { changeNeeds, effort } from '../needs.ts';
import { gain, mastery } from '../skills.ts';
import { stat, track } from '../stats.ts';
import { dayRoll } from '../../weather.ts';
import { condition, minutesLeft, TIERS } from './orders.ts';
import { GUESTS, REFUND, type Guest } from './guests.ts';
import { PASSENGERS, isPassenger } from './passengers.ts';
import { isRegular, REGULARS, type Beat, type Regular } from './regulars.ts';

export const BONUS = { every: 4, rupees: 40, streak: 5, streakRupees: 15 } as const;
/** Energy for one order. About four fit into an evening after work, and ten into a free day. */
const EFFORT = 6;
/** Minutes to enjoy it before the phone buzzes again. Zaldi shares the work around, so they get longer through the day. */
const BREATHER = { first: 4, more: 3, most: 45 } as const;
/** Weight of the latest delivery in the rating. */
const RECENT = 0.12;
/** One-off customers remembered before one of them may order again. */
const MEMORY = 14;
export const FRESH = 85;
export const RUINED = 45;

// --- Who is at the door ---

export type MoodId = 'sunny' | 'playful' | 'rushed' | 'low';

/** How a joke goes down, and how much a kind word counts. */
export const MOODS: Record<MoodId, { label: string; cheeky: number; warm: number }> = {
  sunny: { label: 'In a good mood', cheeky: 0.05, warm: 1 },
  playful: { label: 'Up for a joke', cheeky: 0.3, warm: 0.9 },
  rushed: { label: 'In a hurry', cheeky: -0.15, warm: 0.9 },
  low: { label: 'Having a hard day', cheeky: -0.25, warm: 1.5 },
};

export function moodAt(job: Job): MoodId {
  const roll = dayRoll(job.id, 61);
  return roll < 0.4 ? 'sunny' : roll < 0.65 ? 'playful' : roll < 0.85 ? 'rushed' : 'low';
}

export interface Person { name: string; tip: number; flat: string }

const SHRUGS = ['Hm. Was that a joke? I’ll think about it later.', 'I’ll laugh once I’ve eaten.', 'Heh. … What?'];

export function personOf(job: Job): Person {
  if (isRegular(job.who)) return REGULARS[job.who];
  if (isPassenger(job.who)) return { ...PASSENGERS[job.who], flat: '' };
  const guest: Guest = GUESTS[Number(job.who.replace('guest-', ''))] ?? GUESTS[0];
  return { ...guest, flat: SHRUGS[job.id % SHRUGS.length] };
}

/** The scene waiting at the door, and whether it is the last of somebody's story. */
export function sceneFor(state: SimState, job: Job): { beat: Beat; last: boolean } {
  if (!isRegular(job.who)) return { beat: GUESTS[Number(job.who.replace('guest-', ''))] ?? GUESTS[0], last: false };
  const { beats, after }: Regular = REGULARS[job.who];
  const times = state.life.gig.met[job.who]?.times ?? 0;
  if (times < beats.length) return { beat: beats[times], last: times === beats.length - 1 };
  return { beat: after[(times - beats.length) % after.length], last: false };
}

/** Too late or too broken for small talk. */
export function wentBadly(state: SimState, job: Job): 'late' | 'broken' | null {
  if (condition(state, job) < RUINED) return 'broken';
  return minutesLeft(state, job) < -job.minutes / 4 ? 'late' : null;
}

export function cheekyChance(state: SimState, job: Job): number {
  return Math.max(0.1, Math.min(0.95, 0.45 + 0.4 * mastery(state, 'charm') + MOODS[moodAt(job)].cheeky));
}

// --- What it was worth ---

export type Manner = 'warm' | 'cheeky' | 'flat' | 'refund' | 'left';

const MANNERS: Record<Manner, { tip: number; stars: number; charm: number }> = {
  warm: { tip: 0.8, stars: 0.2, charm: 4 },
  cheeky: { tip: 1.3, stars: 0.4, charm: 8 },
  flat: { tip: 0.5, stars: -0.3, charm: 3 },
  refund: { tip: 0, stars: 1, charm: 4 },
  left: { tip: 0, stars: 0, charm: 0 },
};

export interface Result {
  fare: number;
  tip: number;
  /** Every fourth order of the day, and every fifth good one in a row. */
  bonus: number;
  stars: number;
  condition: number;
  /** Minutes to spare; negative when late. */
  spare: number;
  perfect: boolean;
  streak: number;
  records: ('day' | 'week' | 'streak')[];
  /** The tier he has just reached. */
  promoted: number | null;
}

/** One to five. Lateness and damage take away, and a joke that lands gives one of them back. */
export function starsFor(spare: number, minutes: number, quality: number, manner: Manner): number {
  const late = spare >= 0 ? 0 : spare > -minutes / 4 ? 1 : 2;
  const damage = quality >= FRESH ? 0 : quality >= 65 ? 0.8 : quality >= RUINED ? 2 : 3;
  return Math.max(1, Math.min(5, Math.round(5 - late - damage + MANNERS[manner].stars)));
}

export function tipFor(state: SimState, job: Job, manner: Manner): number {
  const spare = minutesLeft(state, job);
  const quality = condition(state, job) / 100;
  const warmth = manner === 'warm' ? MOODS[moodAt(job)].warm : 1;
  // Quick is worth something too, but never as much as a dent takes away.
  const good = quality ** 1.5 * (spare >= 0 ? 1 + 0.5 * Math.min(0.5, spare / job.minutes) : 0.35);
  const tip = personOf(job).tip * good * MANNERS[manner].tip * warmth * job.tipBoost * (1 + 0.5 * mastery(state, 'charm'));
  return Math.round(Math.min(90, tip));
}

/** Late or broken still pays, only less. */
function fareShare(spare: number, quality: number): number {
  return (spare >= 0 ? 1 : 0.85) * (quality >= RUINED ? 1 : 0.75);
}

export const weekOf = (day: number): number => Math.floor((day - 1) / 7);

/** Clears yesterday's and last week's counters. */
export function today(gig: Gig, day: number): Gig {
  const fresh = gig.earnedOn === day ? gig : { ...gig, earnedOn: day, earnedToday: 0, doneToday: 0 };
  return fresh.week.id === weekOf(day) ? fresh : { ...fresh, week: { id: weekOf(day), earned: 0, done: 0 } };
}

/** Promotion needs both work and stars. A bad week only costs a tier when the rating has clearly gone. */
export function tierAfter(tier: number, deliveries: number, rating: number): number {
  const next: typeof TIERS[number] | undefined = TIERS[tier + 1];
  if (next && deliveries >= next.deliveries && rating >= next.rating) return tier + 1;
  return tier > 0 && rating < TIERS[tier].rating - 0.35 ? tier - 1 : tier;
}

function score(gig: Gig, deliveries: number, result: Pick<Result, 'fare' | 'tip' | 'stars' | 'spare'>): { gig: Gig; bonus: number; records: Result['records'] } {
  const doneToday = gig.doneToday + 1;
  const streak = result.stars >= 4 ? gig.streak + 1 : 0;
  const bonus = (doneToday % BONUS.every ? 0 : BONUS.rupees) + (streak && streak % BONUS.streak === 0 ? BONUS.streakRupees : 0);
  const total = result.fare + result.tip + bonus;
  const earnedToday = gig.earnedToday + total;
  const week = { ...gig.week, earned: gig.week.earned + total, done: gig.week.done + 1 };
  const rating = Math.round((gig.rating * (1 - RECENT) + result.stars * RECENT) * 1000) / 1000;
  const { best } = gig;
  const records: Result['records'] = [];
  // The first good day is not a record, and neither is every order after one.
  if (best.day && gig.earnedToday < best.day && earnedToday > best.day) records.push('day');
  if (best.week && gig.week.earned < best.week && week.earned > best.week) records.push('week');
  if (streak > best.streak && streak % BONUS.streak === 0) records.push('streak');
  return {
    bonus, records,
    gig: {
      ...gig, doneToday, streak, rating, earnedToday, week, tier: tierAfter(gig.tier, deliveries, rating),
      best: { day: Math.max(best.day, earnedToday), week: Math.max(best.week, week.earned), streak: Math.max(best.streak, streak), spare: Math.max(best.spare, result.spare > 100 ? 0 : result.spare) },
    },
  };
}

function meet({ met, recent }: Gig, who: string, day: number, moved: boolean): Pick<Gig, 'met' | 'recent'> {
  if (who.startsWith('guest-')) return { met, recent: [...recent, who].slice(-MEMORY) };
  return { met: { ...met, [who]: { times: (met[who]?.times ?? 0) + Number(moved), day } }, recent };
}

/** The last scene comes with something to keep. */
function present(state: SimState, job: Job): SimState {
  if (!isRegular(job.who)) return state;
  const { gift }: Regular = REGULARS[job.who];
  const { keepsakes } = state.life.gig;
  return applyEffects(patchLife(state, 'gig', { keepsakes: [...keepsakes, gift.id] }), gift.effects);
}

function payOut(state: SimState, job: Job, result: Result): SimState {
  const ride = job.kind === 'ride';
  let next = money(state, result.fare + result.tip + result.bonus);
  next = track(next, ride ? 'rides' : 'deliveries');
  if (result.tip) next = track(next, 'tips', result.tip);
  if (result.perfect) next = track(next, 'perfectDeliveries');
  next = gain(next, job.kind === 'walk' ? 'fitness' : 'riding', 6 + job.px / 250 + (result.perfect ? 4 : 0));
  return changeNeeds(next, { energy: -effort(next, EFFORT), fun: result.perfect ? 3 : 1 });
}

/** Hands it over, or sets him down: money, stars, streak, story and everything else that follows. */
export function finish(state: SimState, id: number, manner: Manner): { state: SimState; result: Result } | null {
  const job = state.life.gig.bag.find(one => one.id === id);
  if (!job) return null;
  const ride = job.kind === 'ride';
  const spare = minutesLeft(state, job);
  const quality = condition(state, job);
  const badly = wentBadly(state, job);
  const { last } = ride ? { last: false } : sceneFor(state, job);
  const stars = starsFor(spare, job.minutes, quality, manner);
  const perfect = spare >= 0 && quality >= FRESH && stars === 5 && manner !== 'left';
  const fare = Math.max(20, Math.round(job.fare * fareShare(spare, quality)) + job.extra + raise(state) - (manner === 'refund' ? REFUND : 0));
  const base = { fare, tip: tipFor(state, job, manner), stars, condition: quality, spare, perfect };
  const deliveries = stat(state, 'deliveries') + stat(state, 'rides') + 1;
  const { gig, bonus, records } = score(today(state.life.gig, state.day), deliveries, base);
  const result: Result = { ...base, bonus, records, streak: gig.streak, promoted: gig.tier > state.life.gig.tier ? gig.tier : null };
  // A story only moves on when he can stay for it.
  const known = meet(gig, job.who, state.day, !badly && manner !== 'left');
  const lull = Math.min(BREATHER.most, BREATHER.first + BREATHER.more * (gig.doneToday - 1));
  const nextAt = Math.max(gig.nextAt, absoluteMinute(state) + lull);
  let next = patchLife(state, 'gig', { ...gig, ...known, nextAt, bag: gig.bag.filter(one => one.id !== id) });
  next = gain(payOut(next, job, result), 'charm', MANNERS[manner].charm);
  if (next.life.gig.keepsakes.includes('kit')) next = applyEffects(next, { hp: 2 });
  return { state: last && !badly && manner !== 'left' ? present(next, job) : next, result };
}

/** Closed by support: half the fare, no stars either way. */
export function closeHalf(state: SimState, id: number): { state: SimState; paid: number } {
  const job = state.life.gig.bag.find(one => one.id === id);
  if (!job) return { state, paid: 0 };
  const paid = Math.round(job.fare / 2);
  const gig = today(state.life.gig, state.day);
  const bag = gig.bag.filter(one => one.id !== id);
  return { paid, state: money(patchLife(state, 'gig', { ...gig, bag, earnedToday: gig.earnedToday + paid }), paid) };
}

/** Giving up on an order he accepted. Stars, streak and ten quiet minutes. */
export function abandon(state: SimState, id: number, now: number): SimState {
  const { gig } = state.life;
  if (!gig.bag.some(one => one.id === id)) return state;
  return patchLife(state, 'gig', {
    bag: gig.bag.filter(one => one.id !== id), streak: 0, nextAt: now + 12,
    rating: Math.max(1, Math.round((gig.rating * (1 - RECENT) + 2 * RECENT) * 1000) / 1000),
  });
}
