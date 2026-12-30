import type { SimState } from '../../types.ts';
import { dealerOffer, garageOf, OLD_SCOOTER, tradeIn, usable, weeklyCost, type Owned } from '../garage.ts';
import { owedOn, quotes, type Quote } from '../loans.ts';
import { modelOf, type ModelId } from './catalogue.ts';
import { priceOf, type Haggle } from './haggle.ts';

/** Everything on the bonnet between two people: the sheet, the pencil, the tea, and at the end the bank’s slip. */
export interface SheetView {
  /** What is for sale, and its colour. */
  title: string;
  /** Its paint, because the clipboard is lying on it. */
  color: string;
  shop: string;
  seller: string;
  stage: 'reading' | 'closing' | 'paying' | 'gone';
  haggle: Haggle;
  slip: Slip | null;
}

export interface Slip {
  price: number;
  /** What he can give in exchange, and whether he does. */
  exchange: { name: string; value: number; owed: number } | null;
  trading: boolean;
  upFront: number;
  offers: Quote[];
  /** Money he would have with the exchange in it. */
  purse: number;
  /** An honest week of owning it, instalment not included. */
  weekly: number;
}

/** The one a dealer would like to see gone: not what he came in, but the least of what he has. */
export function exchangeable(state: SimState): Owned | null {
  const able = garageOf(state).filter(one => usable(state, one) && owedOn(state, one.key) <= dealerOffer(state, one));
  return able.sort((a, b) => dealerOffer(state, a) - dealerOffer(state, b)).find(({ key }) => key !== OLD_SCOOTER) ?? able[0] ?? null;
}

export function slipFor(state: SimState, model: ModelId, haggle: Haggle, trading: boolean, upFront: number): Slip {
  const one = exchangeable(state);
  const value = one ? dealerOffer(state, one) : 0;
  const after = one && trading ? tradeIn(state, one.key, value) : state;
  const price = priceOf(haggle);
  return {
    price, trading: trading && !!one, exchange: one && { name: one.key === OLD_SCOOTER ? 'old scooter' : modelOf(one.model).name, value, owed: owedOn(state, one.key) },
    upFront: Math.min(price, upFront), offers: quotes(after, 'vehicle', price, upFront), purse: after.balanceInr, weekly: weeklyCost(model),
  };
}
