import * as z from 'zod';

export const HOUSE_IDS = ['popular', 'fittown', 'twentyfour'] as const;
export type HouseId = typeof HOUSE_IDS[number];
export const PLAN_IDS = ['day', 'month', 'quarter', 'year'] as const;
export type PlanId = typeof PLAN_IDS[number];
/** The things made of paper, steel and glass that open over the floor. */
export type GymView = 'desk' | 'board' | 'call' | 'form';

const count = z.int().min(0).default(0);

const memberSchema = z.object({
  plan: z.enum(PLAN_IDS),
  from: z.int(),
  /** The last day the door opens. */
  until: z.int(),
  paid: z.number().min(0),
  /** Renews by itself at the end, as the small print says. */
  renews: z.boolean().default(false),
  /** A bank paid for it, and would like it back. */
  loan: z.boolean().default(false),
  freezes: count,
  frozenUntil: count,
});
export type Member = z.infer<typeof memberSchema>;

const recordSchema = z.object({ load: z.number(), reps: z.int(), day: z.int() });
export type GymRecord = z.infer<typeof recordSchema>;

/** Where leaving has got to: a reference number, then a form, then a wait. */
const leavingSchema = z.object({
  house: z.enum(HOUSE_IDS),
  ref: z.string(),
  day: z.int(),
  /** The day the money arrives, once the form has been accepted. */
  refundOn: count,
  amount: z.number().min(0).default(0),
});

export const gymSchema = z.object({
  /** Whose floor he is standing on, when he is on one. */
  inside: z.enum(HOUSE_IDS).default('popular'),
  /** Something soft that does not belong to him yet. */
  towel: z.boolean().default(false),
  members: z.partialRecord(z.enum(HOUSE_IDS), memberSchema).default({}),
  visits: z.partialRecord(z.enum(HOUSE_IDS), z.int()).default({}),
  lastVisit: count,
  /** Days he trained, latest last. */
  days: z.array(z.int()).default([]),
  today: z.object({ day: z.int(), sets: z.array(z.string()), coach: z.boolean() }).default({ day: 0, sets: [], coach: false }),
  records: z.record(z.string(), recordSchema).default({}),
  /** What he put on last time, and how many clean sets he has done, by station. */
  loads: z.record(z.string(), z.number()).default({}),
  clean: z.record(z.string(), z.int()).default({}),
  /** Where he is in push, pull, legs, rest, once he has a plan. */
  plan: z.object({ on: z.boolean(), step: z.int().min(0).max(3), rounds: z.int().min(0) }).default({ on: false, step: 0, rounds: 0 }),
  /** 0 is a towel on somebody else's bench, 100 is everybody saving his. */
  manners: z.number().min(0).max(100).default(20),
  /** The last day of every small thing that counts once a day, and scenes seen for each person. */
  did: z.record(z.string(), z.int()).default({}),
  scenes: z.record(z.string(), z.int()).default({}),
  /** Small print he has photographed, lines he has had crossed out, and starbursts he has peeled. */
  read: z.array(z.string()).default([]),
  struck: z.array(z.string()).default([]),
  /** The desk has already dropped the joining fee to keep him in the chair. */
  haggled: z.boolean().default(false),
  leaving: leavingSchema.nullable().default(null),
  /** The day of the last telephone call to Member Happiness. */
  calledOn: count,
  left: z.array(z.enum(HOUSE_IDS)).default([]),
});
export type Gym = z.infer<typeof gymSchema>;

export const initialGym = (): Gym => gymSchema.parse({});
