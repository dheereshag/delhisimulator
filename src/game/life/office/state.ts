import * as z from 'zod';
import type { SimState } from '../../types.ts';

/**
 * His life at work: the personnel file, leave, what today has brought, and what happens between two jobs.
 * Which company and which rung is in careerState.ts. The rules are in the files next to this one.
 */
const count = z.int().min(0).default(0);

const markSchema = z.object({
  kind: z.string(),
  day: z.int(),
  points: z.number(),
  /** Points still standing. A mark worked down to nothing gets a stamp and fades. */
  left: z.number().min(0),
});
export type Mark = z.infer<typeof markSchema>;

const creditSchema = z.object({ kind: z.string(), day: z.int(), points: z.number() });
export type Credit = z.infer<typeof creditSchema>;

const requestSchema = z.object({
  id: z.int(),
  kind: z.enum(['casual', 'sick', 'earned', 'owed', 'unpaid']),
  from: z.int(),
  days: z.int().min(1),
  reason: z.string(),
  tone: z.string(),
  askedOn: z.int(),
  /** Minute since the first midnight when the answer is in. */
  answerAt: z.number(),
  // Drawn when it is sent, so that a reload changes nothing.
  answer: z.enum(['approved', 'half', 'refused', 'discuss', 'lost']),
  /** The boss's words. */
  words: z.string(),
  seen: z.boolean().default(false),
  /** Counter-moves already used on this one. */
  moves: z.array(z.string()).default([]),
  /** He goes whatever they said, and they know it. */
  anyway: z.boolean().default(false),
});
export type LeaveRequest = z.infer<typeof requestSchema>;
export type LeaveKind = LeaveRequest['kind'];

const todaySchema = z.object({
  day: count,
  tickets: count,
  /** Which ones in the tray they were. */
  closed: z.array(z.int()).default([]),
  /** Mistake-free ones. */
  clean: count,
  promised: count,
  /** Things that have happened: 'standup', 'lunch', 'slump', 'meeting', 'crisis', 'printer', 'cake', 'race'. */
  done: z.array(z.string()).default([]),
  /** Minutes he let the clock do the work. */
  idled: count,
  /** Whether he rang, and whether the reason was his own fault, somebody else's or an invention. */
  called: z.enum(['no', 'true', 'cause', 'thin']).default('no'),
  /** Somebody is holding the lift. */
  lift: z.boolean().default(false),
});
export type Today = z.infer<typeof todaySchema>;

const planSchema = z.object({ until: z.int(), extended: z.boolean(), onTime: count, tickets: count, absent: count });
export type Plan = z.infer<typeof planSchema>;

const cutSchema = z.object({ day: z.int(), roll: z.number(), known: z.boolean().default(false) });

const spellSchema = z.object({
  since: z.int(),
  why: z.enum(['cut', 'plan', 'quit', 'vanished']),
  /** What Mum knows. */
  told: z.enum(['not yet', 'yes', 'hidden']).default('not yet'),
  lies: count,
  /** Parts of the chapter already played. */
  beat: count,
  /** Wages a vanished company never paid. */
  claim: count,
});
export type Spell = z.infer<typeof spellSchema>;

export const officeSchema = z.object({
  marks: z.array(markSchema).default([]),
  /** What took points off, latest first. */
  credits: z.array(creditSchema).default([]),
  /** 0 good, 1 a word in the corridor, 2 a letter, 3 the plan, 4 the last meeting. */
  stage: z.int().min(0).max(4).default(0),
  plan: planSchema.nullable().default(null),
  /** Days of leave left, by kind. */
  leave: z.object({ casual: z.number(), sick: z.number(), earned: z.number(), owed: z.number() }).default({ casual: 2, sick: 2, earned: 0, owed: 0 }),
  requests: z.array(requestSchema).default([]),
  /** Sundays he has agreed to work. Each one is worth a day owed. */
  sundays: z.array(z.int()).default([]),
  /** The last day each reason was used. The boss keeps a list. */
  excuses: z.record(z.string(), z.int()).default({}),
  nextId: z.int().default(1),
  today: todaySchema.default(() => todaySchema.parse({})),
  /** How well colleagues know him, and how much of their story they have told. */
  people: z.record(z.string(), z.number()).default({}),
  beats: z.record(z.string(), z.int()).default({}),
  /** 0 to 100. Nobody shows him this one; he can only read the biscuits. */
  health: z.number().default(62),
  cut: cutSchema.nullable().default(null),
  lastCut: count,
  /** Set while he has no job. */
  spell: spellSchema.nullable().default(null),
  /** What is in the cardboard box he is carrying home. */
  box: z.array(z.string()).nullable().default(null),
  /** A room on the hall stage that belongs to this feature. */
  room: z.enum(['floor', 'interview']).nullable().default(null),
  /** How far an interview has got, so that nobody hears the questions twice. */
  talk: z.object({ company: z.string(), day: z.int(), mood: z.number(), answered: z.int().min(0) }).nullable().default(null),
  /** Colleagues who were let go instead of him. */
  gone: z.array(z.string()).default([]),
  /** Mood of the people who work for him, from the third rung on. */
  spirit: z.number().min(0).max(100).default(50),
  /** The last day of each thing that may not happen every week. */
  last: z.record(z.string(), z.int()).default({}),
  /** Set aside by both sides every shift. Three quarters come back when he loses the job. */
  pension: z.number().default(0),
});
export type Office = z.infer<typeof officeSchema>;

export const initialOffice = (): Office => officeSchema.parse({});

export function patchOffice(state: SimState, change: Partial<Office>): SimState {
  return { ...state, life: { ...state.life, office: { ...state.life.office, ...change } } };
}

/** Today's page of the diary, empty again every morning. */
export function todayOf({ day, life: { office } }: SimState): Today {
  return office.today.day === day ? office.today : { ...todaySchema.parse({}), day };
}

export const patchToday = (state: SimState, change: Partial<Today>): SimState => patchOffice(state, { today: { ...todayOf(state), ...change } });

export const happened = (state: SimState, what: string): boolean => todayOf(state).done.includes(what);

export function tick(state: SimState, what: string): SimState {
  return happened(state, what) ? state : patchToday(state, { done: [...todayOf(state).done, what] });
}

/** Whether something that may not happen every week is due again. */
export const restedSince = (state: SimState, what: string, days: number): boolean => state.day - (state.life.office.last[what] ?? -99) >= days;
export const remember = (state: SimState, what: string): SimState => patchOffice(state, { last: { ...state.life.office.last, [what]: state.day } });
