import * as z from 'zod';
import type { SeasonId } from '../../calendar.ts';

export const KINDS = ['marigold', 'rose', 'jasmine', 'hibiscus', 'sunflower', 'lantana', 'bougainvillea'] as const;
export type Kind = typeof KINDS[number];

interface Flower {
  name: string;
  /** With its article, in the middle of a sentence. */
  one: string;
  /** Days that a cut stem looks like a flower. */
  keeps: number;
  /** Days until the plant has new ones. */
  regrows: number;
  seasons: readonly SeasonId[];
  /** Said over the first one of its kind. */
  first: string;
}

const ALWAYS: readonly SeasonId[] = ['smog', 'winter', 'spring', 'summer', 'monsoon'];

export const FLOWERS: Record<Kind, Flower> = {
  marigold: { name: 'Marigold', one: 'a marigold', keeps: 2, regrows: 3, seasons: ['smog', 'winter', 'spring'], first: 'A marigold. It smells of weddings, buses and Tuesday.' },
  rose: { name: 'Rose', one: 'a rose', keeps: 2, regrows: 4, seasons: ['smog', 'winter', 'spring'], first: 'A rose. It has taken a drop of blood as a deposit.' },
  jasmine: { name: 'Jasmine', one: 'some jasmine', keeps: 1, regrows: 2, seasons: ['spring', 'summer', 'monsoon'], first: 'Jasmine. Small, and it has already told the whole lane.' },
  hibiscus: { name: 'Hibiscus', one: 'a hibiscus', keeps: 1, regrows: 2, seasons: ['spring', 'summer', 'monsoon'], first: 'A hibiscus. One day long, and it does not seem worried.' },
  sunflower: { name: 'Sunflower', one: 'a sunflower', keeps: 2, regrows: 6, seasons: ['spring', 'summer'], first: 'A sunflower. Carrying it feels like walking beside somebody taller.' },
  lantana: { name: 'Lantana', one: 'some lantana', keeps: 2, regrows: 2, seasons: ALWAYS, first: 'Lantana. Nobody planted it, and nobody has managed to stop it.' },
  bougainvillea: { name: 'Bougainvillea', one: 'some bougainvillea', keeps: 2, regrows: 3, seasons: ALWAYS, first: 'Bougainvillea. The colour is only leaves, but I will not tell anybody.' },
};

const stem = z.object({ kind: z.enum(KINDS), day: z.int().min(0) });
export type Stem = z.infer<typeof stem>;

export const flowersSchema = z.object({
  /** The day on which each plant was last picked. */
  picked: z.record(z.string(), z.int().min(0)).default({}),
  bunch: z.array(stem).default([]),
  /** The bunch has a string round it, and is given away whole. */
  tied: z.boolean().default(false),
  /** In the glass at home, and the day they were put into fresh water. */
  glass: z.array(stem).default([]),
  wateredOn: z.int().min(0).default(0),
  given: z.record(z.string(), z.object({ day: z.int().min(0), times: z.int().min(0) })).default({}),
  /** Owners who have said that he may. */
  allowed: z.array(z.string()).default([]),
  /** Kinds he has picked at least once. */
  known: z.array(z.string()).default([]),
});
export type Flowers = z.infer<typeof flowersSchema>;
export const initialFlowers = (): Flowers => flowersSchema.parse({});
