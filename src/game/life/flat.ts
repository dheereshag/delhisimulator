import * as z from 'zod';
import type { SimState } from '../types.ts';
import { ITEM_IDS, ITEMS, isItem, itemOf, type ItemId, type Perks, type SlotId } from './flat/catalogue.ts';
import { holding } from './loans.ts';
import { HOMES } from './property/homes.ts';

export { benefits, isItem, ITEM_IDS, ITEMS, itemOf, SECTIONS, type Item, type ItemId, type Perks, type SectionId, type SlotId } from './flat/catalogue.ts';

const day = z.int().min(0).default(0);

const orderSchema = z.object({
  id: z.string(),
  day: z.int(),
  /** Earliest minute of that day. */
  minute: z.int().min(0).default(440),
  /** What went wrong on the way, if anything. The second attempt always works. */
  slip: z.enum(['late', 'wrong']).nullable().default(null),
});
export type Order = z.infer<typeof orderSchema>;

/** Furniture, appliances and scooter parts from the Furniture app, and what he does with them. */
export const flatSchema = z.object({
  /** Things bought for the room and the scooter, by item id. */
  owned: z.array(z.string()).default([]),
  /** On the way: arrives at the given day and minute. */
  orders: z.array(orderSchema).default([]),
  /** Boxes outside his door that nobody has opened yet. A wrong one keeps the name of what it should have been. */
  boxes: z.array(z.object({ id: z.string(), wrong: z.boolean().default(false) })).default([]),
  /** Which of several is in use: paint, curtains, sheet. An empty name means the way it came. */
  look: z.record(z.string(), z.string()).default({}),
  /** Parcels that went astray so far, because it stops being funny. */
  slips: z.int().min(0).default(0),
  /** The day he last took the offer of the day. There is no second one until midnight. */
  dealtOn: day,
  /** The money plant: waterings it has had, and the day of the last one. */
  plant: z.object({ sips: z.int().min(0), on: z.int() }).default({ sips: 0, on: 0 }),
  /** Practice points on the guitar, the best share of notes per song, and the day it last counted. */
  guitar: z.object({ practice: z.number().min(0), best: z.record(z.string(), z.number()), on: z.int() }).default({ practice: 0, best: {}, on: 0 }),
  /** Pages read, and the day of the last one. */
  pages: z.array(z.string()).default([]),
  readOn: day,
  /** Second plates in the fridge. */
  leftovers: z.array(z.object({ dish: z.string(), day: z.int() })).default([]),
  coldOn: day,
  /** Minute of the last kettle, counted from the first midnight. */
  kettleAt: z.number().default(-1000),
  /** Channels watched to the end today. */
  watched: z.object({ day: z.int(), channels: z.array(z.string()) }).default({ day: 0, channels: [] }),
  typing: z.object({ day: z.int(), done: z.int().min(0), best: z.number().min(0) }).default({ day: 0, done: 0, best: 0 }),
  sweptOn: day,
  combedOn: day,
  satOn: day,
  /** Meals he had cooked when he last did the washing-up. */
  washed: z.int().min(0).default(0),
});
export type Flat = z.infer<typeof flatSchema>;

export const initialFlat = (): Flat => flatSchema.parse({});

/** The bank knows each thing by this name. */
export const assetOf = (id: ItemId): string => 'flat:' + id;

/** Bought and unpacked, wherever it is now. */
export const bought = ({ life }: SimState, id: ItemId): boolean => life.flat.owned.includes(id);

/** His to use today. The bank takes back what is not paid for. */
export const owns = (state: SimState, id: ItemId): boolean => bought(state, id) && holding(state, assetOf(id)) === 'his';

export const belongings = (state: SimState): ItemId[] => state.life.flat.owned.filter(isItem).filter(id => owns(state, id));

/** Which of several things that take each other's place is in use, or null for the way it came. */
export function inUse(state: SimState, slot: SlotId): ItemId | null {
  const id = state.life.flat.look[slot];
  return id && isItem(id) && owns(state, id) ? id : null;
}

const counts = (state: SimState, id: ItemId): boolean => {
  const { slot } = itemOf(id);
  return owns(state, id) && (!slot || inUse(state, slot) === id);
};

/** What thicker walls do by themselves, whatever stands between them. */
function comesWith({ life: { property: { home } } }: SimState, id: keyof Perks): number {
  return id === 'sleep' ? HOMES[home].sleep : id === 'cooling' ? HOMES[home].cool : 0;
}

/** One perk, added up over everything he owns and uses. */
export function perk(state: SimState, id: keyof Perks): number {
  let sum = comesWith(state, id);
  for (const owned of state.life.flat.owned) if (isItem(owned) && itemOf(owned).perks?.[id] && counts(state, owned)) sum += itemOf(owned).perks![id]!;
  return sum;
}

export const MOST_COSY = 14;

/** Fun from waking up in a room that is his. After a while there is only so much a rug can do. */
export const cosiness = (state: SimState): number => Math.min(MOST_COSY, perk(state, 'cosy')) + HOMES[state.life.property.home].cosy;

/** What people call the room, by how much has been done for it. */
export const ROOMS = [
  { from: 0, name: 'Four walls and a key', mum: '' },
  { from: 3, name: 'Somebody lives here', mum: 'Send me a picture of the room. Not of the food. Of the room.' },
  { from: 8, name: 'A room with opinions', mum: 'I have shown the picture to your aunt. She has looked at it twice. She never looks twice.' },
  { from: 14, name: 'The good room on this floor', mum: 'Your father says it is a waste of money. He has asked me where you got the lamp.' },
  { from: 20, name: 'Home', mum: 'I looked at it for a long time. I was going to say, come home. And then I saw that you are.' },
] as const;

export function roomStage(state: SimState): number {
  const done = perk(state, 'cosy');
  return ROOMS.filter(({ from }) => done >= from).length - 1;
}

/** Things he owns, out of all there are for a part of his life. */
export function collected(state: SimState, part: 'room' | 'scooter'): { have: number; of: number } {
  const all = ITEM_IDS.filter(id => ITEMS[id].part === part);
  return { have: all.filter(id => owns(state, id)).length, of: all.length };
}
