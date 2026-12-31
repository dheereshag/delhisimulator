import * as z from 'zod';

/** Nobody fails here. It goes well, it goes sideways, or it goes on tomorrow. */
const resultSchema = z.enum(['clean', 'crooked', 'cooked']);
export type Result = z.infer<typeof resultSchema>;

const counts = z.record(z.string(), z.number());

const placeSchema = z.object({
  /** The beat he is in. */
  beat: z.int().min(0).default(0),
  /** Whatever the scene has to remember: chairs left, houses won, the answer he gave. */
  memo: counts.default({}),
});
export type Place = z.infer<typeof placeSchema>;

export const missionsSchema = z.object({
  /** What he is in the middle of. */
  active: placeSchema.extend({ id: z.string() }).nullable().default(null),
  /** Put down half way, to be taken up again. */
  shelf: z.record(z.string(), placeSchema).default({}),
  /** Calls that he has not answered with a yes, the minute each of them came, and whether he let it ring. */
  offers: z.array(z.object({ id: z.string(), at: z.number(), missed: z.boolean().default(false) })).default([]),
  /** Not again before this day. */
  rests: z.record(z.string(), z.int()).default({}),
  done: z.record(z.string(), z.object({ result: resultSchema, day: z.int(), choice: z.string() })).default({}),
  /** Consequences that have already come back to him. */
  echoed: z.array(z.string()).default([]),
  /** What each caller thinks of him, 0 to 100. */
  standing: counts.default({}),
  calledAt: z.number().default(-9999),
  /** Clean ones in a row, or below zero, the ones that were not. Moves the timing windows, and nobody says so. */
  run: z.int().default(0),
});
export type Missions = z.infer<typeof missionsSchema>;

export const initialMissions = (): Missions => missionsSchema.parse({});
