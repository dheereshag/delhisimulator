import type { SimState } from '../types.ts';
import { affords, money } from './effects.ts';
import { patchLife } from './index.ts';
import { respectBy as laneRespect } from './lane.ts';
import type { District, News, Respect } from './missions/districts.ts';

/**
 * What each part of the city thinks of him, 0 to 100.
 *
 *   respectIn(state, 'market')          a number
 *   tierIn(state, 'market')             0 to 3
 *   earn(state, 'market', 6)            changes it; a quarter of anything large is news next door by morning
 *
 * The lane has kept its own count since the first day, in `life.gali.respect`. This reads and changes that one.
 */
export { districts, initialRespect, respectSchema, type District, type News, type Respect } from './missions/districts.ts';

interface Tier { at: number; gives: string }

export const DISTRICTS: Record<District, { name: string; tiers: readonly Tier[]; next: District }> = {
  lane: { name: 'Lane No. 9', next: 'market', tiers: [
    { at: 20, gives: 'A chalked space with your name on it' }, { at: 45, gives: 'You hear who is waiting for you before they see you' }, { at: 75, gives: 'Everybody comes when you call' }] },
  market: { name: 'The market', next: 'offices', tiers: [
    { at: 20, gives: 'One cup a day on the house at the tea stall' }, { at: 45, gives: 'Shopkeepers send whoever is after you the other way' }, { at: 75, gives: 'One collector in two is told that you have emigrated' }] },
  offices: { name: 'The office strip', next: 'permit', tiers: [
    { at: 20, gives: 'The gate keeps a samosa for you' }, { at: 45, gives: 'Ms. D’Souza has your number' }, { at: 75, gives: 'The boss gives you one more day before he comes looking for you' }] },
  permit: { name: 'The Permit House street', next: 'village', tiers: [
    { at: 20, gives: 'The clerk tells you which paper is missing' }, { at: 45, gives: 'The clamp counter takes half as long' }, { at: 75, gives: 'A clamped scooter is unclamped for the asking' }] },
  village: { name: 'Yellowfield', next: 'lane', tiers: [
    { at: 20, gives: 'Tea, before you have sat down' }, { at: 45, gives: 'A cot in the shade that is yours' }, { at: 75, gives: 'A sack of whatever is ripe, once a week' }] },
};

const LARGE = 5;
const SHARE = 0.25;
export const SAMOSA = 15;

const patch = (state: SimState, change: Partial<Respect>): SimState => patchLife(state, 'respect', change);

export function respectIn({ life: { gali, respect } }: SimState, district: District): number {
  return district === 'lane' ? gali.respect : respect.points[district];
}

export const tierIn = (state: SimState, district: District): number => DISTRICTS[district].tiers.filter(({ at }) => respectIn(state, district) >= at).length;

function change(state: SimState, district: District, points: number): SimState {
  if (district === 'lane') return laneRespect(state, points);
  const next = Math.max(0, Math.min(100, respectIn(state, district) + points));
  return patch(state, { points: { ...state.life.respect.points, [district]: next } });
}

/** Changes what a district thinks. Anything large is carried next door overnight. */
export function earn(state: SimState, district: District, points: number): SimState {
  const next = change(state, district, points);
  if (Math.abs(points) < LARGE) return next;
  const story: News = { from: district, to: DISTRICTS[district].next, points: Math.round(points * SHARE), day: state.day + 1, held: false };
  return patch(next, { news: [...next.life.respect.news, story] });
}

/** The boy on the bicycle has been. Whatever was held back with a samosa waits one more day. */
export function deliverNews(state: SimState): { state: SimState; told: News[] } {
  const told = state.life.respect.news.filter(({ day }) => day <= state.day);
  if (!told.length) return { state, told };
  const rest = patch(state, { news: state.life.respect.news.filter(one => !told.includes(one)) });
  return { state: told.reduce((now, { to, points }) => change(now, to, points), rest), told };
}

/** Bad news that is still on the bicycle. */
export const badNews = (state: SimState): News | undefined => state.life.respect.news.find(({ points, held }) => points < 0 && !held);

/** A boy with a samosa in his mouth cannot talk. It works once for each story, and halves it. */
export function treat(state: SimState): SimState {
  const bad = badNews(state);
  if (!bad || !affords(state, { cash: -SAMOSA })) return state;
  const later = { ...bad, day: bad.day + 1, points: Math.ceil(bad.points / 2), held: true };
  return money(patch(state, { news: state.life.respect.news.map(one => one === bad ? later : one) }), -SAMOSA);
}

// --- What people keep for him ---

/** Whether something is his for the taking again, after so many days. */
export const kept = (state: SimState, id: string, days = 1): boolean => state.day - (state.life.respect.taken[id] ?? -days) >= days;
export const takeKept = (state: SimState, id: string): SimState => patch(state, { taken: { ...state.life.respect.taken, [id]: state.day } });
