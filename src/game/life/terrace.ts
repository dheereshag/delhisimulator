import * as z from 'zod';

const day = z.int().min(0).default(0);
const tin = z.object({ grown: z.int().min(0).max(3).default(0), wateredOn: day });

export const terraceSchema = z.object({
  /** Aunty has given him the key. */
  open: z.boolean().default(false),
  /** Clothes on the line and clothes already folded, how wet they are, and the day the last load was done. */
  hung: z.array(z.string()).default([]),
  folded: z.array(z.string()).default([]),
  wet: z.number().min(0).max(100).default(0),
  washedOn: day,
  tins: z.record(z.string(), tin).default({}),
  stars: z.array(z.string()).default([]),
  starsOn: day,
  /** Last day he talked to each neighbour, and how often he has. */
  talkedOn: z.record(z.string(), z.int()).default({}),
  talks: z.record(z.string(), z.int()).default({}),
  satOn: day,
  satFun: z.number().min(0).default(0),
  dishOn: day,
  catOn: day,
  /** The day a pigeon moved into the shoebox, or 0. */
  guest: day,
});
export type Terrace = z.infer<typeof terraceSchema>;

export const initialTerrace = (): Terrace => terraceSchema.parse({});
