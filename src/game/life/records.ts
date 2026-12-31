import * as z from 'zod';

/** The trunk on the terrace: paper by kind, spools he owns, and what he flies next. */
export const kitesSchema = z.object({
  stock: z.record(z.string(), z.int().min(0)).default({}),
  lines: z.array(z.string()).default([]),
  kite: z.string().default('patang'),
  line: z.string().default('saddi'),
  /** What became of the shiny spool that is sold without a bill. */
  spool: z.enum(['unseen', 'refused', 'held', 'gone']).default('unseen'),
  /** The last day somebody told him about the wind. */
  toldOn: z.int().min(0).default(0),
});
export type Kites = z.infer<typeof kitesSchema>;

export const initialKites = (): Kites => kitesSchema.parse({});

/** Personal bests, and how far up each ladder of opponents he has climbed. */
export const recordsSchema = z.object({
  cricketBest: z.int().min(0).default(0),
  /** Teams beaten so far, which is also the place on the ladder of the next one. */
  cricketTier: z.int().min(0).default(0),
  /** Somebody has explained the bat to him. */
  cricketTaught: z.boolean().default(false),
  kiteTier: z.int().min(0).default(0),
  kiteStreak: z.int().min(0).default(0),
  kites: kitesSchema.default(initialKites).catch(initialKites),
  golgappaBest: z.int().min(0).default(0),
  gymBest: z.int().min(0).default(0),
  rushBest: z.int().min(0).default(0),
  /** Seconds for a row of cones, or 0 before the first clean one. */
  slalomBest: z.number().min(0).default(0),
  playedOn: z.record(z.string(), z.int()).default({}),
});
export type Records = z.infer<typeof recordsSchema>;

export const initialRecords = (): Records => recordsSchema.parse({});
