/** Presents, and where they are sold. The bazaar is cheaper, and only there on Sundays. */
export const GIFTS = {
  jasmine: { label: 'String of jasmine', price: 30, note: 'Lasts one evening. That is the point of it.' },
  sweets: { label: 'Box of milk sweets', price: 160, note: 'Twelve in a box. Eleven, by the time it arrives.' },
  tea: { label: 'Tin of Assam tea', price: 180, note: 'The good leaves, in a tin nobody throws away.' },
  plant: { label: 'Basil in a pot', price: 90, note: 'Forgives almost everything except being forgotten.' },
  notebook: { label: 'Hardback notebook', price: 120, note: 'Squared paper. For people who plan, or draw boats.' },
  ball: { label: 'Leather cricket ball', price: 150, note: 'New, red, and already looking for a window.' },
  kite: { label: 'Paper kite and reel', price: 80, note: 'Two sticks, one sheet of paper, no brakes.' },
  book: { label: 'Second-hand novel', price: 100, note: 'Somebody has underlined all the right parts.', bazaar: true },
  film: { label: 'Roll of camera film', price: 240, note: 'Thirty-six chances, and no way to check.', bazaar: true },
  scarf: { label: 'Wool scarf', price: 260, note: 'Hand-knitted by somebody watching television.', bazaar: true },
  radio: { label: 'Old pocket radio', price: 320, note: 'Finds two stations and holds on to both.', bazaar: true },
} as const satisfies Record<string, { label: string; price: number; note: string; bazaar?: boolean }>;

export type GiftId = keyof typeof GIFTS;
export const GIFT_IDS = Object.keys(GIFTS) as GiftId[];

/** Kept in the same pocket, but only one of his friends eats them. */
export const BISCUITS = { id: 'biscuits', label: 'Packet of glucose biscuits', price: 10 } as const;

const BARGAIN = 0.8;
export type Counter = 'store' | 'bazaar';
export const priceAt = (counter: Counter, id: GiftId): number => Math.round(GIFTS[id].price * (counter === 'bazaar' ? BARGAIN : 1) / 5) * 5;
export const soldAt = (counter: Counter): GiftId[] => GIFT_IDS.filter(id => counter === 'bazaar' || !('bazaar' in GIFTS[id]));
