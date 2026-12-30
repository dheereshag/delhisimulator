import * as z from 'zod';

const slipSchema = z.object({
  /** How many slips this one matter has grown to. */
  slips: z.int().min(1),
  /** The minute at which it grows by another. */
  grows: z.number(),
  /** Nobody asks before this minute. */
  quiet: z.number().default(0),
  /** Times he has said "tomorrow" over the telephone. */
  rung: z.int().default(0),
  /** Times they have rung him since he last spoke to them, and the last day on which they did. */
  missed: z.int().default(0),
  rangOn: z.int().default(0),
});
export type Slip = z.infer<typeof slipSchema>;

export const pressureSchema = z.object({
  slips: z.record(z.string(), slipSchema).default({}),
  /** What he said he would do, and then did not. */
  promises: z.array(z.object({ id: z.string(), to: z.string(), about: z.string() })).default([]),
  /** The last day on which somebody walked after him, and on which the evening with the chairs took place. */
  chasedOn: z.int().default(0),
  reckonedOn: z.int().default(0),
  /** The scooter wears a yellow boot. */
  clamped: z.boolean().default(false),
  buzzedAt: z.number().default(0),
});
export type Pressure = z.infer<typeof pressureSchema>;
export const initialPressure = (): Pressure => pressureSchema.parse({});
