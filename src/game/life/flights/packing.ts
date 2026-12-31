import { seasonOf } from '../../calendar.ts';
import type { SimState } from '../../types.ts';
import { patchTrip, things, type Country, type Thing } from '../journey.ts';
import { flightsOf, patchFlights, paidFor, ticketOf, type Placed } from './state.ts';

export type Bag = Placed['bag'];

/** Cells of the two bags, and what a scale that means it may say. */
export const BAGS = {
  case: { w: 10, h: 6, limit: 23, empty: 3.4 },
  cabin: { w: 5, h: 4, limit: 7, empty: 0.9 },
} as const;
/** Half a kilo is forgiven. After that a kilo costs what a kilo costs. */
export const FORGIVEN = 0.5;
export const PER_KILO = 600;
/** The one in the bathroom has been kind to three generations of tenants. */
export const FLATTERY = 1.5;
export const HOOK_PRICE = 350;
/** Layers that he can still move his arms in. */
export const MOST_WORN = 3;

interface Item {
  name: string;
  /** Rows of its shape as it stands: X is full. */
  shape: string;
  kg: number;
  /** Where security or the captain will not have it. */
  never?: 'cabin' | 'case' | 'anywhere';
  cloth?: boolean;
  /** Squashes what has something heavy lying on it. */
  soft?: boolean;
  /** Has to stand, with cloth on two sides. */
  leaks?: boolean;
  food?: boolean;
  worth?: number;
  gift?: string;
  /** What he, or somebody else, says about it. */
  line: string;
}

export const ITEMS = {
  shirts: { name: 'Shirts', shape: 'XXX/XXX', kg: 3.1, cloth: true, line: 'Five shirts. Mum has ironed all of them by telephone.' },
  jeans: { name: 'Two trousers', shape: 'XXX/XX.', kg: 2.4, cloth: true, line: 'One to wear, one to spill on.' },
  jacket: { name: 'Winter jacket', shape: 'XXX/XXX/X.X', kg: 2.6, cloth: true, line: 'It belongs to Rohit, who last saw snow in a film.' },
  shoes: { name: 'Good shoes', shape: 'XX/XX', kg: 1.7, line: 'In case somebody invites me somewhere with a carpet.' },
  wash: { name: 'Wash bag', shape: 'XX', kg: 0.9, never: 'cabin', line: 'Toothpaste, hair oil, courage. All liquids.' },
  papers: { name: 'Papers and passport', shape: 'XX', kg: 0.6, line: 'If this goes into the suitcase, I do not go into the plane.' },
  bank: { name: 'Power bank', shape: 'X/X', kg: 0.6, never: 'case', line: 'Must fly where people can watch it. We have that in common.' },
  camera: { name: 'Camera', shape: 'XX/X.', kg: 1.1, worth: 9000, line: 'Kavya lent it to me with a list of things that count as harm.' },
  pickle: { name: 'Mum’s mango pickle', shape: 'XX/XX', kg: 3, leaks: true, food: true, line: 'Three kilos. “They will not have food there,” she said.' },
  cooker: { name: 'Pressure cooker', shape: 'XXX./XXXX/XXX.', kg: 4.4, gift: 'bunty', worth: 1800, line: 'For cousin Bunty, who has lived abroad for six years and never cooked.' },
  bat: { name: 'Cricket bat', shape: 'XXXXXXX', kg: 1.6, never: 'cabin', gift: 'bunty', worth: 1200, line: 'Also for Bunty. He found ten people and a wall.' },
  sweets: { name: 'Box of sweets', shape: 'XXX/XXX', kg: 1.9, soft: true, food: true, gift: 'host', line: 'For whoever is kind to me. It says “fragile” in Mum’s handwriting.' },
  noodles: { name: 'Instant noodles', shape: 'XX/XX', kg: 0.9, soft: true, food: true, line: 'Eight packets. A complete diet, if you ask nobody.' },
  umbrella: { name: 'Umbrella', shape: 'XXXXX', kg: 0.7, line: 'Fits nowhere. Will be needed everywhere.' },
  sparklers: { name: 'Leftover sparklers', shape: 'XXX', kg: 0.3, never: 'anywhere', line: 'Guddi put them in. “For the view,” she said.' },
  book: { name: 'Guidebook', shape: 'X/X', kg: 0.8, line: 'Printed in 2009. Several of the restaurants are now other restaurants.' },
} as const satisfies Record<string, Item>;
export type ItemId = keyof typeof ITEMS;
export const itemOf = (id: string): Item | undefined => Object.hasOwn(ITEMS, id) ? ITEMS[id as ItemId] : undefined;

const COLD: Partial<Record<Country, readonly string[]>> = {
  japan: ['smog', 'winter', 'spring'], britain: ['smog', 'winter', 'spring', 'monsoon'], switzerland: ['smog', 'winter', 'spring', 'summer', 'monsoon'],
};
export const coldThere = (country: Country, day: number): boolean => !!COLD[country]?.includes(seasonOf(day).id);

/** Without these the journey is a different one. */
export const NEEDED: readonly ItemId[] = ['shirts', 'jeans', 'wash', 'papers', 'bank'];

/** What lies on the floor of his room the evening before. */
export function pileFor(country: Country, day: number): ItemId[] {
  const cold = coldThere(country, day);
  return (Object.keys(ITEMS) as ItemId[]).filter(id => id !== 'jacket' || cold);
}

// --- Shapes ---

export interface Cell { x: number; y: number }

/** The cells of a thing after so many quarter turns, from its own top left corner. */
export function cellsOf(id: string, turn = 0): Cell[] {
  const rows = (itemOf(id)?.shape ?? 'X').split('/').map(row => [...row].map(mark => mark === 'X'));
  let grid = rows;
  for (let i = 0; i < turn; i++) grid = grid[0].map((_, x) => grid.map(row => row[x]).reverse());
  return grid.flatMap((row, y) => row.flatMap((full, x) => full ? [{ x, y }] : []));
}

const key = ({ x, y }: Cell): string => `${x},${y}`;
export const cover = ({ id, x, y, turn }: Pick<Placed, 'id' | 'x' | 'y' | 'turn'>): Cell[] => cellsOf(id, turn).map(cell => ({ x: cell.x + x, y: cell.y + y }));

/** Inside the bag, and on top of nobody. On his body the only question is how much he can wear. */
export function fits(placed: readonly Placed[], one: Placed): boolean {
  const others = placed.filter(each => each.id !== one.id && each.bag === one.bag);
  if (one.bag === 'worn') return !!itemOf(one.id)?.cloth && others.length < MOST_WORN;
  const { w, h } = BAGS[one.bag];
  const taken = new Set(others.flatMap(cover).map(key));
  return cover(one).every(cell => cell.x >= 0 && cell.y >= 0 && cell.x < w && cell.y < h && !taken.has(key(cell)));
}

export const place = (placed: readonly Placed[], one: Placed): Placed[] => fits(placed, one) ? [...lift(placed, one.id), one] : [...placed];
export const lift = (placed: readonly Placed[], id: string): Placed[] => placed.filter(one => one.id !== id);

export function weigh(placed: readonly Placed[], bag: 'case' | 'cabin'): number {
  const things = placed.filter(one => one.bag === bag).reduce((sum, { id }) => sum + (itemOf(id)?.kg ?? 0), 0);
  return Math.round((BAGS[bag].empty + things) * 10) / 10;
}

/** 0 to 1: how full it is, and so how hard he has to sit on it. */
export const fullness = (placed: readonly Placed[]): number =>
  placed.filter(one => one.bag === 'case').flatMap(cover).length / (BAGS.case.w * BAGS.case.h);

export const overBy = (kg: number, limit: number): number => Math.max(0, Math.round((kg - limit) * 10) / 10);
export const excessFee = (kg: number): number => {
  const over = overBy(kg, BAGS.case.limit);
  return over <= FORGIVEN ? 0 : Math.ceil(over) * PER_KILO;
};

// --- How it lies ---

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Different pieces of clothing that touch it. */
export function paddingOf(placed: readonly Placed[], id: string): number {
  const one = placed.find(each => each.id === id);
  if (!one) return 0;
  const mine = cover(one);
  const near = new Set(mine.flatMap(({ x, y }) => SIDES.map(([dx, dy]) => key({ x: x + dx, y: y + dy }))));
  const cloths = placed.filter(each => each.bag === one.bag && each.id !== id && itemOf(each.id)?.cloth && cover(each).some(cell => near.has(key(cell))));
  return cloths.length;
}

const HEAVY = 1.5;
/** Something with weight lies directly on it. */
function squashed(placed: readonly Placed[], one: Placed): boolean {
  const mine = new Set(cover(one).map(key));
  return placed.some(each => each.bag === one.bag && each.id !== one.id && !itemOf(each.id)?.cloth && (itemOf(each.id)?.kg ?? 0) >= HEAVY &&
    cover(each).some(({ x, y }) => mine.has(key({ x, y: y + 1 }))));
}

const ROUGH = 3;
export type Spoilt = 'leaked' | 'squashed';

/** What a night of being thrown about does to it. */
export function spoils(placed: readonly Placed[], jolts = 0): Partial<Record<string, Spoilt>> {
  const found: Partial<Record<string, Spoilt>> = {};
  for (const one of placed) {
    const item = itemOf(one.id);
    if (item?.leaks && one.bag === 'case' && (one.turn !== 0 || paddingOf(placed, one.id) < (jolts >= ROUGH ? 3 : 2))) found[one.id] = 'leaked';
    if (item?.soft && squashed(placed, one)) found[one.id] = 'squashed';
  }
  return found;
}

/** Things in the wrong bag, for the notes on the lid and for the people with gloves. */
export const misplaced = (placed: readonly Placed[]): Placed[] =>
  placed.filter(({ id, bag }) => bag !== 'worn' && (itemOf(id)?.never === bag || itemOf(id)?.never === 'anywhere'));

export const forgotten = (placed: readonly Placed[]): ItemId[] => NEEDED.filter(id => !placed.some(one => one.id === id));

// --- Tied to the handle ---

export const TAGS = {
  scarf: { name: 'Guddi’s orange scarf', text: 'Can be seen from another country', shows: 1 },
  ribbon: { name: 'A red ribbon', text: 'Everybody’s aunt has the same idea', shows: 0.7 },
  sticker: { name: 'A sticker of a mango', text: 'Small, but nobody else has one', shows: 0.45 },
} as const;
export type TagId = keyof typeof TAGS;
export const isTag = (id: string): id is TagId => Object.hasOwn(TAGS, id);

// --- Into the trip ---

export const mayCheck = (state: SimState): boolean => paidFor(state, 'bag');

function thingOf({ id, bag }: Placed, spoilt: boolean): Thing {
  const { name, kg, worth = 0, gift = null } = itemOf(id)!;
  return { id, name, kg, in: bag, worth, gift, spoilt };
}

/** Writes both bags into the trip, where the countries can find them. What he has bought on the way stays in it. */
export function closeBags(state: SimState, packed: readonly Placed[]): SimState {
  const known = packed.filter(({ id }) => itemOf(id));
  const broken = spoils(known, flightsOf(state).jolts);
  const bought = things(state).filter(({ id }) => !itemOf(id));
  return patchTrip(patchFlights(state, { packed: known }), { things: [...known.map(one => thingOf(one, !!broken[one.id])), ...bought] });
}

/** Taken out of a bag by somebody in gloves, or by himself. */
export const without = (state: SimState, ids: readonly string[]): SimState =>
  closeBags(state, flightsOf(state).packed.filter(({ id }) => !ids.includes(id)));

/** From the bags into his own pockets, which is where it should have been. */
export const pocket = (packed: readonly Placed[], id: string): Placed[] => [...lift(packed, id), { id, bag: 'worn', x: 0, y: 0, turn: 0 }];

/** The things that Mum would have packed, in the way she would have done it. Good enough to fly. */
export function packedByHabit(state: SimState): Placed[] {
  const ticket = ticketOf(state);
  if (!ticket) return [];
  const bag: Bag = mayCheck(state) ? 'case' : 'cabin';
  const list: Placed[] = [{ id: 'papers', bag: 'cabin', x: 0, y: 0, turn: 0 }, { id: 'bank', bag: 'cabin', x: 2, y: 0, turn: 0 }];
  if (bag === 'cabin') return [...list, { id: 'shirts', bag, x: 0, y: 2, turn: 0 }, { id: 'jeans', bag: 'worn', x: 0, y: 0, turn: 0 }];
  return [...list, { id: 'shirts', bag, x: 0, y: 0, turn: 0 }, { id: 'jeans', bag, x: 3, y: 0, turn: 0 }, { id: 'wash', bag, x: 6, y: 0, turn: 0 },
    ...(coldThere(ticket.country, ticket.from) ? [{ id: 'jacket', bag: 'worn' as const, x: 0, y: 0, turn: 0 }] : [])];
}

// --- For the minigame, which can only hand back numbers ---

const PLACES: readonly Bag[] = ['case', 'cabin', 'worn'];

export const encode = (placed: readonly Placed[]): Record<string, number> =>
  Object.fromEntries(placed.map(({ id, bag, x, y, turn }) => [`at:${id}`, PLACES.indexOf(bag) * 10_000 + x * 1000 + y * 10 + turn]));

export const decode = (extra: Record<string, number>): Placed[] => Object.entries(extra).filter(([name]) => name.startsWith('at:')).map(([name, code]) => ({
  id: name.slice(3), bag: PLACES[Math.floor(code / 10_000)], x: Math.floor(code / 1000) % 10, y: Math.floor(code / 10) % 100, turn: code % 10,
}));
