import * as z from 'zod';
import { PRICES } from './stall/gear.ts';

const count = z.number().min(0);

const till = z.object({
  /** The day this belongs to, and the first hour of it that has not been settled. */
  day: z.int().min(0).default(0),
  hour: z.int().min(0).default(0),
  cups: count.default(0),
  /** People who came and got nothing. */
  missed: count.default(0),
  takings: count.default(0),
  /** What today’s cups were priced at, all together. */
  asked: count.default(0),
  /** What the helper has earned so far today. */
  wages: count.default(0),
  /** Hours somebody stood behind the counter. */
  open: count.default(0),
  /** Stars of today’s own rush, or 0. */
  stars: count.default(0),
});
export type Till = z.infer<typeof till>;

const staff = z.object({ id: z.string(), wage: z.int().min(0), mood: z.number().min(0).max(100).default(65), since: z.int().default(0), off: z.int().default(0), treated: z.int().default(0) });

/** His own chai stall. */
export const stallSchema = z.object({
  owned: z.boolean().default(false),
  since: z.int().min(0).default(0),
  /** What the painter wrote on the sign. */
  name: z.string().max(12).default('CHAI'),
  spot: z.string().default('market'),
  /** Places he has paid the deposit for. */
  spots: z.array(z.string()).default(['market']),
  upgrades: z.array(z.string()).default([]),
  staff: staff.nullable().default(null).catch(null),
  /** Helpers who have left, on which day, and in what mood. */
  former: z.record(z.string(), z.object({ day: z.int(), mood: z.number() })).default({}).catch({}),
  price: z.number().default(PRICES.fair),
  /** What is in the tins, in cups. Milk only lasts until closing time. */
  milk: count.default(0),
  tea: count.default(0),
  ginger: count.default(0),
  /** Litres every morning, and packets and bags to keep in the tins. */
  order: z.object({ milk: z.int().min(0).default(5), tea: z.int().min(0).default(3), ginger: z.int().min(0).default(4) }).default({ milk: 5, tea: 3, ginger: 4 }),
  reputation: z.number().min(0).max(100).default(20),
  till: till.default(() => till.parse({})).catch(() => till.parse({})),
  /** One line a day. `stock` is the part of it that went into milk, tea and ginger for the next one. */
  ledger: z.array(z.object({ day: z.int(), cups: z.int(), profit: z.number(), missed: z.int().default(0), stock: z.number().default(0) })).default([]),
  reviews: z.array(z.object({ day: z.int(), who: z.string(), stars: z.int(), text: z.string() })).default([]),
  /** Who or what is waiting for an answer today. */
  event: z.object({ id: z.string(), day: z.int() }).nullable().default(null).catch(null),
  /** The last day on which something could have happened. */
  stirredOn: z.int().min(0).default(0),
  /** The last things that happened, newest first. */
  past: z.array(z.string()).default([]),
  /** Something that changes how many people come, for a while. */
  boost: z.object({ factor: z.number(), until: z.int(), why: z.string(), price: z.number().optional() }).nullable().default(null).catch(null),
  /** Things Raghu has already told him. */
  told: z.array(z.string()).default([]),
  licence: z.boolean().default(false),
  /** Times an official went away with an envelope. */
  envelopes: z.int().min(0).default(0),
  /** The day of his own last rush, and how many there have been. */
  rushedOn: z.int().min(0).default(0),
  rushes: z.int().min(0).default(0),
});
export type Stall = z.infer<typeof stallSchema>;

export const initialStall = (): Stall => stallSchema.parse({});
