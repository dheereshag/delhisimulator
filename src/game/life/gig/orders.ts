import { festivalOn } from '../../calendar.ts';
import { inCar } from '../garage.ts';
import { absoluteMinute, keyWithheld, pushDestination } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { dayRoll, outdoorAqi, raining, temperatureAt } from '../../weather.ts';
import { owns, perk } from '../flat.ts';
import type { Gig, Job, Offer } from '../gig.ts';
import { patchLife } from '../index.ts';
import { mastery } from '../skills.ts';
import { stat } from '../stats.ts';
import { DISHES, DROPS, KITCHENS, openAt, type Dish, type DishId, type Drop, type DropId, type Kitchen, type KitchenId } from './goods.ts';
import { GUESTS } from './guests.ts';
import { PASSENGERS, type Passenger, type PassengerId } from './passengers.ts';
import { REGULARS, type Regular, type RegularId } from './regulars.ts';
import { PACE, roadDistance, type Point } from './roads.ts';
import { possibleTroubles } from './trouble.ts';

/** Deliveries before strangers trust him with themselves. */
export const RIDES_AFTER = 5;

export const TIERS = [
  { name: 'Bronze', deliveries: 0, rating: 0, fare: 1, slots: 2, perk: 'Two offers at a time', color: '#b9773f' },
  { name: 'Silver', deliveries: 8, rating: 4.1, fare: 1.03, slots: 3, perk: 'Three offers at a time', color: '#aebccb' },
  { name: 'Gold', deliveries: 25, rating: 4.3, fare: 1.06, slots: 3, perk: 'The Zaldi jacket. Fares +6%', color: '#f0c04a' },
  { name: 'Platinum', deliveries: 60, rating: 4.5, fare: 1.08, slots: 3, perk: 'One more order in the bag. Surge pays more', color: '#7fd6d0' },
  { name: 'Legend', deliveries: 120, rating: 4.7, fare: 1.12, slots: 4, perk: 'Four offers, and fares +12%', color: '#e985a3' },
] as const;

export const FARE = { base: 31, walkBase: 24, rideBase: 29, per100: 1.2 } as const;
const FIXED_MINUTES = 10;

/** 0 to 1, the same every time for the same offer. */
const rollOf = (seq: number, salt: number): number => dayRoll(seq + 7, salt + 40);

const pickFrom = <T>(list: readonly T[], roll: number): T | undefined => list[Math.min(list.length - 1, Math.floor(roll * list.length))];

export const placeOf = (id: Offer['from']): Kitchen | Drop => Object.hasOwn(KITCHENS, id) ? KITCHENS[id as KitchenId] : DROPS[id as DropId];

// --- What the hour and the sky are worth ---

const SURGES: readonly { why: string; share: number; when: (state: SimState) => boolean }[] = [
  { why: 'Rain', share: 0.25, when: ({ day, minuteOfDay }) => raining(day, minuteOfDay) },
  { why: 'Festival', share: 0.2, when: ({ day }) => !!festivalOn(day) },
  { why: 'Late night', share: 0.2, when: ({ minuteOfDay }) => minuteOfDay >= 22 * 60 || minuteOfDay < 5 * 60 },
  { why: 'Rush hour', share: 0.15, when: ({ minuteOfDay: m }) => (m >= 8 * 60 && m < 10 * 60) || (m >= 18 * 60 && m < 20 * 60) },
  { why: 'Smog allowance', share: 0.02, when: ({ day, minuteOfDay }) => outdoorAqi(day, minuteOfDay) > 400 },
];

/** Extra share of the fare right now, and the reasons for it. */
export function surge(state: SimState): { share: number; why: string } {
  const now = SURGES.filter(({ when }) => when(state));
  const share = now.reduce((sum, one) => sum + one.share, 0) * (state.life.gig.tier >= 3 ? 1.3 : 1);
  return { share: Math.min(0.6, share), why: now.map(({ why }) => why).join(' · ') };
}

export function fareFor(state: SimState, kind: Offer['kind'], px: number, care = 0): number {
  const base = kind === 'walk' ? FARE.walkBase : kind === 'ride' ? FARE.rideBase : FARE.base;
  const skill = kind === 'walk' ? 1 : 1 + 0.15 * mastery(state, 'riding');
  return Math.round((base + FARE.per100 * px / 100 + care) * TIERS[state.life.gig.tier].fare * skill * (1 + surge(state).share));
}

/** The app is patient with a new rider: he still has to find out which of the roads is one. */
const learning = (state: SimState): number => Math.max(0, 5 - Math.floor((stat(state, 'deliveries') + stat(state, 'rides')) / 2));

/** Enough for an ordinary ride and a short stop. Friends leave a little more. */
export function minutesFor(state: SimState, kind: Offer['kind'], px: number): number {
  const { keepsakes } = state.life.gig;
  const spare = (keepsakes.includes('map') ? 4 : 0) + (keepsakes.includes('watch') ? 2 : 0);
  return Math.round(FIXED_MINUTES + spare + learning(state) + px / (kind === 'walk' ? PACE.walk : PACE.ride));
}

// --- Making offers ---

export function canRide(state: SimState): boolean {
  return !pushDestination(state) && !keyWithheld(state) && !inCar(state) && !state.life.garage.trial;
}

export const bagSize = (state: SimState): number => 1 + Number(owns(state, 'box')) + Number(state.life.gig.tier >= 3);

const kitchenOpen = (state: SimState, id: KitchenId, minute: number): boolean => {
  const { hours, after }: Kitchen = KITCHENS[id];
  return openAt(hours, minute) && (!after || state.life.gig.keepsakes.includes(after));
};

/** Shorter than this and he could have walked. */
const WORTH_RIDING = 700;

/** Everything somebody likes, from every open kitchen worth riding from. */
function mealsFor(state: SimState, { likes, home }: Regular): { dish: DishId; from: KitchenId }[] {
  const open = (Object.keys(KITCHENS) as KitchenId[]).filter(id =>
    kitchenOpen(state, id, state.minuteOfDay) && roadDistance(KITCHENS[id].at, DROPS[home].at) > WORTH_RIDING);
  return open.flatMap(from => KITCHENS[from].dishes.filter(dish => likes.includes(dish)).map(dish => ({ dish, from })));
}

/** The shops and their road are above this line. */
const MARKET = 460;

/** Everyone who already has something coming. */
const waiting = ({ board, bag }: Gig): Set<string> => new Set([...board, ...bag].map(({ who }) => who));

/** Where an order finds him, and the pixels he has to cover before he is on any road at all. */
export type Start = Point & { lead?: number };

const reach = (from: Start, to: Point): number => Math.round(from.lead ?? 0) + roadDistance(from, to);

type Draft = Pick<Offer, 'kind' | 'dish' | 'from' | 'to' | 'who'>;

function regularOrder(state: SimState, seq: number): Draft | null {
  const { gig } = state.life;
  const busy = waiting(gig);
  const free = (Object.entries(REGULARS) as [RegularId, Regular][]).filter(([id, regular]) =>
    !busy.has(id) && gig.met[id]?.day !== state.day && openAt(regular.hours ?? DROPS[regular.home].hours, state.minuteOfDay) && mealsFor(state, regular).length);
  const luck = (id: string): number => rollOf(seq, id.length * 31 + id.charCodeAt(0));
  // Whoever he has seen least comes first more often than not.
  free.sort(([a], [b]) => (gig.met[a]?.times ?? 0) - (gig.met[b]?.times ?? 0) || luck(a) - luck(b));
  const chosen = pickFrom(free, rollOf(seq, 2) ** 1.6);
  if (!chosen) return null;
  const [who, regular] = chosen;
  return { kind: 'food', ...pickFrom(mealsFor(state, regular), rollOf(seq, 3))!, to: regular.home, who };
}

function guestOrder(state: SimState, seq: number, kind: 'food' | 'walk'): Draft | null {
  const open = (Object.keys(KITCHENS) as KitchenId[]).filter(id => kitchenOpen(state, id, state.minuteOfDay) && (kind === 'food' || KITCHENS[id].at.y < MARKET));
  const from = pickFrom(open, rollOf(seq, 5));
  if (!from) return null;
  const dish = pickFrom<DishId>(KITCHENS[from].dishes, rollOf(seq, 6))!;
  const drops = (Object.keys(DROPS) as DropId[]).filter(id => {
    const drop: Drop = DROPS[id];
    const px = roadDistance(KITCHENS[from].at, drop.at);
    return openAt(drop.hours, state.minuteOfDay) && (kind === 'walk' ? drop.market && px > 90 && px < 620 : px > WORTH_RIDING);
  });
  const to = pickFrom(drops, rollOf(seq, 7));
  const { recent } = state.life.gig;
  const taken = waiting(state.life.gig);
  const people = GUESTS.map((guest, i) => ({ guest, i })).filter(({ guest, i }) =>
    !taken.has('guest-' + i) && !recent.includes('guest-' + i) && (!guest.dishes || guest.dishes.includes(dish)));
  const favoured = people.filter(({ guest }) => guest.dishes);
  const guest = pickFrom(favoured.length && rollOf(seq, 8) < 0.7 ? favoured : people, rollOf(seq, 9));
  return to && guest ? { kind, dish, from, to, who: 'guest-' + guest.i } : null;
}

function passengerTrip(state: SimState, seq: number): Draft | null {
  const { gig } = state.life;
  const free = (Object.entries(PASSENGERS) as [PassengerId, Passenger][]).filter(([id]) => !waiting(gig).has(id) && gig.met[id]?.day !== state.day);
  const chosen = pickFrom(free, rollOf(seq, 10));
  if (!chosen) return null;
  const [who, { from, to }] = chosen;
  const open = (id: DropId): boolean => openAt(DROPS[id].hours, state.minuteOfDay);
  const start = pickFrom(from.filter(open), rollOf(seq, 11));
  if (!start) return null;
  const ends = to.filter(id => id !== start && open(id));
  const far = ends.filter(id => roadDistance(DROPS[start].at, DROPS[id].at) > 1000);
  const end = pickFrom(far.length ? far : ends, rollOf(seq, 12));
  return end ? { kind: 'ride', dish: null, from: start, to: end, who } : null;
}

function draft(state: SimState, seq: number, from: Point): Draft | null {
  const { gig } = state.life;
  if (!canRide(state)) return guestOrder(state, seq, 'walk');
  const roll = rollOf(seq, 1);
  const hour = state.minuteOfDay / 60;
  if (!gig.bag.length && stat(state, 'deliveries') >= RIDES_AFTER && roll > 0.7 && hour >= 6 && hour < 23) return passengerTrip(state, seq);
  if (!state.riding && from.y < MARKET && roll < 0.12) return guestOrder(state, seq, 'walk');
  return (roll < 0.72 && regularOrder(state, seq)) || guestOrder(state, seq, 'food');
}

/** The very first order writes itself: sweets to the voice of the metro, and a joining bonus. */
export const JOINING_BONUS = 60;
const FIRST: Draft = { kind: 'food', dish: 'jalebi', from: 'sweets', to: 'station', who: 'joseph' };

export function makeOffer(state: SimState, seq: number, from: Start): Offer | null {
  const rookie = !stat(state, 'deliveries') && canRide(state);
  if (rookie && waiting(state.life.gig).has(FIRST.who)) return null;
  const plan = rookie ? FIRST : draft(state, seq, from);
  if (!plan) return null;
  const start = placeOf(plan.from).at;
  const px = roadDistance(start, DROPS[plan.to].at);
  const dish: Dish | null = plan.dish && DISHES[plan.dish];
  const now = absoluteMinute(state);
  const away = reach(from, start);
  return {
    ...plan, id: seq, px, away, fare: fareFor(state, plan.kind, px, dish?.care) + (rookie ? JOINING_BONUS : 0), surge: surge(state).why,
    minutes: rookie ? 180 : minutesFor(state, plan.kind, away + px),
    until: now + (rookie ? 100000 : 26 + Math.round(rollOf(seq, 13) * 10)),
  };
}

// --- The board ---

/** Too worn out to ride. Zaldi calls it a wellness policy. */
export const WORN_OUT = { energy: 6, health: 12 } as const;

export function wornOut(state: SimState): boolean {
  return state.life.needs.energy < WORN_OUT.energy || state.health < WORN_OUT.health;
}

/** Out with the offers that somebody else has taken by now. */
export function clearBoard(state: SimState): SimState {
  const { board } = state.life.gig;
  const open = board.filter(({ until }) => until > absoluteMinute(state));
  return open.length === board.length ? state : patchLife(state, 'gig', { board: open });
}

/** One more offer if there is room for it, and out with the old ones. */
export function refreshBoard(state: SimState, from: Start): SimState {
  const cleared = clearBoard(state);
  const { gig } = cleared.life;
  const { board, bag } = gig;
  const now = absoluteMinute(state);
  const room = board.length < TIERS[gig.tier].slots && bag.length < bagSize(state) && !bag.some(({ kind }) => kind === 'ride');
  if (!room || now < gig.nextAt || wornOut(state)) return cleared;
  const seq = gig.seq + 1;
  const offer = makeOffer(cleared, seq, from);
  const pause = board.length || bag.length ? 9 : 5;
  return patchLife(cleared, 'gig', { seq, board: offer ? [...board, offer] : board, nextAt: now + pause + Math.round(rollOf(seq, 14) * 5) });
}

/** Switching off and on again does not end a quiet spell, and neither does it forget the refusals. */
export function goOnline(state: SimState, online: boolean): SimState {
  return patchLife(state, 'gig', { online, board: [], nextAt: Math.max(state.life.gig.nextAt, absoluteMinute(state) + 1) });
}

/** Three refusals in a row and the app goes quiet for a while. */
export const PATIENCE = 3;

export function skipOffer(state: SimState, id: number): SimState {
  const { gig } = state.life;
  if (!gig.board.some(offer => offer.id === id)) return state;
  const sulk = gig.skips + 1 >= PATIENCE;
  return patchLife(state, 'gig', {
    board: gig.board.filter(offer => offer.id !== id), skips: sulk ? 0 : gig.skips + 1,
    nextAt: Math.max(gig.nextAt, absoluteMinute(state) + (sulk ? 25 : 4)),
  });
}

function troubleFor(state: SimState, job: Job): string | null {
  // The first three orders go the way orders should.
  if (job.kind === 'ride' || stat(state, 'deliveries') < 3 || rollOf(job.id, 15) > 0.42) return null;
  return pickFrom(possibleTroubles(state, job), rollOf(job.id, 16)) ?? null;
}

export function takeOffer(state: SimState, id: number, from: Start): SimState {
  const { gig } = state.life;
  const now = absoluteMinute(state);
  const offer = gig.board.find(one => one.id === id && one.until > now);
  if (!offer || gig.bag.length >= bagSize(state)) return state;
  const start = placeOf(offer.from).at;
  const here = minutesFor(state, offer.kind, reach(from, start) + offer.px);
  // The second order has to wait for the first one.
  const minutes = Math.max(offer.minutes, here) + gig.bag.length * 14;
  const drop: Drop = DROPS[offer.to];
  const job: Job = {
    ...offer, minutes, stage: 'fetch', taken: now, due: now + minutes, pickedAt: 0, damage: 0, extra: 0, tipBoost: 1, trouble: null,
    at: drop.about ? pickFrom(drop.about, rollOf(id, 17))! : drop.at, found: !drop.about,
  };
  const bag = [...gig.bag, { ...job, trouble: troubleFor(state, job) }];
  const full = bag.length >= bagSize(state) || job.kind === 'ride';
  return patchLife(state, 'gig', { bag, skips: 0, board: full ? [] : gig.board.filter(one => one.id !== id && one.kind !== 'ride'), nextAt: now + 8 });
}

export function pickUp(state: SimState, id: number): SimState {
  const pickedAt = absoluteMinute(state);
  return changeJobs(state, job => job.id === id ? { ...job, stage: 'carry', pickedAt } : job);
}

export function changeJobs(state: SimState, change: (job: Job) => Job): SimState {
  return patchLife(state, 'gig', { bag: state.life.gig.bag.map(change) });
}

// --- What the road and the weather do to it ---

const KNOCKS = { jolt: 11, skid: 5, crash: 34, near: 0, red: 0 } as const;
/** What a passenger minds is not what a samosa minds. */
const FRIGHTS = { jolt: 13, skid: 9, crash: 40, near: 5, red: 14 } as const;

export type Knock = keyof typeof KNOCKS;

function knockOn(state: SimState, job: Job, kind: Knock, strength: number): number {
  if (job.stage !== 'carry') return 0;
  // The very first order is packed to survive a beginner.
  const skill = (1 - 0.35 * mastery(state, 'riding')) * (stat(state, 'deliveries') ? 1 : 0.4);
  if (job.kind === 'ride') return FRIGHTS[kind] * strength * skill;
  return KNOCKS[kind] * strength * DISHES[job.dish!].fragile * skill * (1 - Math.min(0.7, perk(state, 'cushion')));
}

/** A bump, a slide or worse, felt by everything he is carrying. */
export function knock(state: SimState, kind: Knock, strength: number): SimState {
  if (!state.life.gig.bag.some(job => knockOn(state, job, kind, strength) >= 0.5)) return state;
  return changeJobs(state, job => ({ ...job, damage: Math.min(100, job.damage + knockOn(state, job, kind, strength)) }));
}

/** Percent lost a minute: soup in January, kulfi in June. */
export function spoilRate(state: SimState, dish: DishId): number {
  const { keep } = DISHES[dish];
  if (keep === 'any') return 0;
  const { day, minuteOfDay } = state;
  const degrees = temperatureAt(day, minuteOfDay);
  const weather = keep === 'hot' ? Math.max(0, 26 - degrees) * 0.018 + (raining(day, minuteOfDay) ? 0.15 : 0) : Math.max(0, degrees - 14) * 0.028;
  return (0.08 + weather) * (owns(state, 'box') ? 0.45 : 1);
}

/** 0 to 100: how the food looks, or how the passenger feels. */
export function condition(state: SimState, job: Job): number {
  const minutes = job.stage === 'carry' ? absoluteMinute(state) - job.pickedAt : 0;
  const spoilt = job.dish ? spoilRate(state, job.dish) * minutes : 0;
  return Math.max(0, Math.round(100 - job.damage - spoilt));
}

export const minutesLeft = (state: SimState, job: Job): number => job.due - absoluteMinute(state);

/** So late that somebody has cooked. */
export function givenUp(state: SimState, job: Job): boolean {
  return minutesLeft(state, job) < -Math.max(45, job.minutes);
}
