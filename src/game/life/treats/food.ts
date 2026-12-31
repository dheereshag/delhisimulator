import { seasonOf, type SeasonId } from '../../calendar.ts';
import { advanceMinutes, isSunday } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { dayRoll, raining } from '../../weather.ts';
import { appetite, eat, type Plate } from '../body.ts';
import { applyEffects, money } from '../effects.ts';
import { awayOn, SELLERS, type StallId } from './away.ts';
import { patchToday, patchTreats, todayOf, treatsOf } from './state.ts';

// --- Six stalls and who stands behind them ---

export interface Stall {
  name: string;
  seller: string;
  /** Hours of the day, the end after midnight is never. */
  open: readonly [from: number, to: number];
  /** Nobody can do this in the rain. */
  dry?: boolean;
}

export const STALLS = {
  chole: { name: 'the chickpea stall', seller: 'Harnam', open: [11, 23] },
  momo: { name: 'the momo stall', seller: 'Tenzin', open: [12, 23] },
  golgappa: { name: 'the water puff cart', seller: 'The Professor', open: [15.5, 22.5], dry: true },
  kulfi: { name: 'the ice cream cart', seller: 'Nafisa', open: [12.5, 23] },
  jalebi: { name: 'the syrup pan', seller: 'Govardhan', open: [16, 23] },
  paan: { name: 'the betel leaf stall', seller: 'Banke', open: [17, 23.5] },
} as const satisfies Record<StallId, Stall>;
export { SELLERS as STALL_IDS, type StallId };

export interface Dish {
  stall: StallId;
  /** As it is written on the menu. */
  label: string;
  /** In the middle of a sentence. */
  short: string;
  price: number;
  minutes: number;
  hp: number;
  energy: number;
  fun: number;
  /** Servings of room it takes up. */
  fill: number;
  plate: Plate;
  /** Asks him how hot. */
  spicy?: boolean;
  /** Puts out a fire. */
  cool?: boolean;
  puffs?: number;
  seasons?: readonly SeasonId[];
}

const street = (rich: number, protein: number, meal = false): Plate => ({ rich, protein, meal, street: true });

const MENU = {
  bread: { stall: 'chole', label: 'Chickpea curry and fried bread', short: 'chickpeas and fried bread', price: 90, minutes: 12, hp: 22, energy: 8, fun: 9, fill: 2, plate: street(3, 1, true), spicy: true },
  flatbread: { stall: 'chole', label: 'Potato flatbread with butter', short: 'a potato flatbread', price: 60, minutes: 9, hp: 16, energy: 7, fun: 6, fill: 1.5, plate: street(2, 1, true) },
  lassi: { stall: 'chole', label: 'Lassi, sweet yoghurt in a clay cup', short: 'a lassi', price: 40, minutes: 4, hp: 6, energy: 3, fun: 6, fill: 0.6, plate: street(0.8, 1), cool: true },
  momos: { stall: 'momo', label: 'Steamed momos, eight dumplings', short: 'steamed momos', price: 60, minutes: 7, hp: 12, energy: 5, fun: 8, fill: 1, plate: street(0.6, 1), spicy: true },
  crisp: { stall: 'momo', label: 'Fried momos', short: 'fried momos', price: 80, minutes: 8, hp: 14, energy: 5, fun: 11, fill: 1.2, plate: street(1.8, 1), spicy: true },
  soup: { stall: 'momo', label: 'Noodle soup with an egg', short: 'noodle soup', price: 110, minutes: 12, hp: 21, energy: 9, fun: 7, fill: 1.8, plate: street(0.6, 2, true) },
  puffs: { stall: 'golgappa', label: 'Spiced water puffs, six', short: 'a plate of water puffs', price: 30, minutes: 4, hp: 3, energy: 1, fun: 12, fill: 0.4, plate: street(0.6, 0), spicy: true, puffs: 6 },
  crisps: { stall: 'golgappa', label: 'Crisps under yoghurt and chutney', short: 'crisps under yoghurt', price: 50, minutes: 6, hp: 7, energy: 3, fun: 8, fill: 0.8, plate: street(1.2, 0), cool: true },
  kulfi: { stall: 'kulfi', label: 'Kulfi, milk ice cream on a stick', short: 'a kulfi', price: 40, minutes: 4, hp: 3, energy: 2, fun: 9, fill: 0.5, plate: street(1, 0), cool: true },
  falooda: { stall: 'kulfi', label: 'Rose ice cream with noodles in it', short: 'rose ice cream with noodles', price: 80, minutes: 7, hp: 7, energy: 4, fun: 13, fill: 1, plate: street(2, 0), cool: true },
  spirals: { stall: 'jalebi', label: 'Syrup spirals, hot from the pan', short: 'syrup spirals', price: 40, minutes: 5, hp: 4, energy: 7, fun: 11, fill: 0.7, plate: street(2, 0) },
  carrot: { stall: 'jalebi', label: 'Carrot pudding, winter only', short: 'carrot pudding', price: 70, minutes: 6, hp: 10, energy: 6, fun: 11, fill: 1, plate: street(1.6, 0), seasons: ['smog', 'winter'] },
  milk: { stall: 'jalebi', label: 'Milk dumplings in syrup, two', short: 'milk dumplings', price: 50, minutes: 4, hp: 5, energy: 5, fun: 10, fill: 0.7, plate: street(2, 0), seasons: ['spring', 'summer', 'monsoon'] },
  leaf: { stall: 'paan', label: 'Sweet betel leaf, for after dinner', short: 'a sweet betel leaf', price: 25, minutes: 3, hp: 1, energy: 0, fun: 6, fill: 0.1, plate: { rich: 0.2, protein: 0 } },
  fire: { stall: 'paan', label: 'Betel leaf, on fire', short: 'a burning betel leaf', price: 80, minutes: 3, hp: 0, energy: 2, fun: 15, fill: 0.1, plate: { rich: 0.2, protein: 0 } },
} as const satisfies Record<string, Dish>;
export type DishId = keyof typeof MENU;
export const DISH_IDS = Object.keys(MENU) as DishId[];
export const dishOf = (id: DishId): Dish => MENU[id];

export const servedAt = (stall: StallId, day: number): DishId[] =>
  DISH_IDS.filter(id => dishOf(id).stall === stall && (dishOf(id).seasons?.includes(seasonOf(day).id) ?? true));

// --- What kind of evening it is ---

export type Shut = 'away' | 'early' | 'late' | 'rain';

/** Why a stall is not serving, or null when it is. */
export function shut({ day, minuteOfDay }: Pick<SimState, 'day' | 'minuteOfDay'>, id: StallId): Shut | null {
  const { open: [from, to], dry }: Stall = STALLS[id];
  const hour = minuteOfDay / 60;
  if (awayOn(day) === id) return 'away';
  if (hour < 5 || hour >= to) return 'late';
  if (hour < from) return 'early';
  return dry && raining(day, minuteOfDay) ? 'rain' : null;
}

/** Everybody makes one thing better than usual, one day at a time. */
export function dishOfTheDay(day: number): DishId {
  const list = DISH_IDS.filter(id => servedAt(dishOf(id).stall, day).includes(id) && dishOf(id).stall !== awayOn(day) && id !== 'leaf');
  return list[Math.floor(dayRoll(day, 413) * list.length)];
}

const TREAT = { off: 0.25, fun: 3 } as const;
export const priceOf = (id: DishId, day: number): number => {
  const { price } = MENU[id];
  return dishOfTheDay(day) === id ? Math.round(price * (1 - TREAT.off) / 5) * 5 : price;
};

const bump = (hour: number, middle: number, width: number): number => Math.max(0, 1 - Math.abs(hour - middle) / width);

/** People ahead of him. Worst at half past one and at half past eight, and always where the special is. */
export function queueAt({ day, minuteOfDay }: Pick<SimState, 'day' | 'minuteOfDay'>, id: StallId): number {
  const hour = minuteOfDay / 60;
  const rush = 3 * bump(hour, 13.5, 1.6) + 4.5 * bump(hour, 20.5, 2.6);
  const crowd = rush * (isSunday(day) ? 1.4 : 1) * (0.5 + dayRoll(day * 24 + Math.floor(hour), 414 + SELLERS.indexOf(id)));
  const special = dishOf(dishOfTheDay(day)).stall === id ? 1.5 : 0;
  return Math.min(8, Math.round((crowd + special) * (raining(day, minuteOfDay) ? 0.3 : 1)));
}

export const waitFor = (people: number): number => Math.round(people * 1.5);

// --- The card ---

/** The Food Street Traders' card: one stamp from each stall a day, and the ninth plate is free. */
export const STAMPS = 8;

const visited = (state: SimState, stall: StallId): boolean => DISH_IDS.some(id => dishOf(id).stall === stall && (todayOf(state).eaten[id] ?? 0) > 0);

function stamp(state: SimState): SimState {
  const { stamps, cards } = treatsOf(state);
  return stamps + 1 < STAMPS ? patchTreats(state, { stamps: stamps + 1 }) : patchTreats(state, { stamps: 0, cards: cards + 1 });
}

// --- Chilli ---

export const SPICE = [
  { label: 'Mild', needs: 0 },
  { label: 'Proper', needs: 22 },
  { label: 'As hot as they eat it themselves', needs: 60 },
] as const;
export type Spice = 0 | 1 | 2;

/** 0 is comfortable and 1 is a man looking for a tap. */
export const burn = (state: SimState, spice: Spice): number => Math.min(1, Math.max(0, SPICE[spice].needs - treatsOf(state).heat) / 45);

// --- Regret ---

export const COURAGE = 9;
/** Nobody has ever regretted the ninth before eating the tenth. */
export const regretChance = (puffs: number): number => Math.min(0.75, Math.max(0, puffs - COURAGE) * 0.11);

const FULL = 4;
/** How much good another plate can do somebody who has already had these. */
export const room = (full: number): number => full < FULL ? 1 : full < FULL + 2 ? 0.45 : 0.15;

export interface Order { dish: DishId; spice?: Spice; free?: boolean }

export interface Meal {
  hp: number;
  energy: number;
  fun: number;
  burn: number;
  regret: boolean;
  stamped: boolean;
  /** This stamp filled the card. */
  card: boolean;
  first: boolean;
  /** That was the last dish on the street he had not tasted. */
  all: boolean;
  stuffed: boolean;
}

export const affordable = (state: SimState, { dish, free }: Order): boolean => free ? treatsOf(state).cards > 0 : state.balanceInr >= priceOf(dish, state.day);

function season(id: DishId, day: number): number {
  const now = seasonOf(day).id;
  if (id === 'soup') return now === 'winter' || now === 'monsoon' ? 1.6 : 1;
  return dishOf(id).stall === 'kulfi' ? now === 'summer' ? 1.4 : now === 'winter' ? 0.8 : 1 : 1;
}

/** What one plate does to him today, before he has eaten it. */
export function promise(state: SimState, dish: DishId, spice: Spice = 0): Pick<Meal, 'hp' | 'energy' | 'fun' | 'burn' | 'stuffed'> {
  const { hp, energy, fun, spicy } = dishOf(dish);
  const today = todayOf(state);
  const space = room(today.full);
  const again = [1, 0.5][today.eaten[dish] ?? 0] ?? 0.2;
  const hot = spicy ? burn(state, spice) : 0;
  const after = dish === 'leaf' && today.full >= 1.5 ? 1.6 : 1;
  const special = dishOfTheDay(state.day) === dish ? TREAT.fun : 0;
  return {
    hp: Math.round(hp * space / appetite(state) - 5 * hot), energy: Math.round(energy * space - 6 * hot),
    fun: Math.round((fun * season(dish, state.day) * after + special + (spicy ? spice * 2 : 0)) * again * (0.4 + 0.6 * space)),
    burn: hot, stuffed: space < 1,
  };
}

/** One plate, paid for, waited for and eaten. `roll` decides about the tenth puff. */
export function order(state: SimState, { dish, spice = 0, free = false }: Order, roll: number): { state: SimState; meal: Meal } {
  if (!affordable(state, { dish, free })) throw RangeError('He cannot pay for that');
  const { stall, minutes, puffs = 0, fill, plate, spicy } = dishOf(dish);
  const cost = free ? 0 : priceOf(dish, state.day);
  const given = promise(state, dish, spice);
  const before = treatsOf(state);
  const today = todayOf(state);
  const eaten = today.puffs + puffs;
  const meal: Meal = {
    ...given, regret: puffs > 0 && roll < regretChance(eaten), stamped: !free && !visited(state, stall), card: false,
    first: !before.tried.includes(dish), all: false,
  };
  meal.card = meal.stamped && before.stamps + 1 === STAMPS;
  let next = advanceMinutes(money(state, -cost), minutes + waitFor(queueAt(state, stall)));
  next = applyEffects(eat(next, plate), { hp: meal.hp, energy: meal.energy, fun: meal.fun, stats: { streetFood: 1, golgappas: puffs } });
  // The plate belongs to the day he ordered it on, even if the queue took him past midnight.
  next = patchTreats(next, {
    today: { ...today, eaten: { ...today.eaten, [dish]: (today.eaten[dish] ?? 0) + 1 }, full: today.full + fill, puffs: eaten },
    tried: meal.first ? [...before.tried, dish] : before.tried, visits: { ...before.visits, [stall]: (before.visits[stall] ?? 0) + 1 },
    heat: spicy ? Math.min(100, before.heat + spice * (before.heat < SPICE[spice].needs + 15 ? 2.5 : 0.4)) : before.heat,
    spice: spicy ? spice : before.spice, cards: before.cards - Number(free),
  });
  meal.all = meal.first && treatsOf(next).tried.length === DISH_IDS.length;
  if (meal.stamped) next = stamp(next);
  if (meal.all) next = applyEffects(next, { xp: { charm: 60 }, fun: 10 });
  return { state: meal.regret ? regret(next) : next, meal };
}

/** Twenty minutes nobody talks about. */
export const regret = (state: SimState): SimState => applyEffects(advanceMinutes(state, 20), { hp: -8, energy: -12, fun: -6 });

/** Puffs eaten for glory count as well. */
export const swallowed = (state: SimState, puffs: number): SimState => patchToday(state, { puffs: todayOf(state).puffs + puffs });
