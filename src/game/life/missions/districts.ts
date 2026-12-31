import * as z from 'zod';

const DISTRICT_IDS = ['lane', 'market', 'offices', 'permit', 'village'] as const;
export type District = typeof DISTRICT_IDS[number];
export const districts: readonly District[] = DISTRICT_IDS;

const kept = z.object({ market: z.number(), offices: z.number(), permit: z.number(), village: z.number() });
const newsSchema = z.object({ from: z.enum(DISTRICT_IDS), to: z.enum(DISTRICT_IDS), points: z.number(), day: z.int(), held: z.boolean().default(false) });
export type News = z.infer<typeof newsSchema>;

const START = 10;
export const respectSchema = z.object({
  points: kept.default({ market: START, offices: START, permit: START, village: START }),
  /** On its way, on a bicycle. */
  news: z.array(newsSchema).default([]),
  /** The last day on which he took each thing that people keep for him. */
  taken: z.record(z.string(), z.int()).default({}),
});
export type Respect = z.infer<typeof respectSchema>;
export const initialRespect = (): Respect => respectSchema.parse({});
