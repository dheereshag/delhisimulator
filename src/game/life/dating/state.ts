import * as z from 'zod';
import type { SimState } from '../../types.ts';

export const WOMAN_IDS = ['anjali', 'samira', 'ishita', 'noor', 'priya', 'kavya'] as const;
export type WomanId = typeof WOMAN_IDS[number];

/** What the two of them are. Nobody goes backwards from `past`, but friendship and a second beginning are both possible. */
export const STAGES = ['stranger', 'met', 'seeing', 'together', 'home', 'engaged', 'married', 'past'] as const;
export type Stage = typeof STAGES[number];

const count = z.int().min(0);
const share = z.number().min(0).max(100);
const list = z.array(z.string()).default([]);

const bondSchema = z.object({
  stage: z.enum(STAGES).default('stranger'),
  /** 0 to 100. The player never sees the numbers, only what they do to her. */
  interest: share.default(20),
  comfort: share.default(15),
  trust: share.default(15),
  /** What each has gained since the week began, because nobody can be hurried. */
  week: count.default(0),
  gained: z.tuple([z.number(), z.number(), z.number()]).default([0, 0, 0]),
  metOn: count.default(0),
  /** The last day they talked on the street, and went anywhere. */
  talkedOn: count.default(0),
  datedOn: count.default(0),
  dates: count.default(0),
  /** How often they have done each thing. */
  kinds: z.record(z.string(), count).default({}),
  /** What she has told him, and what he has shown he remembers. */
  told: list,
  used: list,
  /** Questions they have been through, and what he said. */
  asked: z.record(z.string(), count).default({}),
  /** Weeks of her own work that have gone well. It happens with him or without him. */
  goal: count.default(0),
  goalWeek: count.default(0),
  cheered: count.default(0),
  /** She said no, or something hurt. Nobody writes until this day. */
  quietUntil: count.default(0),
  noes: count.default(0),
  quarrel: z.string().nullable().default(null),
  quarrelOn: count.default(0),
  /** Things he said that are not true, with the day each comes out. */
  lies: z.record(z.string(), count).default({}),
  /** Things he told her although nobody asked. */
  truths: list,
  /** Messages of his that she has not answered. */
  waiting: count.default(0),
  wroteOn: count.default(0),
  /** Bigger evenings they have had: her friends, her parents, his mother, the families. */
  marks: list,
});
export type Bond = z.infer<typeof bondSchema>;

const noteSchema = z.object({ who: z.string(), mine: z.boolean(), text: z.string(), day: count, minute: count, read: z.boolean() });
export type Note = z.infer<typeof noteSchema>;

const planSchema = z.object({ who: z.enum(WOMAN_IDS), kind: z.string(), day: count, minute: count, late: z.boolean().default(false) });
/** Somewhere to be, with somebody, at a time. */
export type Plan = z.infer<typeof planSchema>;

const answerSchema = z.object({ who: z.enum(WOMAN_IDS), at: count, text: z.string(), plan: planSchema.nullable().default(null) });

const weddingSchema = z.object({
  who: z.enum(WOMAN_IDS),
  size: z.enum(['court', 'garden', 'band']).default('court'),
  day: count,
  paid: count.default(0),
  /** Who does what, by job. */
  jobs: z.record(z.string(), z.string()).default({}),
  /** How many parts of the day are over. */
  part: count.default(0),
  score: z.number().default(0),
});
export type Wedding = z.infer<typeof weddingSchema>;

export const datingSchema = z.object({
  bonds: z.partialRecord(z.enum(WOMAN_IDS), bondSchema).default({}),
  notes: z.array(noteSchema).default([]),
  /** The one arrangement he has, and the answers that are on their way. */
  plan: planSchema.nullable().default(null),
  answers: z.array(answerSchema).default([]),
  /** Two Cups: which strangers he has looked at, and whether he paid for gold. */
  seen: list,
  liked: list,
  gold: z.boolean().default(false),
  lookedOn: count.default(0),
  /** Life on his own, which is one: evenings out alone and what he told the aunties. */
  alone: count.default(0),
  aloneOn: count.default(0),
  asks: count.default(0),
  askedOn: count.default(0),
  /** Things that went wrong on the way, by id, so that they do not go wrong twice in a row. */
  mishaps: list,
  wedding: weddingSchema.nullable().default(null),
  married: z.object({ who: z.enum(WOMAN_IDS), day: count, size: z.string(), score: z.number() }).nullable().default(null),
  /** Who last did the washing up at home, and whose turn it is. */
  sinks: z.object({ his: count.default(0), hers: count.default(0), day: count.default(0) }).default({ his: 0, hers: 0, day: 0 }),
  homeOn: count.default(0),
  day: count.default(0),
});
export type Dating = z.infer<typeof datingSchema>;

export const initialDating = (): Dating => datingSchema.parse({});

const STRANGER: Bond = bondSchema.parse({});
export const NOTES_KEPT = 90;

export const datingOf = (state: SimState): Dating => state.life.dating;
export const patchDating = (state: SimState, change: Partial<Dating>): SimState =>
  ({ ...state, life: { ...state.life, dating: { ...state.life.dating, ...change } } });

export const bondOf = (state: SimState, id: WomanId): Bond => datingOf(state).bonds[id] ?? STRANGER;
export const setBond = (state: SimState, id: WomanId, change: Partial<Bond>): SimState =>
  patchDating(state, { bonds: { ...datingOf(state).bonds, [id]: { ...bondOf(state, id), ...change } } });

export const stageOf = (state: SimState, id: WomanId): Stage => bondOf(state, id).stage;
export const isWoman = (id: string): id is WomanId => (WOMAN_IDS as readonly string[]).includes(id);

const COMMITTED: readonly Stage[] = ['together', 'home', 'engaged', 'married'];
export const committed = (stage: Stage): boolean => COMMITTED.includes(stage);
/** The person he is with, if they have both said so. */
export const partnerOf = (state: SimState): WomanId | null => WOMAN_IDS.find(id => committed(stageOf(state, id))) ?? null;
export const isMarried = (state: SimState): boolean => datingOf(state).married !== null;
export const livesWith = (state: SimState): WomanId | null => WOMAN_IDS.find(id => ['home', 'engaged', 'married'].includes(stageOf(state, id)) && marked(state, id, 'home')) ?? null;

export const marked = (state: SimState, id: WomanId, what: string): boolean => bondOf(state, id).marks.includes(what);
export const mark = (state: SimState, id: WomanId, what: string): SimState =>
  marked(state, id, what) ? state : setBond(state, id, { marks: [...bondOf(state, id).marks, what] });

export const now = ({ day, minuteOfDay }: Pick<SimState, 'day' | 'minuteOfDay'>): number => (day - 1) * 1440 + minuteOfDay;

export function write(state: SimState, who: string, text: string, mine = false): SimState {
  const note: Note = { who, mine, text, day: state.day, minute: Math.floor(state.minuteOfDay), read: mine };
  return patchDating(state, { notes: [...datingOf(state).notes, note].slice(-NOTES_KEPT) });
}
export const unreadNotes = (state: SimState, who?: string): number =>
  datingOf(state).notes.filter(note => !note.read && (!who || note.who === who)).length;
export const readNotes = (state: SimState, who: string): SimState => unreadNotes(state, who)
  ? patchDating(state, { notes: datingOf(state).notes.map(note => note.who === who ? { ...note, read: true } : note) }) : state;
