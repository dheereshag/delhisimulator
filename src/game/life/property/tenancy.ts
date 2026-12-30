import { RENT } from '../../config.ts';
import type { SimState } from '../../types.ts';
import { HOMES } from './homes.ts';
import { listingOf } from './listings.ts';
import type { Held } from './slice.ts';

export interface Tenancy {
  how: 'rent' | 'own';
  /** Rupees every 30 days, and what each day of lateness adds. */
  amount: number; perDay: number;
  /** What the corner of the screen calls it. */
  word: 'Rent' | 'Upkeep';
  payTo: string;
}

const AUNTY: Tenancy = { how: 'rent', amount: RENT.amountInr, perDay: RENT.lateFeePerDayInr, word: 'Rent', payTo: 'Sushma aunty' };

/** The one that he lives in now, or null while that is Room 11. */
export function lived({ life: { property: { home, held } } }: SimState): Held | null {
  return held.find(one => one.home === home) ?? null;
}

/** Standing in the society at which the committee forgets to add the sundries. */
export const LIKED = 6;
const SUNDRIES = 0.15;

/** What living where he lives costs every 30 days. An owner pays only for the lift, the guard and the water. */
export function tenancy(state: SimState): Tenancy {
  const here = lived(state);
  if (!here) return AUNTY;
  if (here.how === 'rent') return { how: 'rent', amount: here.price, perDay: Math.round(here.price / 250) * 10, word: 'Rent', payTo: listingOf(here.listing)?.seller.name ?? 'the landlord' };
  const liked = here.home === 'flat' && state.life.property.society.standing >= LIKED;
  const upkeep = Math.round(HOMES[here.home].upkeep * (liked ? 1 - SUNDRIES : 1));
  return { how: 'own', amount: upkeep, perDay: Math.round(upkeep / 300) * 10, word: 'Upkeep', payTo: here.home === 'flat' ? 'the house committee' : 'the building' };
}
