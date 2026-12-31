import * as z from 'zod';
import { HOME_IDS, MARKET } from './homes.ts';

const home = z.enum(HOME_IDS);
const market = z.enum(MARKET);
const count = z.int().min(0);

/** A home that somebody showed him, and what he noticed while he was there. */
const viewed = z.object({
  on: count, found: z.array(z.string()).default([]), checked: z.array(z.string()).default([]),
  /** Things he has tried on this visit. */
  tries: count.default(0),
});
export type Viewed = z.infer<typeof viewed>;

const lodger = z.object({ who: z.string(), rent: count, since: count, /** Weeks for which he has paid nothing. */ behind: count.default(0) });
export type Lodger = z.infer<typeof lodger>;

const held = z.object({
  home: market,
  /** Which of the ones on the market it was. */
  listing: z.string(),
  how: z.enum(['rent', 'own']),
  /** Rupees for 30 days, or what he paid for it. */
  price: count,
  deposit: count.default(0),
  since: count,
  /** Faults that nobody has mended yet, whether he knows of them or not. */
  faults: z.array(z.string()).default([]),
  /** Faults that have shown themselves, and the days on which he looked away. */
  broken: z.record(z.string(), count).default({}),
  /** Somebody else’s name is on the papers too. */
  joint: z.boolean().default(false),
  /** Papers still in the last owner’s name. */
  open: z.array(z.enum(['society', 'power'])).default([]),
  lodger: lodger.nullable().default(null),
});
export type Held = z.infer<typeof held>;

const deal = z.object({
  home: market, listing: z.string(), how: z.enum(['rent', 'own']), price: count, asked: count,
  step: z.enum(['token', 'money', 'papers', 'registry', 'wait', 'keys']),
  startedOn: count,
  /** Already handed over, and whether there is a dated receipt for it. */
  token: count.default(0), receipt: z.boolean().default(false),
  weeks: count.default(0), upFront: count.default(0), joint: z.boolean().default(false),
  /** Papers he has with him for the registry, and what has been done there. */
  papers: z.array(z.string()).default([]), stamped: z.array(z.string()).default([]),
  /** For a tower that is not there yet. */
  readyOn: count.default(0), promised: count.default(0), united: z.boolean().default(false),
});
export type Deal = z.infer<typeof deal>;

export const propertySchema = z.object({
  home: home.default('room'),
  movedOn: count.default(0),
  held: z.array(held).default([]),
  deal: deal.nullable().default(null),
  viewed: z.record(z.string(), viewed).default({}),
  /** A visit to somebody else’s home that is going on now. */
  visit: z.string().nullable().default(null),
  /** Listings that somebody else was quicker for. */
  gone: z.record(z.string(), count).default({}),
  /** Money from people who will not charge him for it, in the only currency they accept. */
  owes: z.record(z.string(), z.object({ amount: count, due: count })).default({}),
  /** Days on which things happened, by name. Anything that only happens once or once a day is here. */
  did: z.record(z.string(), count).default({}),
  /** Everything of his that is still in boxes. */
  packed: z.boolean().default(false),
  /** Boxes that he has not opened since the last move. */
  boxes: count.default(0),
  /** How the furniture got there: 0 to 1. */
  care: z.number().min(0).max(1).default(1),
  /** The thing that broke on the way. */
  broke: z.string().default(''),
  society: z.object({ standing: z.int().min(-10).max(20).default(0), motions: z.record(z.string(), z.boolean()).default({}), met: count.default(0) }).default(() => ({ standing: 0, motions: {}, met: 0 })),
  /** What Mr. Khanna of the bank has allowed, and when. */
  khanna: z.object({ on: count.default(0), longer: z.boolean().default(false) }).default(() => ({ on: 0, longer: false })),
});
export type Property = z.infer<typeof propertySchema>;

export const initialProperty = (): Property => propertySchema.parse({});
