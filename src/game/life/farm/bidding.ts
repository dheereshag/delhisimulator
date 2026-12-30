import { dayRoll } from '../../weather.ts';

/** The ring at the farm market: three traders, one price that climbs, and a face that gives it away. */
export interface Lot {
  price: number;
  /** Nobody goes higher than this. */
  limit: number;
  fair: number;
  round: number;
  seed: number;
  /** Set when the last hand has gone down. The price then slides. */
  over: boolean;
}

const START = 0.72;
const STEP = 0.07;
const SLIDE = 0.06;

/** `keen` is what is left of their interest once he has walked away from them. */
export function openLot(fair: number, seed: number, keen = 1): Lot {
  return { price: Math.round(fair * START), limit: fair * (0.9 + 0.32 * dayRoll(seed, 921)) * keen, fair, round: 0, seed, over: false };
}

const raised = ({ price, fair, seed, round }: Lot): number => Math.round(price + fair * STEP * (0.6 + 0.8 * dayRoll(seed, 930 + round)));

/** The sleeping one scratches his ear when the next hand would be the last. Four times out of five. */
export function tell(lot: Lot): boolean {
  if (lot.over) return false;
  const last = raised({ ...lot, price: raised(lot), round: lot.round + 1 }) > lot.limit;
  return last ? dayRoll(lot.seed, 950 + lot.round) < 0.8 : dayRoll(lot.seed, 970 + lot.round) < 0.08;
}

/** One beat of the ring: a hand goes up, or nobody’s does. */
export function bid(lot: Lot): Lot {
  const price = raised(lot);
  if (!lot.over && price <= lot.limit) return { ...lot, price, round: lot.round + 1 };
  return { ...lot, over: true, round: lot.round + 1, price: Math.max(Math.round(lot.fair * 0.66), Math.round(lot.price - lot.fair * SLIDE)) };
}

export const bidder = ({ seed, round }: Lot): number => Math.floor(dayRoll(seed, 990 + round) * 3);
