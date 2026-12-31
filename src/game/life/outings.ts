import * as z from 'zod';

const shot = z.object({
  /** 1 to 5, the best he has managed. */
  stars: z.int().min(1).max(5),
  day: z.int(),
  minute: z.number(),
});
export type Shot = z.infer<typeof shot>;

const trip = z.object({
  place: z.string(),
  /** Who came along, or null. */
  friend: z.string().nullable().default(null),
  day: z.int().default(1),
  /** What the friend has already remarked on. */
  said: z.array(z.string()).default([]),
});
export type Trip = z.infer<typeof trip>;

/** Where he has been and what has happened to him there. */
export const outingsSchema = z.object({
  /** Metro day-trip destinations visited, and the souvenirs and photographs brought home. */
  visited: z.array(z.string()).default([]),
  postcards: z.array(z.string()).default([]),
  /** Rupees on the smart card, and whether he has one at all. */
  metroCard: z.number().min(0).default(0),
  carded: z.boolean().default(false),
  festivals: z.array(z.string()).default([]),
  encounters: z.record(z.string(), z.int()).default({}),
  lastEncounter: z.number().default(0),
  /** The outing he is on now. */
  trip: trip.nullable().default(null).catch(null),
  /** Journeys made, there and back. */
  rides: z.int().min(0).default(0),
  /** Things brought home, by the id of the place they come from. */
  souvenirs: z.array(z.string()).default([]),
  /** The last day on which he did each thing, and his best result at it. */
  doneOn: z.record(z.string(), z.int()).default({}),
  best: z.record(z.string(), z.number()).default({}),
  /** Secrets found, and what has happened in the story of the letter. */
  found: z.array(z.string()).default([]),
  /** Chapters heard from each of the people out there, and the day of the last. */
  heard: z.record(z.string(), z.int().min(0)).default({}),
  heardOn: z.record(z.string(), z.int()).default({}),
  /** The best photograph of each subject. The pictures themselves are kept in the browser under the name of this film. */
  album: z.record(z.string(), shot).default({}).catch({}),
  film: z.string().default(''),
  /** Prints hanging at Kavya's table, and the Sunday they are for. */
  hanging: z.array(z.string()).default([]),
  hangingOn: z.int().min(0).default(0),
  sold: z.array(z.string()).default([]),
  /** Postcards on their way to Mum: the place, and the day it arrives. */
  posted: z.record(z.string(), z.int()).default({}),
});
export type Outings = z.infer<typeof outingsSchema>;

export const initialOutings = (): Outings => outingsSchema.parse({});
