import type { SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';
import { befriend, friendOf, patchSocial, setFriend, type FriendId } from '../social.ts';
import { BISCUITS, GIFTS, priceAt, type Counter, type GiftId } from './gifts.ts';
import { PEOPLE } from './index.ts';
import { isBirthday } from './talk.ts';

/** Presents are worth more when they are not a habit. */
export const GIFT_EVERY = 3;
const WORTH = [60, 35, 14] as const;
const ON_BIRTHDAY = 2.5;
export const POSTAGE = 40;

export const has = (state: SimState, id: string): number => state.life.social.gifts[id] ?? 0;
const pocket = (state: SimState, id: string, change: number): SimState =>
  patchSocial(state, { gifts: { ...state.life.social.gifts, [id]: Math.max(0, has(state, id) + change) } });

export const canBuy = (state: SimState, price: number): boolean => state.balanceInr >= price;
export const buyGift = (state: SimState, counter: Counter, id: GiftId): SimState => pocket(applyEffects(state, { cash: -priceAt(counter, id) }), id, 1);
export const buyBiscuits = (state: SimState): SimState => pocket(applyEffects(state, { cash: -BISCUITS.price }), BISCUITS.id, 1);
/** A packet that nobody paid for. */
export const findBiscuits = (state: SimState): SimState => pocket(state, BISCUITS.id, 1);
export const eatBiscuits = (state: SimState): SimState => pocket(state, BISCUITS.id, -1);

export const inPocket = (state: SimState): GiftId[] => (Object.keys(GIFTS) as GiftId[]).filter(id => has(state, id) > 0);

export function mayGive(state: SimState, id: FriendId): boolean {
  const { met, giftedOn } = friendOf(state, id);
  if (!met || giftedOn === state.day) return false;
  return !giftedOn || state.day - giftedOn >= GIFT_EVERY || isBirthday(id, state.day);
}

/** 0 for loved, 1 for liked, 2 for thank you very much. */
export function tasteOf(id: FriendId, gift: GiftId): 0 | 1 | 2 {
  const { loves, likes } = PEOPLE[id];
  return loves.includes(gift) ? 0 : likes.includes(gift) ? 1 : 2;
}

export function give(state: SimState, id: FriendId, gift: GiftId): { state: SimState; words: string } {
  const taste = tasteOf(id, gift);
  const points = WORTH[taste] * (isBirthday(id, state.day) ? ON_BIRTHDAY : 1);
  const given = setFriend(applyEffects(pocket(state, gift, -1), { fun: 4, stats: { gifts: 1 } }), id, { giftedOn: state.day });
  return { state: befriend(patchSocial(given, { chosen: { ...given.life.social.chosen, [`gift.${id}.${gift}`]: taste } }), id, points), words: PEOPLE[id].thanks[taste] };
}

/** What he has found out about somebody's taste by giving. */
export const knownTaste = (state: SimState, id: FriendId): GiftId[] =>
  (Object.keys(GIFTS) as GiftId[]).filter(gift => (state.life.social.chosen[`gift.${id}.${gift}`] ?? 2) < 2);
