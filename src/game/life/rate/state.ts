import * as z from 'zod';

export const officeSchema = z.object({
  /** Payments and polite refusals so far. */
  paid: z.int().min(0).default(0),
  refused: z.int().min(0).default(0),
  /** Clean refusals since he last paid. */
  streak: z.int().min(0).default(0),
  /** Nobody asks before this day. */
  quietUntil: z.int().min(0).default(0),
  /** The last thing he paid there, which can still be reported for a week. */
  last: z.object({ day: z.int(), amount: z.number().min(0) }).nullable().default(null),
});
export type OfficeRecord = z.infer<typeof officeSchema>;

export const rateSchema = z.object({
  offices: z.record(z.string(), officeSchema).default({}),
  /** Pencil marks on the cover of his file, and the day the last one was made or faded. */
  marks: z.int().min(0).max(6).default(0),
  markedOn: z.int().min(0).default(0),
  /** What the honest half of the city thinks of him. */
  spine: z.int().min(0).default(0),
});
export type Rate = z.infer<typeof rateSchema>;

export const initialRate = (): Rate => rateSchema.parse({});
