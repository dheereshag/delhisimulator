/**
 * What he does in another country, once a plane has let him go. The journey itself is in journey.ts.
 *
 *   abroadIn(state), onTrip(state), tripDays(state)   where he is, whether anybody at home should wait, how long he stays
 *   ARRIVES[country], LANDS[land].at                  the picture he arrives on, and where on it
 *   pay(state, country, price)                        any price in local money
 */
import type { SimState } from '../types.ts';
import { doneToday, enjoy, markDone } from './outings/days.ts';
import { applyEffects, type Effects } from './effects.ts';
import { eat, rest } from './body.ts';
import { wakesAt } from './flights.ts';
import { lagCost } from './flights/arrival.ts';
import { abroadIn, caseLost, CLOCKS, dayThere, HEAD_START, stow, tripOf } from './journey.ts';
import { message } from './social.ts';
import { CONTENT } from './abroad/lands/index.ts';
import type { Chapter, Counter, Deed, Dish, Local, Manner, Moment, Quiet, Ware, Word } from './abroad/content.ts';
import { LANDS, landsOf, type Land } from './abroad/places.ts';
import { abroadOf, canPay, didHere, noteDone, patchAbroad, patchStay, pay, stayOf, withOne } from './abroad/state.ts';
import { absoluteMinute, advanceMinutes, isBedtime, minutesUntil } from '../simulation.ts';
import { seasonThere, skyThere } from './abroad/sky.ts';
import { track } from './stats.ts';

export { abroadIn, dayThere, onTrip, tripDays } from './journey.ts';
export * from './abroad/places.ts';
export * from './abroad/state.ts';
export { CONTENT } from './abroad/lands/index.ts';

const keyOf = (land: Land, id: string): string => `abroad:${land}:${id}`;

/** Has he ever done this here? Chapters ask for a deed, a dish, a quiet place or a night. */
export function everDid(state: SimState, land: Land, id: string): boolean {
  if (id.startsWith('quiet:')) return abroadOf(state).found.includes(id.slice(6));
  return state.life.outings.doneOn[keyOf(land, id)] !== undefined;
}

const inHours = ([from, to]: readonly [number, number], hour: number): boolean => (hour >= from && hour < to) || hour + 24 < to;
export const isOpen = (hours: readonly [number, number] | undefined, state: SimState): boolean => !hours || inHours(hours, state.minuteOfDay / 60);

// --- Things to do ---

export function possible(state: SimState, land: Land, { hours, seasons, sky }: Pick<Deed, 'hours' | 'seasons' | 'sky'>): boolean {
  if (!isOpen(hours, state)) return false;
  if (seasons && !seasons.includes(seasonThere(state.day))) return false;
  const wet = skyThere(land, state.day, state.minuteOfDay).rain > 0.05;
  return !sky || (sky === 'wet') === wet;
}

/** Money, minutes and what it was worth. The second time on one day is only half as new. */
export function doDeed(state: SimState, land: Land, deed: Deed, effects: Effects = deed.effects): SimState {
  const { country } = LANDS[land];
  const paid = pay(state, country, deed.price ?? 0);
  return noteDone(enjoy(advanceMinutes(paid, deed.minutes), keyOf(land, deed.id), effects), keyOf(land, deed.id));
}
export const againToday = (state: SimState, land: Land, id: string): boolean => doneToday(state, keyOf(land, id));

/** What a go with both hands was worth. Fees are not for the effort, money and pleasure are. */
export function scaled(effects: Effects, quality: number): Effects {
  const part = (value = 0): number => Math.round(value * quality);
  const xp = Object.fromEntries(Object.entries(effects.xp ?? {}).map(([skill, points]) => [skill, part(points)]));
  return { cash: part(effects.cash), fun: Math.max(3, part(effects.fun)), energy: effects.energy ?? 0, xp };
}

export const priceOf = (dish: Dish, cheap: number | undefined, minute: number): number =>
  cheap !== undefined && minute >= cheap * 60 ? Math.round(dish.price * 50) / 100 : dish.price;

export function eatDish(state: SimState, land: Land, dish: Dish, price: number): SimState {
  const paid = pay(state, LANDS[land].country, price);
  const { rich, protein, meal } = dish;
  const fed = eat(advanceMinutes(paid, dish.minutes), { rich, protein, meal, street: true });
  return noteDone(enjoy(fed, keyOf(land, 'food:' + dish.id), { hp: dish.hp, fun: dish.fun, energy: meal ? 6 : 2 }), keyOf(land, 'food:' + dish.id));
}

/** Once a day, an uncle feeds whoever can pay for nothing on his menu. */
export const onTheHouse = (state: SimState, land: Land, { who, dishes }: Counter): boolean =>
  CONTENT[land].people.some(({ uncle, name }) => uncle && name === who) && !doneToday(state, keyOf(land, 'house'))
  && !dishes.some(({ price }) => canPay(state, LANDS[land].country, price));
export const feedFree = (state: SimState, land: Land, { dishes }: Counter): SimState => markDone(eatDish(state, land, dishes[0], 0), keyOf(land, 'house'));

// --- Their words ---

export const wordKey = (land: Land, moment: Moment): string => `${LANDS[land].country}:${moment}`;
export const knows = (state: SimState, land: Land, moment: Moment): boolean => wordKey(land, moment) in abroadOf(state).words;
export const uses = (state: SimState, land: Land, moment: Moment): number => abroadOf(state).words[wordKey(land, moment)] ?? 0;
/** After this many times he does not have to think about it. */
export const FLUENT = 3;
export const MOMENTS: readonly Moment[] = ['hello', 'thanks', 'sorry', 'tasty'];
export const wordOf = (land: Land, moment: Moment): Word => CONTENT[land].words[moment];

const saidKey = (land: Land, moment: Moment): string => `abroad:word:${wordKey(land, moment)}`;
/** The one of these words that he has used least, or null once he has said all of them today. */
export const wordFor = (state: SimState, land: Land, moments: readonly Moment[]): Moment | null =>
  moments.filter(moment => !doneToday(state, saidKey(land, moment))).sort((a, b) => uses(state, land, a) - uses(state, land, b))[0] ?? null;

export const hearWord = (state: SimState, land: Land, moment: Moment): SimState =>
  knows(state, land, moment) ? state : patchAbroad(state, { words: { ...abroadOf(state).words, [wordKey(land, moment)]: 0 } });

export function sayWord(state: SimState, land: Land, moment: Moment): SimState {
  const count = uses(state, land, moment);
  const said = patchAbroad(state, { words: { ...abroadOf(state).words, [wordKey(land, moment)]: count + 1 } });
  return markDone(applyEffects(said, count < FLUENT ? { fun: 3, xp: { charm: 4 } } : { fun: 1 }), saidKey(land, moment));
}

// --- Their manners ---

export const mannerOf = (land: Land, id: string): Manner | undefined => CONTENT[land].manners.find(one => one.id === id);
/** 0: has no idea. 1: was told once. 2: knows. */
export const manner = (state: SimState, id: string): number => abroadOf(state).manners[id] ?? 0;
export const learnManner = (state: SimState, id: string, level: 1 | 2): SimState =>
  applyEffects(patchAbroad(state, { manners: { ...abroadOf(state).manners, [id]: level } }), level === 2 ? { fun: 6, xp: { charm: 10 } } : { fun: -2, xp: { charm: 3 } });

// --- Their stories ---

/** Hours before somebody goes on with a story, so that a day has room for more than one of them. */
const PAUSE = 100;

export const chaptersHeard = (state: SimState, { id }: Local): number => abroadOf(state).heard[id] ?? 0;

/** The next chapter, what stands in its way, or nothing if all has been told. */
export function nextChapter(state: SimState, land: Land, who: Local): { chapter: Chapter } | { hint: string } | null {
  const chapter = who.chapters[chaptersHeard(state, who)];
  if (!chapter) return null;
  if (chapter.after && !everDid(state, land, chapter.after)) return { hint: chapter.hint! };
  const last = abroadOf(state).heardAt[who.id];
  return last !== undefined && absoluteMinute(state) - last < PAUSE ? null : { chapter };
}

export function hearChapter(state: SimState, who: Local, chapter: Chapter): SimState {
  const { heard, heardAt, board, mail } = abroadOf(state);
  const count = chaptersHeard(state, who) + 1;
  const letters = count === who.chapters.length ? promised(state, who) : [];
  const noted = patchAbroad(state, {
    heard: { ...heard, [who.id]: count }, heardAt: { ...heardAt, [who.id]: absoluteMinute(state) },
    board: chapter.board ? withOne(board, chapter.board) : board, mail: [...mail, ...letters],
  });
  return applyEffects(noted, chapter.effects ?? { fun: 6, xp: { charm: 6 } });
}

/** They write to a flat in Delhi, so the days are counted from when he is back in it. */
const promised = (state: SimState, { name, letters = [] }: Local) =>
  letters.map(([days, text]) => ({ day: (tripOf(state)?.until ?? state.day) + days, from: name, text }));

export const isFriend = (state: SimState, who: Local): boolean => chaptersHeard(state, who) >= who.chapters.length;

/** Whatever is due today, from people and from the fridge at home. */
export function deliverMail(state: SimState): SimState {
  const { mail, posted } = abroadOf(state);
  const due = mail.filter(({ day }) => day <= state.day);
  const cards = (Object.keys(posted) as Land[]).filter(land => posted[land] > 0 && posted[land] <= state.day);
  if (!due.length && !cards.length) return state;
  const kept = patchAbroad(state, { mail: mail.filter(({ day }) => day > state.day), posted: { ...posted, ...Object.fromEntries(cards.map(land => [land, 0])) } });
  const read = due.reduce((next, { from, text }) => message(next, from, text), kept);
  return cards.reduce((next, land) => message(next, 'Mum', CONTENT[land].card.reply), read);
}

// --- Quiet places ---

export const quietNow = (state: SimState, land: Land, one: Quiet): boolean =>
  !abroadOf(state).found.includes(one.id) && isOpen(one.hours, state) && (!one.seasons || one.seasons.includes(seasonThere(state.day)))
  && (!one.needs || CONTENT[land].people.some(who => who.id === one.needs && chaptersHeard(state, who) > 0));

export const findQuiet = (state: SimState, one: Quiet): SimState =>
  applyEffects(patchAbroad(state, { found: withOne(abroadOf(state).found, one.id) }), one.effects);

// --- Things to take home ---

export const hasWare = (state: SimState, ware: Ware): boolean => !!tripOf(state)?.things.some(({ id }) => id === ware.id);

export function buyWare(state: SimState, land: Land, ware: Ware): SimState {
  const { country } = LANDS[land];
  const before = state.balanceInr;
  const paid = pay(state, country, ware.price);
  const carried = stow(paid, { id: ware.id, name: ware.name, kg: ware.kg, in: caseLost(state) ? 'cabin' : 'case', worth: before - paid.balanceInr, gift: ware.for });
  return ware.board ? patchAbroad(carried, { board: withOne(abroadOf(carried).board, ware.id) }) : carried;
}

const POST_DAYS = 4;
export const buyCard = (state: SimState, land: Land): SimState =>
  patchAbroad(pay(state, LANDS[land].country, CONTENT[land].card.price), { cards: withOne(abroadOf(state).cards, land), posted: { ...abroadOf(state).posted, [land]: state.day + POST_DAYS } });
export const sentCard = (state: SimState, land: Land): boolean => abroadOf(state).cards.includes(land);

// --- The night ---

/** Nobody lets him miss his plane, least of all the other nine in the room. */
const READY = 25;
const LIE_IN = 7 * 60;
function morningCall(state: SimState): number {
  const trip = tripOf(state);
  const first = wakesAt(state);
  // Awake long before the birds, and back to bed
  const wake = state.minuteOfDay >= first && state.minuteOfDay < 720 ? LIE_IN : first;
  const lastNight = trip && state.day + Number(state.minuteOfDay >= 720) >= trip.until;
  return lastNight ? Math.min(wake, CLOCKS[trip.country].home - HEAD_START - READY) : wake;
}

/** A bed is paid by the night. Whoever has paid may lie down again until noon, and for an hour in the afternoon. */
export function bedPrice(state: SimState, land: Land): number {
  const paid = isBedtime(state.minuteOfDay) ? doneToday(state, keyOf(land, 'bed')) && state.minuteOfDay < 720 : stayOf(state).nights > 0;
  return paid ? 0 : CONTENT[land].bed.price;
}

/** Whoever cannot pay for a bed is not sent out into the night. He is given a chair, and has this much energy in the morning. */
const CHAIR = 55;
export function sitThere(state: SimState): SimState {
  const minutes = minutesUntil(state.minuteOfDay, morningCall(state));
  const slept = rest(advanceMinutes({ ...state, phase: 'sleeping' }, minutes), minutes);
  return applyEffects({ ...slept, phase: 'exploring' }, { energy: CHAIR - slept.life.needs.energy, mood: 'okay' });
}

/** Sleeps in a paid bed until his body, which is still at home, wakes him up. */
export function sleepThere(state: SimState, land: Land): SimState {
  const night = isBedtime(state.minuteOfDay);
  const paid = pay(state, LANDS[land].country, bedPrice(state, land));
  const minutes = night ? minutesUntil(paid.minuteOfDay, morningCall(paid)) : 60;
  const slept = rest(advanceMinutes({ ...paid, phase: 'sleeping' }, minutes), minutes);
  const rested = applyEffects({ ...slept, phase: 'exploring' }, { energy: night ? 100 : 14, hp: 6, mood: 'okay' });
  if (!night) return rested;
  // The part of the night that his body spent in Delhi
  const woken = applyEffects(rested, { energy: -lagCost(paid) });
  const noted = noteDone(track(woken, 'nights'), keyOf(land, 'bed'));
  const known = enjoy(noted, keyOf(land, 'bed'), { fun: 4 });
  return patchStay(known, { nights: stayOf(known).nights + 1 });
}

// --- The plan for the day ---

export interface Aim { land: Land; id: string; title: string; done: boolean }

/** Three things that are possible today and that he has not done yet, in the order of the clock. Nobody checks. */
export function planFor(state: SimState): Aim[] {
  const country = abroadIn(state);
  if (!country) return [];
  const all = landsOf(country).flatMap(land => CONTENT[land].deeds
    .filter(({ seasons, sky }) => !sky && (!seasons || seasons.includes(seasonThere(state.day)))).map(deed => ({ land, deed })));
  const start = ((dayThere(state) - 1) * 3) % Math.max(1, all.length);
  const picked = [...all.slice(start), ...all.slice(0, start)].slice(0, 3);
  return picked.sort((a, b) => (a.deed.hours?.[0] ?? 0) - (b.deed.hours?.[0] ?? 0))
    .map(({ land, deed }) => ({ land, id: deed.id, title: deed.title, done: didHere(state, keyOf(land, deed.id)) }));
}

export const planDone = (state: SimState): boolean => stayOf(state).plans < state.day && planFor(state).length > 0 && planFor(state).every(({ done }) => done);
export const rewardPlan = (state: SimState): SimState => applyEffects(patchStay(state, { plans: state.day }), { fun: 8, xp: { smarts: 8 } });
