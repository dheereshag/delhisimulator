import * as z from 'zod';

/** Where he lives: what the lane thinks of him, and what it has put in his way this morning. */
export const galiSchema = z.object({
  respect: z.number().min(0).max(100).default(10),
  /** The last day of every small thing that counts once a day. */
  did: z.record(z.string(), z.int()).default({}),
  /** Respect earned by small things today, of which a lane can only take in so much. */
  talked: z.object({ day: z.int(), points: z.number() }).default({ day: 0, points: 0 }),
  today: z.object({
    day: z.int(),
    morning: z.string().nullable(),
    state: z.enum(['open', 'eased', 'done']),
  }).default({ day: 0, morning: null, state: 'done' }),
  /** Which mornings he has had, and when last. */
  seen: z.record(z.string(), z.int()).default({}),
  solved: z.int().default(0),
  /** Things that stay: a tyre mark, a lamp that works, a sign with his photograph in it. */
  kept: z.array(z.string()).default([]),
  /** The day he lent Shabnam the money for a shutter, and whether it came home. */
  loan: z.object({ day: z.int(), back: z.boolean() }).nullable().default(null),
  /** Days on which he has walked the whole lane, and the last of them. */
  walks: z.object({ day: z.int(), days: z.int() }).default({ day: 0, days: 0 }),
});
export type Gali = z.infer<typeof galiSchema>;

export const initialGali = (): Gali => galiSchema.parse({});
