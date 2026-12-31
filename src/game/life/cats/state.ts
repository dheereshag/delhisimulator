import * as z from 'zod';

export const known = z.object({ trust: z.int().min(0).default(0), fedOn: z.int().min(0).default(0), strokedOn: z.int().min(0).default(0), metOn: z.int().min(0).default(0) });
export type Known = z.infer<typeof known>;

export const catsSchema = z.object({
  known: z.record(z.string(), known).default({}),
  /** The one who has moved in. */
  home: z.string().nullable().default(null),
  sinceOn: z.int().min(0).default(0),
  brokeOn: z.int().min(0).default(0),
  /** How many things have gone over the edge. */
  broken: z.int().min(0).default(0),
  greetedOn: z.int().min(0).default(0),
});
export type Cats = z.infer<typeof catsSchema>;
export const initialCats = (): Cats => catsSchema.parse({});
