/** Somebody with something to sell, and what is known about them to nobody but the reader of their face. */
export interface Seller {
  id: string;
  name: string;
  /** What it is, with its article: 'a shawl'. */
  item: string;
  /** The first price, and the lowest they could live with. */
  asks: number;
  floor: number;
  /** How many bad moves they put up with. */
  patience: number;
  temper: Temper;
}

/** What works on them. Each has one soft spot and one sore one. */
export type Temper = 'proud' | 'lonely' | 'sly';
export type Tactic = 'low' | 'fair' | 'praise' | 'flaw' | 'friend' | 'silence' | 'walk' | 'pay';

export interface Deal {
  seller: Seller;
  price: number;
  patience: number;
  /** What he said last, so that saying it again is worth less. */
  used: Tactic[];
  called: boolean;
  /** How it ended, or null while they are still at it. */
  end: 'bought' | 'left' | 'sent off' | null;
  /** What just happened, for the words that go with it. */
  mood: Mood;
}

export type Mood = 'opening' | 'gives' | 'touched' | 'hurt' | 'caught' | 'firm' | 'back' | 'sold' | 'gone' | 'angry';

/** The share of what is still in it that each tactic wins, and the patience it costs, for each temper. */
const WORKS: Record<Temper, Partial<Record<Tactic, readonly [share: number, patience: number]>>> = {
  proud: { praise: [0.34, 0], flaw: [0.06, 2], friend: [0.12, 1], silence: [0.2, 0] },
  lonely: { praise: [0.22, 0], flaw: [0.18, 1], friend: [0.3, 0], silence: [0.05, 1] },
  sly: { praise: [0.04, 0], flaw: [0.32, 0], friend: [0.1, 1], silence: [0.3, 0] },
};
/** An offer is measured against the price on the table. */
export const OFFERS = { low: 0.55, fair: 0.78 } as const;

/** Above the floor they also want this share of what is still in it, or a number shouted at the start would end the conversation. */
const GRUDGE = 0.35;

const round10 = (price: number): number => Math.round(price / 10) * 10;

export const open = (seller: Seller): Deal => ({ seller, price: seller.asks, patience: seller.patience, used: [], called: false, end: null, mood: 'opening' });

export const offerOf = ({ price }: Deal, tactic: 'low' | 'fair'): number => round10(price * OFFERS[tactic]);

function settle(deal: Deal, change: Partial<Deal>): Deal {
  const next = { ...deal, ...change };
  return next.patience <= 0 && !next.end ? { ...next, end: 'sent off', mood: 'angry' } : next;
}

/** Brings the price a share of the way down to the floor. */
const lower = ({ price, seller: { floor } }: Deal, share: number): number => Math.max(floor, round10(price - (price - floor) * share));

function offer(deal: Deal, tactic: 'low' | 'fair'): Deal {
  const bid = offerOf(deal, tactic);
  const { floor } = deal.seller;
  if (bid >= floor + (deal.price - floor) * GRUDGE) return settle(deal, { price: bid, end: 'bought', mood: 'sold' });
  const insult = bid < floor * 0.75;
  return settle(deal, { price: lower(deal, insult ? 0.08 : 0.25), patience: deal.patience - (insult ? 2 : 1), mood: insult ? 'hurt' : 'gives' });
}

/** They call him back once, if they were not glad to see him go and there is something left to give. */
function walk(deal: Deal): Deal {
  const { called, patience, price, seller: { floor } } = deal;
  if (called || patience < 2 || price <= floor * 1.04) return settle(deal, { end: 'left', mood: 'gone' });
  return settle(deal, { called: true, price: lower(deal, 0.6), patience: patience - 1, mood: 'back' });
}

/** One move in the conversation. `roll` is 0 to 1 and decides whether a story about a friend is believed. */
export function haggle(deal: Deal, tactic: Tactic, roll: number): Deal {
  if (deal.end) return deal;
  const next = { ...deal, used: [...deal.used, tactic] };
  if (tactic === 'pay') return { ...next, end: 'bought', mood: 'sold' };
  if (tactic === 'walk') return walk(next);
  if (tactic === 'low' || tactic === 'fair') return offer(next, tactic);
  const [share, cost] = WORKS[deal.seller.temper][tactic]!;
  const again = deal.used.filter(each => each === tactic).length;
  if (tactic === 'friend' && roll < 0.3 + again * 0.4) return settle(next, { patience: deal.patience - 2, mood: 'caught' });
  const price = lower(deal, share / (1 + again * 2));
  const mood = price === deal.price ? 'firm' : cost > 1 ? 'hurt' : share >= 0.3 && !again ? 'touched' : 'gives';
  return settle(next, { price, patience: deal.patience - cost - (again ? 1 : 0), mood });
}

/** How well he did, 0 to 1: nothing for the first price, everything for the last. */
export const skill = ({ seller: { asks, floor }, price }: Deal): number => Math.max(0, Math.min(1, (asks - price) / (asks - floor)));

/** What their hands do when the price is near the bottom. Those who look are told. */
export function tell({ price, patience, seller: { floor } }: Deal): 'plenty' | 'some' | 'bottom' | 'fed up' {
  if (patience <= 1) return 'fed up';
  const left = (price - floor) / floor;
  return left > 0.45 ? 'plenty' : left > 0.12 ? 'some' : 'bottom';
}
