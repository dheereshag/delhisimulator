import * as z from 'zod';

/** What the city remembers about him overnight. */
export const citySchema = z.object({
  /** The last day he petted each animal, by name. */
  pettedOn: z.record(z.string(), z.int().min(0)).default({}),
});
export type City = z.infer<typeof citySchema>;

export const initialCity = (): City => citySchema.parse({});
