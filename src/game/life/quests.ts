import * as z from 'zod';
import type { SimState } from '../types.ts';

const count = z.int().min(0).default(0);
const names = z.array(z.string()).default([]);
const figures = z.record(z.string(), z.number()).default({});

/** One round of tasks from the notice board, with every count as it stood when the paper went up. */
const roundSchema = z.object({
  day: count, ids: names, start: figures,
  /** Finished, whatever he does afterwards, and paid for. */
  ready: names, claimed: names,
});
export type Round = z.infer<typeof roundSchema>;
const emptyRound = (): Round => roundSchema.parse({});

/** Story chapters, daily tasks and achievements. */
export const questsSchema = z.object({
  /** He began with the first hour as it is now, and is shown the city a piece at a time. */
  newcomer: z.boolean().default(false),
  /** Phone apps and other parts of the city that have introduced themselves, and the minute of the last one. */
  arrived: names,
  arrivedAt: count,
  /** Steps of the first days that he has behind him. */
  learnt: names,
  /** Set by “I will find my own way”. */
  alone: z.boolean().default(false),
  /** The chapter he is in, counted from 0. One more than there are means that the story is told. */
  chapter: count,
  /** The day the last one ended. */
  closedOn: count,
  /** Goals finished inside the current chapter. */
  done: names,
  /** The goal he follows on the street, or null for the next one that is open. */
  pinned: z.string().nullable().default(null),
  achievements: names,
  /** Achievements he has not looked at yet. */
  fresh: names,
  /** Wishes for afterwards that have come true. */
  wishes: names,
  daily: roundSchema.default(emptyRound),
  weekly: roundSchema.default(emptyRound),
  /** Days in a row on which he did at least one task, the last of them, and the best run. */
  taskStreak: count,
  streakOn: count,
  streakBest: count,
  /** The highest level of each skill that has been celebrated. */
  levels: z.record(z.string(), z.int()).default({}),
  /** Money, skills and stats when he woke up, so the next morning can show the difference. */
  morning: z.object({ day: z.int(), cash: z.number(), stats: z.record(z.string(), z.number()), skills: figures }).nullable().default(null),
  flatPaid: z.number().min(0).default(0),
  /** The last page of the story has been read, on this day. */
  finished: z.boolean().default(false),
  finishedOn: count,
});
export type Quests = z.infer<typeof questsSchema>;

/** Only a new game starts here. Older saves are read with the defaults above and are nobody's newcomers. */
export const initialQuests = (): Quests => ({ ...questsSchema.parse({}), newcomer: true });

export const questsOf = (state: SimState): Quests => state.life.quests;

export const patchQuests = (state: SimState, change: Partial<Quests>): SimState =>
  ({ ...state, life: { ...state.life, quests: { ...state.life.quests, ...change } } });
