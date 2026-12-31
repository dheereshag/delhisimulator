import * as z from 'zod';

const minute = z.number().min(0).default(0);

/** What he owns against the weather, and what the weather has done to him. Times are minutes since the first midnight. */
export const comfortSchema = z.object({
  /** How much is left of the umbrella and of the mask's filter, 0 to 100. */
  umbrella: z.number().min(0).max(100).default(0),
  mask: z.number().min(0).max(100).default(0),
  raincoat: z.boolean().default(false),
  blanket: z.boolean().default(false),
  cap: z.boolean().default(false),
  /** The mask is on whenever he is outdoors. */
  masked: z.boolean().default(true),
  /** 0 dry to 100 wrung out. */
  soaked: z.number().min(0).max(100).default(0),
  /** Standing under something, or by a fire. Kept here so that waiting there also counts. */
  covered: z.boolean().default(false),
  /** On a stage with a proper roof, or in another country. Delhi's weather cannot reach him there. */
  away: z.boolean().default(false),
  /** The share of the city’s smoke that reaches him: all of it in Delhi, less among fields. */
  air: z.number().min(0).max(1).default(1),
  warmed: z.boolean().default(false),
  /** Something cold to drink keeps the heat off until then. */
  cooledUntil: minute,
  coldFrom: minute,
  coldUntil: minute,
  /** The last day he stopped to watch the sun go down, sailed a paper boat, or sat with the guard. */
  sunsetDay: minute,
  boatDay: minute,
  /** Metres his best boat has sailed. */
  boatBest: minute,
  firesideDay: minute,
});
export type Comfort = z.infer<typeof comfortSchema>;

export const initialComfort = (): Comfort => comfortSchema.parse({});
