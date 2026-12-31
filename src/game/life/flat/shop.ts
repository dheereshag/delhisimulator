import { festivalOn, nextFestival, seasonOf } from '../../calendar.ts';
import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { applyEffects, money } from '../effects.ts';
import { assetOf, belongings, bought, isItem, ITEM_IDS, itemOf, type ItemId, type Order } from '../flat.ts';
import { garageOf, OLD_SCOOTER } from '../garage.ts';
import { patchLife } from '../index.ts';
import { buyOnLoan, holding, patchLoans, quotes, type Quote } from '../loans.ts';
import { track } from '../stats.ts';

// --- What things cost today ---

/** Which festival the shop is making the most of, and how. */
const SALES: Record<string, { name: string; off: number; words: string }> = {
  diwali: { name: 'The Diwali sale', off: 0.2, words: 'Everybody is cleaning the house. Buy something to clean.' },
  gurpurab: { name: 'The small-print sale', off: 0.1, words: 'Terms apply. We could not find them either.' },
  lohri: { name: 'The bonfire sale', off: 0.15, words: 'Bring out the old, order the new. Do not burn the sofa.' },
  holi: { name: 'The washable sale', off: 0.15, words: 'Prices like the colours: gone by two o’clock.' },
  league: { name: 'The cup final sale', off: 0.1, words: 'Out for a duck. Prices, that is.' },
  eid: { name: 'The Eid sale', off: 0.2, words: 'Guests are coming. You own one chair.' },
  rakhi: { name: 'The Sisters’ Day sale', off: 0.15, words: 'She has seen the room. She has told your mother.' },
  independence: { name: 'The freedom sale', off: 0.2, words: 'Freedom from your old curtains.' },
};
/** A sale starts this many days before the day it is named after. */
const SALE_DAYS = 3;
const DEAL_OFF = 0.3;
const CHEAPEST_DEAL = 150;

export interface Sale { name: string; off: number; words: string; ends: number }

/** What the whole shop is celebrating, if anything. It ends on the evening of the festival. */
export function saleOn(day: number): Sale | null {
  const today = festivalOn(day);
  const { festival, inDays } = today ? { festival: today, inDays: 0 } : nextFestival(day);
  return inDays <= SALE_DAYS ? { ...SALES[festival.id], ends: day + inDays } : null;
}

/** These two go with him and not with the machine. */
const ANY_WHEELS: ReadonlySet<ItemId> = new Set(['helmet', 'box']);
/** Everything else for the scooter was made for the old one, and he may have given that away. */
export const fits = (state: SimState, id: ItemId): boolean =>
  itemOf(id).part === 'room' || ANY_WHEELS.has(id) || garageOf(state).some(({ key }) => key === OLD_SCOOTER);

const taken = (state: SimState, id: ItemId): boolean => bought(state, id) || onItsWay(state, id);

/** He has had his bargain for today. */
export const dealt = ({ day, life }: SimState): boolean => life.flat.dealtOn === day;

/** One thing he does not have yet, cheaper until midnight. Buying something else does not change which. */
export function dealOf(state: SimState): ItemId | null {
  if (dealt(state)) return null;
  const luck = (id: ItemId): number => dayRoll(state.day, 400 + ITEM_IDS.indexOf(id));
  const left = ITEM_IDS.filter(id => itemOf(id).price >= CHEAPEST_DEAL && !taken(state, id) && fits(state, id));
  return left.length ? left.reduce((best, id) => luck(id) > luck(best) ? id : best) : null;
}

const tidy = (price: number): number => price < 300 ? Math.round(price) : Math.round(price / 10) * 10;

export interface Price { now: number; was: number; why: 'deal' | 'sale' | 'season' | null }

/** The larger of the two reductions counts, and never both. */
export function priceOf(state: SimState, id: ItemId): Price {
  const { price, seasons } = itemOf(id);
  const season = seasons?.[seasonOf(state.day).id] ?? 1;
  const off = Math.max(dealOf(state) === id ? DEAL_OFF : 0, saleOn(state.day)?.off ?? 0);
  const now = tidy(price * season * (1 - off));
  return { now, was: Math.max(price, tidy(price * season)), why: off ? off === DEAL_OFF ? 'deal' : 'sale' : season < 1 ? 'season' : null };
}

// --- Buying ---

/** The last bicycle leaves then, and the first one arrives with the milk. */
const [LAST_ORDERS, MORNING, WITHIN] = [19 * 60 + 30, 7 * 60 + 15, 25];

export const onItsWay = ({ life: { flat } }: SimState, id: ItemId): boolean => flat.orders.some(order => order.id === id) || flat.boxes.some(box => box.id === id);

/** Every eleventh parcel or so, never his first, and never more than four times in a life. */
function slipOf(state: SimState, id: ItemId): Order['slip'] {
  const { owned, orders, slips } = state.life.flat;
  if (itemOf(id).part === 'scooter' || itemOf(id).days === 0 || owned.length < 3 || slips >= 4) return null;
  const roll = dayRoll(state.day, 300 + ITEM_IDS.indexOf(id) + orders.length);
  return roll < 0.05 ? 'wrong' : roll < 0.1 ? 'late' : null;
}

/** When it will be at the door, if nothing happens to it. */
export function arrival({ day, minuteOfDay }: Pick<SimState, 'day' | 'minuteOfDay'>, id: ItemId): { day: number; minute: number } {
  const { days } = itemOf(id);
  if (!days && minuteOfDay >= 6 * 60 && minuteOfDay < LAST_ORDERS) return { day, minute: Math.floor(minuteOfDay) + WITHIN };
  // The first milk of a night that has already begun is still this morning's.
  const from = !days && minuteOfDay < 6 * 60 ? day : day + Math.max(1, days);
  return { day: from, minute: MORNING };
}

export type Problem = 'yours' | 'coming' | 'gone' | 'cash';

export function problem(state: SimState, id: ItemId): Problem | null {
  if (bought(state, id)) return 'yours';
  if (onItsWay(state, id)) return 'coming';
  if (!fits(state, id)) return 'gone';
  return state.balanceInr < priceOf(state, id).now ? 'cash' : null;
}

function placeOrder(state: SimState, id: ItemId): SimState {
  const { flat } = state.life;
  const slip = slipOf(state, id);
  const dealtOn = dealOf(state) === id ? state.day : flat.dealtOn;
  return patchLife(state, 'flat', { orders: [...flat.orders, { id, ...arrival(state, id), slip }], slips: flat.slips + Number(!!slip), dealtOn });
}

export function order(state: SimState, id: ItemId): SimState {
  return problem(state, id) ? state : placeOrder(money(state, -priceOf(state, id).now), id);
}

/** The bank is not interested in curtains. */
const LOANS_FROM = 3500;
export const mayBorrow = (id: ItemId): boolean => itemOf(id).price >= LOANS_FROM;

export const plans = (state: SimState, id: ItemId): Quote[] => mayBorrow(id) ? quotes(state, 'goods', priceOf(state, id).now) : [];

export function orderOnLoan(state: SimState, id: ItemId, weeks: number): SimState {
  if (taken(state, id) || !fits(state, id) || !mayBorrow(id)) return state;
  const signed = buyOnLoan(state, { kind: 'goods', price: priceOf(state, id).now, weeks, label: itemOf(id).label, asset: assetOf(id) });
  return signed === state ? state : placeOrder(signed, id);
}

/** What the auction took can be bought again, like anything else. */
export function forgetLost(state: SimState): SimState {
  const gone = state.life.flat.owned.filter(isItem).filter(id => holding(state, assetOf(id)) === 'lost');
  if (!gone.length) return state;
  const lost = state.life.loans.lost.filter(asset => !gone.some(id => assetOf(id) === asset));
  return patchLoans(patchLife(state, 'flat', { owned: state.life.flat.owned.filter(id => !gone.includes(id as ItemId)) }), { lost });
}

// --- The door ---

const due = ({ day, minuteOfDay }: SimState, order: Order): boolean => order.day < day || (order.day === day && order.minute <= minuteOfDay);

export const anythingDue = (state: SimState): boolean => state.life.flat.orders.some(order => due(state, order));

export interface Arrivals {
  state: SimState;
  /** Left at his door. */
  boxes: ItemId[];
  /** Fitted to the scooter by the boy from Motor Works. */
  fitted: ItemId[];
  /** Will be a day late, with something off for the wait. */
  late: { id: ItemId; back: number }[];
}

const APOLOGY = { late: 0.1, wrong: 0.1 } as const;
const sorry = (id: ItemId, share: number): number => Math.max(20, Math.round(itemOf(id).price * share / 10) * 10);

/** Everything that has reached him since the last time somebody looked. */
export function arrive(before: SimState): Arrivals {
  const { orders } = before.life.flat;
  const now = orders.filter(order => due(before, order) && isItem(order.id));
  const waiting = orders.filter(order => !due(before, order));
  const late = now.filter(({ slip }) => slip === 'late').map(({ id }) => ({ id: id as ItemId, back: sorry(id as ItemId, APOLOGY.late) }));
  const here = now.filter(({ slip }) => slip !== 'late');
  const parcels = here.filter(({ id }) => itemOf(id as ItemId).part === 'room');
  const fitted = here.map(({ id }) => id as ItemId).filter(id => itemOf(id).part === 'scooter');
  let state = patchLife(before, 'flat', {
    orders: [...waiting, ...late.map(({ id }): Order => ({ id, day: before.day + 1, minute: MORNING, slip: null }))],
    boxes: [...before.life.flat.boxes, ...parcels.map(({ id, slip }) => ({ id, wrong: slip === 'wrong' }))],
  });
  for (const { back } of late) state = { ...state, balanceInr: state.balanceInr + back };
  for (const id of fitted) state = settle(state, id);
  return { state, boxes: parcels.map(({ id }) => id as ItemId), fitted, late };
}

/** It is his now, and in use at once. New things please him for a moment, and useful ones for longer. */
function settle(state: SimState, id: ItemId): SimState {
  const { flat } = state.life;
  const { slot, part, price } = itemOf(id);
  const look = slot ? { ...flat.look, [slot]: id } : flat.look;
  const his = patchLife(state, 'flat', { owned: [...flat.owned, id], look });
  return applyEffects(track(his, part === 'room' ? 'furniture' : 'upgrades'), { fun: Math.min(12, 3 + Math.round(Math.sqrt(price) / 9)) });
}

export interface Unpacked { state: SimState; id: ItemId; wrong: boolean; back: number }

/** Opens the box on top. In a wrong one is somebody else’s order, and the right thing comes tomorrow. */
export function unpack(before: SimState): Unpacked | null {
  const { flat } = before.life;
  const [box, ...boxes] = flat.boxes;
  if (!box || !isItem(box.id)) return null;
  const opened = patchLife(before, 'flat', { boxes });
  if (!box.wrong) return { state: settle(opened, box.id), id: box.id, wrong: false, back: 0 };
  const back = sorry(box.id, APOLOGY.wrong);
  const again: Order = { id: box.id, day: before.day + 1, minute: MORNING, slip: null };
  return { state: { ...patchLife(opened, 'flat', { orders: [...flat.orders, again] }), balanceInr: before.balanceInr + back }, id: box.id, wrong: true, back };
}

/** Puts another of his curtains up, or takes the sticker off again. */
export function use(state: SimState, id: ItemId): SimState {
  const { slot } = itemOf(id);
  if (!slot || !bought(state, id)) return state;
  const { look } = state.life.flat;
  return patchLife(state, 'flat', { look: { ...look, [slot]: look[slot] === id ? '' : id } });
}

/** Nothing left to put up, unpack or save for. */
export const complete = (state: SimState): boolean => belongings(state).length === ITEM_IDS.length;
