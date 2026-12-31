import type { SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';
import { did, didToday, farmOf, patchPart, since } from '../farm.ts';
import { litresCarried, useWater } from './water.ts';

export const BUFFALO = { price: 6000, name: 'Madam', feed: 25 } as const;
export const HEN = { price: 150, most: 4 } as const;
/** Milk is worth something for as long as it is morning. */
export const MILKING = { from: 270, until: 540, price: 14 } as const;
/** Days after which there is suddenly one more of them. */
export const CALF_AFTER = 14;

export const buffaloFed = (state: SimState): boolean => farmOf(state).beasts.fedOn === state.day;
export const milked = (state: SimState): boolean => farmOf(state).beasts.milkedOn === state.day;
export const milkingTime = ({ minuteOfDay }: Pick<SimState, 'minuteOfDay'>): boolean => minuteOfDay >= MILKING.from && minuteOfDay < MILKING.until;

export const buyBuffalo = (state: SimState): SimState => farmOf(state).beasts.buffalo || state.balanceInr < BUFFALO.price ? state
  : patchPart(applyEffects(state, { cash: -BUFFALO.price }), 'beasts', { buffalo: state.day, trust: 1 });
export const buyHen = (state: SimState): SimState => farmOf(state).beasts.hens >= HEN.most || state.balanceInr < HEN.price ? state
  : patchPart(applyEffects(state, { cash: -HEN.price }), 'beasts', { hens: farmOf(state).beasts.hens + 1 });

const trust = (state: SimState, by: number): number => Math.max(0, Math.min(10, farmOf(state).beasts.trust + by));

export const feed = (state: SimState): SimState => buffaloFed(state) || state.balanceInr < BUFFALO.feed ? state
  : patchPart(applyEffects(state, { cash: -BUFFALO.feed, fun: 2 }), 'beasts', { fedOn: state.day, trust: trust(state, 1) });

/** A bucket each, once a day, from what he has on his shoulder. */
export const waters = (state: SimState, who: 'buffalo' | 'hens'): boolean => litresCarried(state) > 1 && !didToday(state, 'watered-' + who);
/** She puts her whole face in it, and thinks better of him. */
export const waterHer = (state: SimState): SimState => !waters(state, 'buffalo') ? state
  : patchPart(applyEffects(did(useWater(state), 'watered-buffalo'), { fun: 5 }), 'beasts', { trust: trust(state, 1) });
/** Hens with water lay one each, every one of them, by the next morning. */
export const waterHens = (state: SimState): SimState => !waters(state, 'hens') ? state : applyEffects(did(useWater(state, 5), 'watered-hens'), { fun: 4 });

/** Litres this morning. She holds some back until she has made up her mind about him. */
export const litres = (state: SimState, hands: number): number => Math.max(1, Math.round((2.5 + 0.25 * farmOf(state).beasts.trust) * (0.6 + 0.4 * hands)));

/** Straight to the dairy, or a glass of it now. */
export function milk(state: SimState, hands: number): SimState {
  if (milked(state) || !farmOf(state).beasts.buffalo) return state;
  const paid = applyEffects(state, { cash: litres(state, hands) * MILKING.price, hp: 4, fun: 4 });
  return patchPart(paid, 'beasts', { milkedOn: state.day, trust: trust(state, hands > 0.7 ? 1 : 0) });
}

/** She has opinions about haste, and expresses them with one foot. */
export const kicked = (state: SimState): SimState => patchPart(state, 'beasts', { trust: trust(state, -1) });

export const eggsToday = (state: SimState): number => farmOf(state).beasts.eggsOn === state.day ? 0
  : Math.ceil(farmOf(state).beasts.hens / (since(state, 'watered-hens') === 1 ? 1 : 2));
export const collectEggs = (state: SimState): SimState => !eggsToday(state) ? state
  : patchPart(applyEffects(state, { groceries: eggsToday(state), fun: 2 }), 'beasts', { eggsOn: state.day });

export const calfDue = (state: SimState): boolean => {
  const { buffalo, calfOn } = farmOf(state).beasts;
  return buffalo > 0 && !calfOn && state.day - buffalo >= CALF_AFTER;
};
export const nameCalf = (state: SimState, calf: string): SimState => patchPart(applyEffects(state, { fun: 14 }), 'beasts', { calfOn: state.day, calf });
