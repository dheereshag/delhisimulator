import type { SimState } from '../../types.ts';
import { advanceMinutes } from '../../simulation.ts';
import { applyEffects, money } from '../effects.ts';
import { patchLife } from '../index.ts';
import { stat } from '../stats.ts';
import type { Till } from '../stall.ts';
import { HELPERS, OPENING, PITCHES, pitchOf, PRACTICE, PRICES, SUPPLIES, UPGRADES, type HelperId, type SpotId, type SupplyId, type UpgradeId } from './gear.ts';
import { catchUp, deliver, newTill, patchStall, sell, stallOf } from './trade.ts';

// --- Helping Raghu ---

export const HELP = { least: 50, most: 100, minutes: 45, left: 15, good: 670 } as const;

const playedToday = (state: SimState, what: string): boolean => state.life.records.playedOn[what] === state.day;
const mark = (state: SimState, what: string): SimState =>
  patchLife(state, 'records', { playedOn: { ...state.life.records.playedOn, [what]: state.day } });

export const helpedToday = (state: SimState): boolean => playedToday(state, 'rush');
/** Written down before the first glass, so that starting again does not start the day again. */
export const beginHelping = (state: SimState): SimState => mark(state, 'rush');

export interface RushOutcome { finished: boolean; score: number; stars: number; cups: number; tips: number }

export const helpPay = (score: number): number =>
  Math.round((HELP.least + (HELP.most - HELP.least) * Math.min(1, score / HELP.good)) / 10) * 10;

function played(state: SimState, minutes: number, outcome: RushOutcome): SimState {
  const later = applyEffects(advanceMinutes(state, minutes), { energy: -minutes / 6, stats: poured(outcome) ? { rushes: 1 } : {} });
  return patchLife(later, 'records', { rushBest: Math.max(later.life.records.rushBest, outcome.score) });
}

/** Standing behind a counter with folded hands is not a rush: no wage, and no practice. */
const poured = ({ finished, cups }: RushOutcome): boolean => finished && cups > 0;

/** A shift at Raghu’s. The first of the day is paid, the others are for the love of it. */
export function settleHelp(state: SimState, outcome: RushOutcome, paid: boolean): SimState {
  if (!poured(outcome)) return played(state, HELP.left, outcome);
  const after = played(state, HELP.minutes, outcome);
  if (!paid) return applyEffects(after, { fun: 3 });
  return applyEffects(after, { cash: helpPay(outcome.score), fun: 6 + outcome.stars * 2, xp: { cooking: 8 + outcome.stars * 3 }, friends: { chai_tapri: 8 + outcome.stars * 4 } });
}

// --- Taking over a stall ---

export const practised = (state: SimState): boolean => stat(state, 'rushes') >= PRACTICE;
export const canOpen = (state: SimState): boolean => !stallOf(state).owned && practised(state) && state.balanceInr >= OPENING;

/** An empty tin for the rest of today, or for tomorrow when that place has closed. */
function tillAt({ day, minuteOfDay }: SimState, spot: SpotId): Till {
  const { from, to } = PITCHES[spot];
  const hour = Math.floor(minuteOfDay / 60);
  return hour < to ? { ...newTill({ spot }, day), hour: Math.max(from, hour) } : newTill({ spot }, day + 1);
}

/** The cart, the stove, and enough of everything for the first day. */
export function openStall(state: SimState): SimState {
  if (!canOpen(state)) return state;
  return patchStall(money(state, -OPENING), {
    owned: true, since: state.day, spot: 'market', spots: ['market'], milk: 100, tea: 240, ginger: 160, reputation: 30,
    till: tillAt(state, 'market'),
  });
}

export function canUpgrade(state: SimState, id: UpgradeId): boolean {
  const stall = stallOf(state);
  return stall.owned && !stall.upgrades.includes(id) && state.balanceInr >= UPGRADES[id].price;
}

export function upgrade(state: SimState, id: UpgradeId): SimState {
  if (!canUpgrade(state, id)) return state;
  return patchStall(money(state, -UPGRADES[id].price), { upgrades: [...stallOf(state).upgrades, id] });
}

/** Capitals and digits are all that the painter can do. */
export const paintable = (name: string): string => name.toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/ +/g, ' ').trim().slice(0, 12);
export const rename = (state: SimState, name: string): SimState =>
  paintable(name) ? patchStall(state, { name: paintable(name) }) : state;

const CART_MAN = 500;
export const moveCost = (state: SimState, spot: SpotId): number => stallOf(state).spots.includes(spot) ? CART_MAN : PITCHES[spot].deposit;
export const welcomeAt = (state: SimState, spot: SpotId): boolean =>
  stallOf(state).spots.includes(spot) || stallOf(state).reputation >= PITCHES[spot].known;

export function move(before: SimState, spot: SpotId): SimState {
  const state = catchUp(before);
  const { owned, spot: old, spots, till } = stallOf(state);
  const cost = moveCost(state, spot);
  if (!owned || old === spot || !welcomeAt(state, spot) || state.balanceInr < cost) return before;
  const { from } = PITCHES[spot];
  const hour = till.day > state.day ? from : Math.max(from, Math.floor(state.minuteOfDay / 60));
  return patchStall(money(state, -cost), { spot, spots: [...new Set([...spots, spot])], till: { ...till, hour } });
}

// --- Running it ---

export const setPrice = (state: SimState, price: number): SimState =>
  patchStall(state, { price: Math.max(PRICES.from, Math.min(PRICES.to, Math.round(price))) });

export const setOrder = (state: SimState, id: SupplyId, packs: number): SimState =>
  patchStall(state, { order: { ...stallOf(state).order, [id]: Math.max(0, Math.min(SUPPLIES[id].most, Math.round(packs))) } });

const HIRED = { mood: 65, forgives: 5, least: 35 } as const;
/** How somebody feels about working for him. Whoever left tired needs days to get over it. */
function moodOf(state: SimState, id: HelperId): number {
  const left = stallOf(state).former[id];
  return left ? Math.min(HIRED.mood, left.mood + (state.day - left.day) * HIRED.forgives) : HIRED.mood;
}
export const willing = (state: SimState, id: HelperId): boolean => moodOf(state, id) >= HIRED.least;

export function hire(state: SimState, id: HelperId): SimState {
  const stall = stallOf(state);
  if (!stall.owned || stall.staff?.id === id || !willing(state, id)) return state;
  const hired = patchStall(dismiss(state), { staff: { id, wage: HELPERS[id].wage, mood: moodOf(state, id), since: state.day, off: 0, treated: 0 } });
  // Somebody has to have something to sell tomorrow.
  return stall.milk > 0 || stall.till.open > 0 ? hired : deliver(hired);
}
export function dismiss(state: SimState): SimState {
  const { staff, former, event } = stallOf(state);
  // Whatever the helper wanted to say goes home as well.
  return staff ? patchStall(state, { staff: null, event: event?.id === 'helperAsks' ? null : event, former: { ...former, [staff.id]: { day: state.day, mood: staff.mood } } }) : state;
}

export const TREAT = 60;
export const canTreat = (state: SimState): boolean =>
  stallOf(state).staff !== null && stallOf(state).staff!.treated !== state.day && state.balanceInr >= TREAT;
/** Money that is not in the wage. Works once a day. */
export function treat(state: SimState): SimState {
  if (!canTreat(state)) return state;
  const staff = stallOf(state).staff!;
  return patchStall(money(state, -TREAT), { staff: { ...staff, treated: state.day, mood: Math.min(100, staff.mood + 12) } });
}
const REST = 18;
/** The rest of today off, or all of tomorrow once the stall has closed. An hour is worth less than a day. */
export function giveRest(state: SimState): SimState {
  const stall = stallOf(state);
  const { staff, till } = stall;
  if (!staff || staff.off === till.day) return state;
  const { from, to } = pitchOf(stall);
  const share = Math.max(0, to - till.hour) / (to - from);
  return patchStall(state, { staff: { ...staff, off: till.day, mood: Math.min(100, staff.mood + REST * share) } });
}

/** Somebody who has had enough says so by not coming. */
export function walkOut(state: SimState): { state: SimState; name: string } | null {
  const { staff } = stallOf(state);
  return staff && staff.mood < 8 ? { state: dismiss(state), name: HELPERS[staff.id as HelperId].name } : null;
}

/** He stands behind the counter himself for a while. */
export function standThere(state: SimState, minutes: number): SimState {
  const before = catchUp(state);
  const later = advanceMinutes(before, minutes);
  return applyEffects(catchUp(later, true), { energy: -minutes / 10, fun: minutes / 30, xp: { charm: minutes / 40, cooking: minutes / 40 } });
}

// --- His own rush ---

const RUSH = { minutes: 40, extra: 0.6 } as const;
export const rushedToday = (state: SimState): boolean => stallOf(state).rushedOn === state.day;
export const beginRush = (state: SimState): SimState => patchStall(state, { rushedOn: state.day });

/** Some of the people he served would have come anyway. The rest is what a good show is worth, and so are the tips. */
export function settleRush(state: SimState, outcome: RushOutcome, first: boolean): SimState {
  if (!poured(outcome)) return played(state, HELP.left, outcome);
  if (!first) return applyEffects(played(state, RUSH.minutes, outcome), { fun: 3 });
  const stall = stallOf(state);
  const sold = sell(stall, Math.round(outcome.cups * RUSH.extra));
  const told = Math.min(100, stall.reputation + outcome.stars);
  const next = patchStall(state, { ...sold, reputation: told, rushes: stall.rushes + 1, till: { ...sold.till, open: Math.max(1, sold.till.open), stars: outcome.stars } });
  return applyEffects(played(next, RUSH.minutes, outcome), { cash: outcome.tips, fun: 6 + outcome.stars * 2, xp: { cooking: 6 + outcome.stars * 3, charm: outcome.stars * 2 } });
}
