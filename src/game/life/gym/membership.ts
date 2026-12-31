import { rupees } from '../../format.ts';
import type { SimState } from '../../types.ts';
import { affords, applyEffects } from '../effects.ts';
import type { Gym, HouseId, Member, PlanId } from '../gym.ts';
import { patchLife } from '../index.ts';
import { tierOf } from '../lane.ts';
import { buyOnLoan, holding, owedOn, quotes, type Quote } from '../loans.ts';
import { hearts } from '../social.ts';
import { HOUSES, OFFERS, PER_LIE, PLANS, type ClauseId } from './houses.ts';

export const patchGym = (state: SimState, change: Partial<Gym>): SimState => patchLife(state, 'gym', change);
export const memberOf = (state: SimState, house: HouseId): Member | undefined => state.life.gym.members[house];

/** Whether there is a contract. A day pass is only a ticket. */
export const signed = (state: SimState, house: HouseId): boolean => (memberOf(state, house)?.plan ?? 'day') !== 'day';

export const didToday = (state: SimState, id: string): boolean => state.life.gym.did[id] === state.day;
export const once = (state: SimState, id: string): SimState => patchGym(state, { did: { ...state.life.gym.did, [id]: state.day } });

export const assetOf = (house: HouseId): string => `gym:${house}`;

const setMember = (state: SimState, house: HouseId, change: Partial<Member>): SimState => {
  const { members } = state.life.gym;
  return patchGym(state, { members: { ...members, [house]: { ...members[house]!, ...change } } });
};

export function endMembership(state: SimState, house: HouseId): SimState {
  const { [house]: _, ...members } = state.life.gym.members;
  return patchGym(state, { members });
}

export type Standing = 'none' | 'member' | 'frozen' | 'blocked';

/** What the door makes of him. */
export function standing(state: SimState, house: HouseId): Standing {
  const member = memberOf(state, house);
  if (!member || member.until < state.day) return 'none';
  if (member.loan && holding(state, assetOf(house)) !== 'his') return 'blocked';
  return member.frozenUntil >= state.day ? 'frozen' : 'member';
}

export const daysLeft = (state: SimState, house: HouseId): number => Math.max(0, (memberOf(state, house)?.until ?? state.day - 1) - state.day + 1);

// --- What it costs him ---

export interface Discount { label: string; share: number }

const FRIENDS: Partial<Record<HouseId, { friend: 'rohit' | 'neha'; hearts: number; share: number; label: string }>> = {
  fittown: { friend: 'rohit', hearts: 3, share: 0.1, label: 'Rohit is a member' },
  twentyfour: { friend: 'neha', hearts: 4, share: 0.15, label: 'Neha’s company rate' },
};

export const lies = (state: SimState): number => OFFERS.filter(({ id }) => state.life.gym.read.includes(id)).length;

export function discounts(state: SimState, house: HouseId): Discount[] {
  const rate = FRIENDS[house];
  const found: Discount[] = [];
  if (rate && hearts(state, rate.friend) >= rate.hearts) found.push({ label: rate.label, share: rate.share });
  if (house === 'fittown' && lies(state)) found.push({ label: `${lies(state)} of 3 starbursts peeled`, share: lies(state) * PER_LIE });
  if (house === 'popular' && tierOf(state.life.gali.respect) >= 2) found.push({ label: 'You are one of ours', share: 0.2 });
  return found;
}

export interface Bill { plan: number; joining: number; card: number; off: number; total: number }

/** Joining is always waived at FitTown, only today. At TwentyFour it is waived for people who stand up. */
export function bill(state: SimState, house: HouseId, plan: PlanId): Bill {
  const { prices, joining, card } = HOUSES[house];
  const off = Math.round(prices[plan] * discounts(state, house).reduce((sum, { share }) => sum + share, 0));
  const back = plan === 'day' || signed(state, house);
  const waived = back || house === 'fittown' || state.life.gym.haggled;
  const fees = { joining: waived ? 0 : joining, card: back ? 0 : card };
  return { plan: prices[plan], ...fees, off, total: prices[plan] - off + fees.joining + fees.card };
}

/** The first visit to TwentyFour is free. So is the second look at the contract. */
export const freeVisit = (state: SimState, house: HouseId): boolean => house === 'twentyfour' && !state.life.gym.visits.twentyfour;

/** People get to know him by the days he comes, and not by how often he uses the door. */
export function arrive(state: SimState, house: HouseId): SimState {
  const next = patchGym(state, { inside: house });
  if (didToday(state, `in:${house}`)) return next;
  const { visits } = state.life.gym;
  return once(patchGym(next, { visits: { ...visits, [house]: (visits[house] ?? 0) + 1 } }), `in:${house}`);
}

/** A year on instalments that the bank has taken, for now or for good. */
const yearIs = (state: SimState, house: HouseId, how: 'seized' | 'lost'): boolean =>
  !!memberOf(state, house)?.loan && holding(state, assetOf(house)) === how;

/** Everything he has signed stays signed when he adds more days to it, a day pass included. What the bank has sold is over. */
function begin(state: SimState, house: HouseId, plan: PlanId, paid: number, loan: boolean): SimState {
  const before = memberOf(state, house);
  const running = before && before.until >= state.day && !yearIs(state, house, 'lost') ? before : null;
  const contract = running?.plan === 'day' ? null : running;
  const member: Member = {
    plan: contract && plan === 'day' ? contract.plan : plan,
    from: running?.from ?? state.day, until: (running?.until ?? state.day - 1) + PLANS[plan].days, paid: paid + (running?.paid ?? 0),
    renews: contract?.renews ?? (house === 'twentyfour' && plan !== 'day' && !state.life.gym.struck.includes('renews')),
    loan: loan || !!contract?.loan, freezes: contract?.freezes ?? 0, frozenUntil: contract?.frozenUntil ?? 0,
  };
  return patchGym(state, { members: { ...state.life.gym.members, [house]: member } });
}

/** Why more days cannot be paid for in cash, or null. */
export function joinProblem(state: SimState, house: HouseId, plan: PlanId): string | null {
  if (yearIs(state, house, 'seized')) return 'Pay what is overdue first, in the Bank app';
  return affords(state, { cash: -bill(state, house, plan).total }) ? null : `You have ${rupees(state.balanceInr)}`;
}

export function join(state: SimState, house: HouseId, plan: PlanId): SimState {
  const { total } = bill(state, house, plan);
  return joinProblem(state, house, plan) ? state : begin(applyEffects(state, { cash: -total }), house, plan, total, false);
}

/** Only a year is worth a banker's time. The instalments run for twelve weeks and the year for eight. */
export const yearQuotes = (state: SimState, house: HouseId): Quote[] =>
  holding(state, assetOf(house)) === 'lost' || owedOn(state, assetOf(house)) ? [] : quotes(state, 'goods', bill(state, house, 'year').total);

export function joinOnLoan(state: SimState, house: HouseId, weeks: number): SimState {
  const { total } = bill(state, house, 'year');
  if (!yearQuotes(state, house).some(quote => quote.weeks === weeks)) return state;
  const signed = buyOnLoan(state, { kind: 'goods', price: total, weeks, label: `A year at ${HOUSES[house].name}`, asset: assetOf(house) });
  return signed === state ? state : begin(signed, house, 'year', total, true);
}

/** A broom is money in the only gym that needs sweeping. */
export function sweep(state: SimState): SimState {
  if (didToday(state, 'sweep') || standing(state, 'popular') !== 'none') return state;
  return begin(once(state, 'sweep'), 'popular', 'day', 0, false);
}

// --- Freezing ---

export function freezeProblem(state: SimState, house: HouseId): string | null {
  const member = memberOf(state, house);
  const { price, times } = HOUSES[house].freeze;
  if (!member || standing(state, house) !== 'member' || member.plan === 'day') return 'Nothing to freeze';
  if (member.freezes >= times) return times === 2 ? 'Twice is the limit. Clause 9' : 'That is enough freezing for one man';
  if (house === 'twentyfour' && !state.life.gym.read.includes('letter')) return 'Needs a letter from a doctor. Clause 9';
  return affords(state, { cash: -price }) ? null : 'Not enough money to stop spending money';
}

/** The days are added to the end, and the door stays shut until they are over. */
export function freeze(state: SimState, house: HouseId): SimState {
  if (freezeProblem(state, house)) return state;
  const { price, days } = HOUSES[house].freeze;
  const { until, freezes } = memberOf(state, house)!;
  return setMember(applyEffects(state, { cash: -price }), house, { until: until + days, freezes: freezes + 1, frozenUntil: state.day + days - 1 });
}

export function thaw(state: SimState, house: HouseId): SimState {
  const member = memberOf(state, house);
  if (!member || member.frozenUntil < state.day) return state;
  return setMember(state, house, { until: member.until - (member.frozenUntil - state.day + 1), frozenUntil: 0 });
}

// --- Renewal ---

export const NOTICE = 7;

/** He may object seven days before the end. A month has seven days, so for a month that is the first morning. */
export function objectProblem(state: SimState, house: HouseId): string | null {
  if (!memberOf(state, house)?.renews) return 'It does not renew';
  return daysLeft(state, house) < NOTICE ? 'Needs seven days. Next time round' : null;
}

export const object = (state: SimState, house: HouseId): SimState => objectProblem(state, house) ? state : setMember(state, house, { renews: false });

/** The morning after the last day. It would rather lapse than leave him owing. */
export function renewal(state: SimState, house: HouseId): { state: SimState; outcome: 'running' | 'renewed' | 'over'; price: number } {
  const member = memberOf(state, house);
  const price = HOUSES[house].prices.month;
  if (!member || member.until >= state.day) return { state, outcome: 'running', price };
  const over = endMembership(state, house);
  if (!member.renews || !affords(state, { cash: -price })) return { state: over, outcome: 'over', price };
  const again: Member = { ...member, plan: 'month', from: state.day, until: state.day + PLANS.month.days - 1, paid: price, loan: false, freezes: 0, frozenUntil: 0 };
  return { state: patchGym(applyEffects(state, { cash: -price }), { members: { ...over.life.gym.members, [house]: again } }), outcome: 'renewed', price };
}

// --- Reading ---

export const hasRead = (state: SimState, id: string): boolean => state.life.gym.read.includes(id);
export const keepRead = (state: SimState, id: string): SimState => hasRead(state, id) ? state : patchGym(state, { read: [...state.life.gym.read, id] });
export const strike = (state: SimState, id: ClauseId): SimState =>
  state.life.gym.struck.includes(id) ? state : patchGym(keepRead(state, id), { struck: [...state.life.gym.struck, id] });
