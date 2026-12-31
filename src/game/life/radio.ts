import * as z from 'zod';

/** What the phone is playing. */
export const radioSchema = z.object({
  station: z.enum(['akash', 'dhol', 'lofi', 'geet']).nullable().default('akash'),
  volume: z.number().min(0).max(1).default(0.6),
});
export type Radio = z.infer<typeof radioSchema>;

export const initialRadio = (): Radio => radioSchema.parse({});
