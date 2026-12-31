import type { SimState } from '../../types.ts';
import { isSunday } from '../../simulation.ts';
import { dayRoll, raining } from '../../weather.ts';
import { buyGear, GEAR, gearPrice, gearProblem, onSale, type GearId } from '../../comfort.ts';
import { applyEffects } from '../effects.ts';
import { bought, isItem, ITEM_IDS, itemOf, type ItemId } from '../flat.ts';
import { onItsWay } from '../flat/shop.ts';
import { patchLife } from '../index.ts';
import { FIRST_SHIRTS, SHIRTS } from '../look.ts';
import { patchCorner, treatsOf } from './state.ts';

export const bazaarOpen = ({ day, minuteOfDay }: Pick<SimState, 'day' | 'minuteOfDay'>): boolean => isSunday(day) && minuteOfDay >= 9.5 * 60 && minuteOfDay < 20 * 60;

// --- Reading a face ---

/** What the seller is like this minute, and what works on somebody like that. */
export const MOODS = {
  proud: { best: 'praise', worst: 'flaw' },
  tired: { best: 'cash', worst: 'sit' },
  lonely: { best: 'sit', worst: 'walk' },
  sly: { best: 'flaw', worst: 'praise' },
  hurried: { best: 'walk', worst: 'sit' },
} as const;
export type MoodId = keyof typeof MOODS;
export const TACTICS = ['praise', 'flaw', 'sit', 'cash', 'walk'] as const;
export type Tactic = typeof TACTICS[number];
const MOOD_IDS = Object.keys(MOODS) as MoodId[];

/** Rounds before he stops smiling. */
export const PATIENCE = 3;

export interface Haggle {
  ask: number;
  price: number;
  floor: number;
  mood: MoodId;
  left: number;
  /** The last thing he did and how it went. */
  last: { tactic: Tactic; went: 'well' | 'so-so' | 'badly' } | null;
  over: 'no' | 'closed' | 'gone';
}

const tidy = (price: number): number => Math.max(5, Math.round(price / 5) * 5);
const moodFrom = (roll: number, not?: MoodId): MoodId => {
  const list = MOOD_IDS.filter(id => id !== not);
  return list[Math.floor(roll * list.length)];
};

/** The first price is a question. */
export const openHaggle = (ask: number, roll: number): Haggle => ({ ask: tidy(ask), price: tidy(ask), floor: tidy(ask * 0.45), mood: moodFrom(roll), left: PATIENCE, last: null, over: 'no' });

export function haggle(now: Haggle, tactic: Tactic, roll: number): Haggle {
  if (now.over !== 'no') return now;
  const { best, worst } = MOODS[now.mood];
  const went = tactic === best ? 'well' : tactic === worst ? 'badly' : 'so-so';
  // Somebody who is glad to see him go does not call him back.
  if (tactic === 'walk' && went === 'badly') return { ...now, last: { tactic, went }, left: 0, over: 'gone' };
  const cut = went === 'well' ? 0.24 : went === 'so-so' ? 0.07 : -0.06;
  const price = Math.max(now.floor, Math.min(now.ask, tidy(now.price * (1 - cut))));
  const left = now.left - 1;
  return { ...now, price, left, mood: moodFrom(roll, now.mood), last: { tactic, went }, over: left ? 'no' : 'closed' };
}

/** Nobody who has said his last word says another one that day. */
export const lastWord = (ask: number, price: number): Haggle => ({ ask, price, floor: price, mood: 'proud', left: 0, last: null, over: 'closed' });

// --- What is on the ground this Sunday ---

export type Ware = { kind: 'shirt'; id: number } | { kind: 'item'; id: ItemId } | { kind: 'gear'; id: GearId };
export type Pitch = 'clothes' | 'old' | 'season';

const SHIRT_PRICE = 240;
/** Used, and proud of it. */
const USED = 0.72;
const DEAREST = 3000;
const OLD_THINGS = 3;

export const ownsShirt = (state: SimState, shirt: number): boolean => shirt < FIRST_SHIRTS || shirt === state.life.body.look.shirt || treatsOf(state).bazaar.shirts.includes(shirt);

function oldThings(state: SimState): ItemId[] {
  const list = ITEM_IDS.filter(id => itemOf(id).part === 'room' && itemOf(id).price <= DEAREST && itemOf(id).price >= 80 && !id.startsWith('paint'));
  // The same three all day, whatever he buys.
  const picked = [...list].sort((a, b) => dayRoll(state.day, 500 + list.indexOf(a)) - dayRoll(state.day, 500 + list.indexOf(b))).slice(0, OLD_THINGS);
  return picked.filter(id => !bought(state, id) && !onItsWay(state, id));
}

export function waresAt(state: SimState, pitch: Pitch): Ware[] {
  if (pitch === 'old') return oldThings(state).map(id => ({ kind: 'item', id }));
  if (pitch === 'season') return onSale(state.day).filter(id => id !== 'lemonade' && !gearProblem(state, id)).map(id => ({ kind: 'gear', id }));
  return SHIRTS.map((_, id) => id).filter(id => !ownsShirt(state, id)).map(id => ({ kind: 'shirt', id }));
}

export const labelOf = (ware: Ware): string => ware.kind === 'shirt' ? `${SHIRTS[ware.id].label} T-shirt` : ware.kind === 'item' ? itemOf(ware.id).label : GEAR[ware.id].label;

const keyOf = ({ kind, id }: Ware): string => `${kind}-${id}`;

/** What was said about it earlier today: a price, 0 for somebody he has annoyed, or nothing yet. */
export function wordOn(state: SimState, ware: Ware): number | undefined {
  const { words } = treatsOf(state).bazaar;
  return words.day === state.day ? words.last[keyOf(ware)] : undefined;
}

/** Leaving in the middle keeps the price, not the patience. */
export function remembered(state: SimState, ware: Ware, { price, left, over }: Haggle): SimState {
  if (left === PATIENCE) return state;
  const { words } = treatsOf(state).bazaar;
  const last = words.day === state.day ? words.last : {};
  return patchCorner(state, 'bazaar', { words: { day: state.day, last: { ...last, [keyOf(ware)]: over === 'gone' ? 0 : price } } });
}

/** What he is like when he is first asked about something. Asking again does not change it. */
export const moodRoll = (state: SimState, ware: Ware): number => dayRoll(state.day, [...keyOf(ware)].reduce((sum, letter) => sum + letter.charCodeAt(0), 440));

/** He starts well above what he paid, and everybody knows it. */
export function askFor(state: SimState, ware: Ware): number {
  const well = ['suit', 'evening', 'formal'].includes(state.outfit) ? 1.25 : 1;
  const base = ware.kind === 'shirt' ? SHIRT_PRICE : ware.kind === 'item' ? itemOf(ware.id).price * USED * 1.25 : gearPrice(state, ware.id) * 1.15;
  return tidy(base * well * (raining(state.day, state.minuteOfDay) ? 0.9 : 1));
}

function handOver(state: SimState, ware: Ware): SimState {
  if (ware.kind === 'item') return patchLife(state, 'flat', { boxes: [...state.life.flat.boxes, { id: ware.id, wrong: false }] });
  if (ware.kind === 'shirt') return patchCorner(state, 'bazaar', { shirts: [...treatsOf(state).bazaar.shirts, ware.id] });
  // The same thing the barrow sells, for whatever was agreed: its own price is lent to him and not written down.
  const given = buyGear({ ...state, balanceInr: state.balanceInr + gearPrice(state, ware.id) }, ware.id);
  return { ...given, balanceInr: state.balanceInr, life: { ...given.life, stats: state.life.stats } };
}

export function buyWare(state: SimState, ware: Ware, { ask, price }: Pick<Haggle, 'ask' | 'price'>): SimState {
  if (state.balanceInr < price || (ware.kind === 'item' && !isItem(ware.id))) return state;
  const { saved, deals } = treatsOf(state).bazaar;
  // His last word may be from before the rain, and dearer than what he asks now.
  const less = Math.max(0, ask - price);
  const next = applyEffects(handOver(state, ware), { cash: -price, fun: 5, xp: { charm: Math.min(20, Math.round(30 * less / ask)) } });
  return patchCorner(next, 'bazaar', { saved: saved + less, deals: deals + 1 });
}
