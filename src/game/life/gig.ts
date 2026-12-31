import * as z from 'zod';
import { DISHES, DROPS, KITCHENS, type DishId, type DropId, type KitchenId } from './gig/goods.ts';

const count = z.int().min(0);
const idOf = <T extends string>(table: Record<T, unknown>) => z.enum(Object.keys(table) as [T, ...T[]]);
const place = z.object({ x: z.number(), y: z.number() });

const offerSchema = z.object({
  id: count,
  /** Food by scooter, food on foot, or a passenger. */
  kind: z.enum(['food', 'walk', 'ride']),
  dish: idOf<DishId>(DISHES).nullable(),
  /** Passengers are picked up where others get their dinner. */
  from: z.union([idOf<KitchenId>(KITCHENS), idOf<DropId>(DROPS)]),
  to: idOf<DropId>(DROPS),
  /** A regular, a guest or a passenger. */
  who: z.string(),
  /** Pixels by road from one to the other. */
  px: count,
  /** Pixels by road to the pick-up when it was offered. */
  away: count.default(0),
  fare: count,
  minutes: count,
  /** Gone to another rider at this minute. */
  until: z.number(),
  surge: z.string().default(''),
});
export type Offer = z.infer<typeof offerSchema>;

const jobSchema = offerSchema.extend({
  stage: z.enum(['fetch', 'carry']),
  due: z.number(),
  taken: z.number(),
  pickedAt: z.number().default(0),
  /** What bumps have done to it so far, 0 to 100. Weather is worked out from the time. */
  damage: z.number().min(0).default(0),
  /** Rupees promised, or taken off, along the way. */
  extra: z.int().default(0),
  tipBoost: z.number().default(1),
  /** What is going to go wrong, until it has been dealt with. */
  trouble: z.string().nullable().default(null),
  /** Where the customer really is. */
  at: place,
  found: z.boolean().default(true),
});
export type Job = z.infer<typeof jobSchema>;

const met = z.object({ times: count, day: count });

/** The Zaldi rider app. */
export const gigSchema = z.object({
  /** Average of recent deliveries, 1 to 5. */
  rating: z.number().min(1).max(5).default(4.2),
  /** Deliveries in a row with four stars or more. */
  streak: count.default(0),
  earnedToday: z.number().default(0),
  earnedOn: count.default(0),
  doneToday: count.default(0),
  week: z.object({ id: count, earned: z.number(), done: count }).default(() => ({ id: 0, earned: 0, done: 0 })),
  best: z.object({ day: z.number(), week: z.number(), streak: count, spare: count }).default(() => ({ day: 0, week: 0, streak: 0, spare: 0 })),
  tier: z.int().min(0).max(4).default(0),
  online: z.boolean().default(false),
  /** Offers made so far. Seeds the next one, so reloading never changes it. */
  seq: count.default(0),
  board: z.array(offerSchema).default([]).catch([]),
  bag: z.array(jobSchema).default([]).catch([]),
  nextAt: z.number().default(0),
  skips: count.default(0),
  met: z.record(z.string(), met).default({}),
  /** One-off customers of late, so that nobody met once turns up again tomorrow. */
  recent: z.array(z.string()).default([]),
  /** Souvenirs of finished stories, and favours people owe him. */
  keepsakes: z.array(z.string()).default([]),
  toffees: count.default(0),
});
export type Gig = z.infer<typeof gigSchema>;

export const initialGig = (): Gig => gigSchema.parse({});
