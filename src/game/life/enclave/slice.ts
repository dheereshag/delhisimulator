import * as z from 'zod';
import { ids } from '../look.ts';

/** Every room he can walk into, all of them dressed on one stage. */
export const ROOMS = {
  valerian: 'Valerian', bakery: 'Crumb and Daughter', arcade: 'Meridian Arcade', gallery: 'Gavel and Daughters', palmyra: 'The Palmyra',
  rooftop: 'The roof of the Palmyra', club: 'The Verandah Club', glasshouse: 'The glasshouse',
} as const;
export type RoomId = keyof typeof ROOMS;

/** How he got past the guard today. */
export const WAYS = ['parcel', 'interview', 'jackets', 'open', 'charity', 'book', 'front', 'known', 'bluff', 'jog', 'tailed', 'invited'] as const;
export type WayIn = typeof WAYS[number];

const count = z.int().min(0).default(0);
const days = z.record(z.string(), z.int()).default({});

export const enclaveSchema = z.object({
  /** Days on which he was let in, politely, and the last of them. */
  visits: count,
  visitedOn: z.int().default(-1),
  turned: count,
  pass: z.object({ day: z.int(), how: z.enum(WAYS) }).nullable().default(null),
  room: z.enum(ids(ROOMS)).nullable().default(null),
  /** Clothes and what goes with them. A copy looks the same to nearly everybody. */
  owns: z.record(z.string(), z.enum(['real', 'copy'])).default({}),
  scentUntil: count,
  /** Fittings done, the day of the last one, and whose name goes inside. */
  suit: z.object({ fitting: z.int().min(0).max(3), on: z.int(), maker: z.enum(['shop', 'lane']) }).nullable().default(null),
  /** How far each story has gone, and the day of its last scene. */
  stories: z.record(z.string(), z.int().min(0)).default({}),
  storyOn: days,
  /** The last day he did each thing that can be done once a day. */
  did: days,
  parcels: z.object({ day: z.int(), done: z.int(), to: z.string().nullable() }).default({ day: -1, done: 0, to: null }),
  club: z.object({ applied: z.int().nullable(), vouched: z.array(z.string()), member: z.boolean() }).default({ applied: null, vouched: [], member: false }),
  /** What the horse thinks of him, 0 to 5. */
  trust: z.int().min(0).max(5).default(0),
  golf: z.object({ rounds: z.int(), best: z.int().nullable() }).default({ rounds: 0, best: null }),
  /** Lots he owns, with what he paid. */
  lots: z.record(z.string(), z.number()).default({}),
});
export type Enclave = z.infer<typeof enclaveSchema>;

export const initialEnclave = (): Enclave => enclaveSchema.parse({});
