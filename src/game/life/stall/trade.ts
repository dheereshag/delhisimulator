import { festivalOn } from '../../calendar.ts';
import type { SimState } from '../../types.ts';
import { dayRoll, skyAt, temperatureAt } from '../../weather.ts';
import { money } from '../effects.ts';
import { patchLife } from '../index.ts';
import type { Stall, Till } from '../stall.ts';
import { track } from '../stats.ts';
import { has, helperOf, pitchOf, PRICES, rentOf, SUPPLIES, type SupplyId } from './gear.ts';
import { reviewOf } from './reviews.ts';

/** Cups one pair of hands makes in an hour on one stove. */
const HANDS = 13;
const SECOND_STOVE = { hands: 1.75, crowd: 1.72 } as const;
const TOGETHER = 1.4;
/** Gas, sugar and washing-up for one cup, and what is left of a samosa. */
const SUNDRY = 0.6;
const SNACK = { share: 0.16, clear: 6 } as const;
const LEDGER = 28;

export const stallOf = (state: SimState): Stall => state.life.stall;
export const patchStall = (state: SimState, change: Partial<Stall>): SimState => patchLife(state, 'stall', change);

// --- Who comes ---

/** Cold and rain sell chai. Heat sells it too, to about half as many people, unless there is lemon water. */
function weatherFactor(stall: Stall, day: number, hour: number): number {
  const minute = hour * 60 + 30;
  const { rain } = skyAt(day, minute);
  const degrees = temperatureAt(day, minute);
  const cold = Math.max(0, Math.min(1, (22 - degrees) / 12));
  const hot = Math.max(0, Math.min(1, (degrees - 30) / 9));
  const wet = rain > 0.15 ? has(stall, 'awning') ? 1.12 : 0.88 : 1;
  return (1 + cold * 0.24) * (1 - hot * (has(stall, 'icebox') ? 0.16 : 0.46)) * wet;
}

const boosted = ({ boost }: Stall, day: number): Stall['boost'] => boost && boost.until >= day ? boost : null;

/** What a cup costs today: his price, or a lower one that he has promised for a few days. */
export const priceOn = (stall: Stall, day: number): number => Math.min(stall.price, boosted(stall, day)?.price ?? Infinity);

/** 1 at the fair price, and always fewer people for more money. */
const priceFactor = (stall: Stall, price: number): number => Math.exp(-pitchOf(stall).tight * (price - PRICES.fair));

function charm(stall: Stall, hour: number): number {
  const extra = [has(stall, 'bench') && 0.05, has(stall, 'board') && 0.03, has(stall, 'sign') && 0.03, has(stall, 'speaker') && 0.04, has(stall, 'lights') && hour >= 18 && 0.12];
  return extra.reduce<number>((sum, more) => sum + (more || 0), 1);
}

/** Cups people would drink in this hour if nobody ever ran out, before chance has a word. */
export function wanted(stall: Stall, day: number, hour: number, price = priceOn(stall, day)): number {
  const pitch = pitchOf(stall);
  if (hour < pitch.from || hour >= pitch.to) return 0;
  const known = 0.68 + stall.reputation / 100 * 0.55;
  const festival = festivalOn(day) ? 1.35 : 1;
  const boost = boosted(stall, day)?.factor ?? 1;
  const stove = has(stall, 'stove') ? SECOND_STOVE.crowd : 1;
  return pitch.crowd(hour, day % 7) * known * charm(stall, hour) * stove * weatherFactor(stall, day, hour) * priceFactor(stall, price) * festival * boost;
}

/** Whether the helper stands there in this hour. A sulking one opens late. */
export function staffed(stall: Stall, day: number, hour: number): boolean {
  const helper = helperOf(stall);
  if (!helper || stall.staff!.off === day) return false;
  const late = stall.staff!.mood < 35 && hour === pitchOf(stall).from;
  return !late && !helper.away?.(day % 7, hour);
}

function hands(stall: Stall, day: number, hour: number, manned: boolean): number {
  const helper = staffed(stall, day, hour) ? helperOf(stall)! : null;
  const stoves = has(stall, 'stove') ? SECOND_STOVE.hands : 1;
  const slow = stall.staff && stall.staff.mood < 35 ? 0.8 : 1;
  const pace = helper ? helper.pace * slow * (manned ? TOGETHER : 1) : manned ? 1 : 0;
  return HANDS * stoves * pace;
}

/** Cups he may expect to sell on a whole day, if there is milk. */
export function forecast(state: SimState, day: number, price = priceOn(stallOf(state), day)): number {
  const stall = stallOf(state);
  const { from, to } = pitchOf(stall);
  let cups = 0;
  for (let hour = from; hour < to; hour++) cups += Math.min(wanted(stall, day, hour, price), hands(stall, day, hour, !stall.staff));
  return Math.round(cups);
}

/** What a cup leaves after milk, tea and ginger. */
const costOfCup = (): number => SUNDRY + Object.values(SUPPLIES).reduce((sum, { price, cups }) => sum + price / cups, 0);

export function forecastProfit(state: SimState, day: number, price = priceOn(stallOf(state), day)): number {
  const stall = stallOf(state);
  const cups = forecast(state, day, price);
  const snacks = has(stall, 'samosa') ? cups * SNACK.share * SNACK.clear : 0;
  return Math.round(cups * (price - costOfCup()) + snacks - rentOf(stall) - (stall.staff?.wage ?? 0));
}

// --- What is sold ---

/** Takes cups out of the tins and money in, as far as milk and tea reach. */
export function sell(stall: Stall, cups: number, asked = cups): Stall {
  const waste = helperOf(stall)?.waste ?? 0;
  const sold = Math.floor(Math.min(cups, stall.milk / (1 + waste), stall.tea));
  const snacks = has(stall, 'samosa') ? sold * SNACK.share * SNACK.clear : 0;
  const { till } = stall;
  const price = priceOn(stall, till.day);
  return {
    ...stall,
    milk: Math.max(0, stall.milk - sold * (1 + waste)), tea: Math.max(0, stall.tea - sold), ginger: Math.max(0, stall.ginger - sold),
    till: { ...till, cups: till.cups + sold, takings: till.takings + sold * (price - SUNDRY) + snacks, asked: till.asked + sold * price, missed: till.missed + Math.max(0, Math.round(asked - sold)) },
  };
}

/** The wage is for a whole day, and earned hour by hour. */
function wageAt(stall: Stall, day: number, hour: number): number {
  const { from, to } = pitchOf(stall);
  return staffed(stall, day, hour) ? stall.staff!.wage / (to - from) : 0;
}

function hourOf(stall: Stall, day: number, hour: number, manned: boolean): Stall {
  const able = hands(stall, day, hour, manned);
  const next = { ...stall, till: { ...stall.till, hour: hour + 1, wages: stall.till.wages + wageAt(stall, day, hour) } };
  if (!able) return next;
  const luck = 0.82 + dayRoll(day, 700 + hour) * 0.36;
  const ginger = stall.ginger > 0 ? 1 : 0.86;
  const asked = Math.round(wanted(stall, day, hour) * luck * ginger);
  const sold = sell(next, Math.min(asked, Math.round(able)), asked);
  return { ...sold, till: { ...sold.till, open: sold.till.open + 1 } };
}

// --- The end of a day ---

export const newTill = (stall: Pick<Stall, 'spot'>, day: number): Till =>
  ({ day, hour: pitchOf(stall).from, cups: 0, missed: 0, takings: 0, asked: 0, wages: 0, open: 0, stars: 0 });

/** What people will think of the place if it goes on like today. */
function deserved(stall: Stall): number {
  const { till, price, upgrades } = stall;
  const missed = till.missed / Math.max(1, till.missed + till.cups);
  const paid = till.asked && till.cups ? till.asked / till.cups : price;
  const dear = Math.max(-4, paid - PRICES.fair);
  return 38 + upgrades.length * 2.5 + (helperOf(stall)?.kind ?? 5) + till.stars * 6 - missed * 45 - dear * 3.2 - (stall.ginger > 0 ? 0 : 6);
}

function talkedAbout(stall: Stall): number {
  if (!stall.till.open) return Math.max(5, stall.reputation - 1);
  const next = stall.reputation + (deserved(stall) - stall.reputation) * 0.08;
  return Math.max(0, Math.min(100, next));
}

/** What the milkman and the grocer leave on trust, so that an empty pocket is not the end of the stall. */
const TRUST: Record<SupplyId, number> = { milk: 2, tea: 1, ginger: 0 };

/** Milk every morning, and tea and ginger up to what he keeps, as far as the money goes. */
export function deliver(state: SimState): SimState {
  let next = state;
  for (const id of ['milk', 'tea', 'ginger'] as const) {
    const { price, cups } = SUPPLIES[id];
    const stall = stallOf(next);
    const packs = id === 'milk' ? stall.order.milk : Math.max(0, stall.order[id] - Math.floor(stall[id] / cups));
    const bought = Math.min(packs, Math.floor(next.balanceInr / price));
    const left = Math.max(bought, Math.min(packs, TRUST[id]));
    if (left > 0) next = patchStall(money(next, -bought * price), { [id]: stall[id] + left * cups });
  }
  return next;
}

/** A helper who is worked every day and never thanked gets tired of it. */
function moodAfter({ staff, till }: Stall, paid: boolean): number {
  const tired = till.cups > 140 ? 2.6 : 1.8;
  const pull = (58 - staff!.mood) * 0.06;
  return Math.max(0, Math.min(100, staff!.mood - tired + pull - (paid ? 0 : 25)));
}

/** Rent and wages out of the tin, then out of his pocket, but never more than is in it. */
function settle(state: SimState): SimState {
  const stall = stallOf(state);
  const { till, staff } = stall;
  const net = Math.round(till.takings - rentOf(stall) - till.wages);
  const paid = state.balanceInr + net >= 0;
  const next = money(state, Math.max(net, -Math.max(0, state.balanceInr)));
  return staff ? patchStall(next, { staff: { ...staff, mood: moodAfter(stall, paid) } }) : next;
}

/** Closing time: one line in the book, and tomorrow’s milk. */
function closeDay(state: SimState): SimState {
  const before = stallOf(state);
  const { till } = before;
  const settled = settle(state);
  // Nobody opened, so the milkman walks on. What is left of today’s milk is sour by morning either way.
  const attended = till.open > 0 || before.staff !== null;
  const emptied = patchStall(settled, { milk: 0, reputation: talkedAbout(before) });
  const stocked = attended ? deliver(emptied) : emptied;
  const profit = stocked.balanceInr - state.balanceInr;
  const line = { day: till.day, cups: till.cups, profit, missed: till.missed, stock: emptied.balanceInr - stocked.balanceInr };
  const review = reviewOf(before);
  const booked = patchStall(stocked, {
    till: newTill(before, till.day + 1),
    ledger: [...before.ledger, line].slice(-LEDGER),
    reviews: review ? [review, ...before.reviews].slice(0, 6) : before.reviews,
  });
  return track(track(booked, 'cupsSold', till.cups), 'stallProfit', profit);
}

/** Settles every hour that has gone by since the last time, a night or a week included. `manned` says he stood there himself. */
export function catchUp(state: SimState, manned = false): SimState {
  if (!stallOf(state).owned) return state;
  let next = state;
  for (;;) {
    const stall = stallOf(next);
    const { day, hour } = stall.till;
    const past = day < state.day;
    if (day > state.day) return next;
    if (hour >= pitchOf(stall).to) {
      if (!past && state.minuteOfDay < pitchOf(stall).to * 60) return next;
      next = closeDay(next);
    } else if (past || (hour + 1) * 60 <= state.minuteOfDay) next = patchStall(next, hourOf(stall, day, hour, manned));
    else return next;
  }
}

/** The whole day at the counter, for whoever wants to know what is in the tin now. */
export const inTheTin = ({ till }: Stall): number => Math.round(till.takings);

export const lastWeek = ({ ledger }: Stall): Stall['ledger'] => ledger.slice(-7);

/** More of something at once, from the shop around the corner, for a little more money. */
export const FETCH = { milk: 75, tea: 140, ginger: 30 } as const satisfies Record<SupplyId, number>;
export function fetch(state: SimState, id: SupplyId): SimState {
  if (state.balanceInr < FETCH[id]) return state;
  const stall = stallOf(state);
  return patchStall(money(state, -FETCH[id]), { [id]: stall[id] + SUPPLIES[id].cups });
}
