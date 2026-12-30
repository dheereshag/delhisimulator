import * as z from 'zod';

export const COUNTRIES = ['emirates', 'singapore', 'japan', 'switzerland', 'britain'] as const;
export type Country = typeof COUNTRIES[number];

/** Everything he can have in his folder. */
export const PAPERS = ['card', 'certificate', 'birth', 'agreement', 'passbook', 'letter', 'photos', 'copies', 'leave'] as const;
export type PaperId = typeof PAPERS[number];

/**
 * none → paid (form sent, no appointment) → booked → granted (Counter C has stamped, the constable comes)
 * → reported (he was at home, the file sleeps at the station) → printing → posted → issued
 */
export const STAGES = ['none', 'paid', 'booked', 'granted', 'reported', 'printing', 'posted', 'issued'] as const;
export type Stage = typeof STAGES[number];

/** How far he is on the day itself. `token` waits for a number, and the letters are the counters. */
export const STEPS = ['A', 'B', 'C'] as const;
export type Step = typeof STEPS[number];

export const FACES = ['calm', 'smile', 'blink', 'surprised', 'crooked'] as const;
export type Face = typeof FACES[number];

export const PEOPLE = ['sneha', 'kamla', 'grover'] as const;
export type PersonId = typeof PEOPLE[number];

const paperSchema = z.object({
  day: z.int().min(0),
  /** `name`: his name is spelt differently. `stain`: one of Mum's sweets has been lying on it. */
  flaw: z.enum(['name', 'stain']).nullable().default(null),
});
export type Paper = z.infer<typeof paperSchema>;

const visitSchema = z.object({
  day: z.int().min(0),
  step: z.enum(STEPS).default('A'),
  /** The minute at which his number comes up, and whether that counter has already gone to lunch once. */
  callAt: z.number().min(0),
  lunch: z.boolean().default(false),
  /** Counter B has been through the folder, and only the last word is missing. */
  checked: z.boolean().default(false),
  /** Somebody in the corridor has already tried. */
  stopped: z.boolean().default(false),
});
export type Visit = z.infer<typeof visitSchema>;

export const JOBS = ['nameplate', 'witness', 'heater', 'tea'] as const;
export type Job = typeof JOBS[number];

/** The constable, from his call until he has gone. */
const guestSchema = z.object({
  day: z.int().min(0),
  /** When he rings, and how long he waits at the gate. */
  from: z.number().min(0),
  until: z.number().min(0),
  rang: z.boolean().default(false),
  /** Asked once to come after work instead. */
  moved: z.boolean().default(false),
  done: z.array(z.enum(JOBS)).default([]),
});
export type Guest = z.infer<typeof guestSchema>;

const visaSchema = z.object({
  status: z.enum(['waiting', 'granted', 'refused']),
  /** Ready on, given on, or refused on. */
  day: z.int().min(0),
  /** The last day it is good for. */
  until: z.int().min(0).default(0),
  reason: z.string().default(''),
});
export type Visa = z.infer<typeof visaSchema>;

const complaintSchema = z.object({
  office: z.string(),
  /** Facts he had right, out of four. */
  right: z.int().min(0).max(4),
  step: z.enum(['filed', 'resolved', 'reopened', 'asked', 'moved', 'heard', 'returned']),
  day: z.int().min(0),
  /** What he had paid there. It comes back with the receipt, however long that takes. */
  paid: z.number().min(0).default(0),
});
export type Complaint = z.infer<typeof complaintSchema>;

const stampSchema = z.object({ place: z.string(), day: z.int().min(0), way: z.enum(['in', 'out']) });
export type Stamp = z.infer<typeof stampSchema>;

export const papersSchema = z.object({
  stage: z.enum(STAGES).default('none'),
  /** Times the online form has forgotten him. It asks differently each time. */
  thrown: z.int().min(0).default(0),
  /** The day the next thing happens by itself, or the first day it can. */
  due: z.int().min(0).default(0),
  slot: z.object({ day: z.int().min(0), minute: z.int().min(0) }).nullable().default(null),
  papers: z.partialRecord(z.enum(PAPERS), paperSchema).default({}),
  /** Things that somebody has promised to send. */
  coming: z.array(z.object({ paper: z.enum(PAPERS), day: z.int().min(0), flaw: z.enum(['name', 'stain']).nullable().default(null) })).default([]),
  /** The order of his folder, first sleeve first. */
  order: z.array(z.enum(PAPERS)).default([]),
  /** A plastic folder keeps the rain out. Damp papers are read with two fingers. */
  folder: z.boolean().default(false),
  damp: z.int().min(0).max(3).default(0),
  visit: visitSchema.nullable().default(null),
  /** Which of the two rooms he is in, or was in last. */
  room: z.enum(['hall', 'worldwide']).default('hall'),
  /** The man with the key is at one of three tea stalls, today only. */
  hunt: z.object({ day: z.int().min(0), at: z.int().min(0).max(2) }).nullable().default(null),
  /** Places in the line that Sunny has sold him today. */
  skip: z.object({ day: z.int().min(0), places: z.int().min(0) }).nullable().default(null),
  /** What the last exit slip told him to bring. */
  slip: z.array(z.string()).default([]),
  /** Visits that ended with a slip. */
  failed: z.int().min(0).default(0),
  face: z.enum(FACES).nullable().default(null),
  guest: guestSchema.nullable().default(null),
  /** Times the constable has found nobody. */
  absent: z.int().min(0).default(0),
  /** Times the postman has. */
  unmet: z.int().min(0).default(0),
  number: z.string().default(''),
  issued: z.int().min(0).default(0),
  stamps: z.array(stampSchema).default([]),
  visas: z.partialRecord(z.enum(COUNTRIES), visaSchema).default({}),
  /** Where he says he will sleep, one entry for every night, by country. */
  plans: z.partialRecord(z.enum(COUNTRIES), z.array(z.int().min(0))).default({}),
  /** An interview he has sat down to. The questions are those of its day, however often he gets up. */
  sitting: z.object({ country: z.enum(COUNTRIES), day: z.int().min(0), at: z.int().min(0), wrong: z.int().min(0) }).nullable().default(null),
  /** What was in the bank at midnight, the last one last. */
  nights: z.array(z.number()).default([]),
  complaints: z.array(complaintSchema).default([]),
  /** When somebody last mentioned money, by office. A complaint has to know. */
  heard: z.record(z.string(), z.object({ day: z.int(), minute: z.number() })).default({}),
  met: z.array(z.enum(PEOPLE)).default([]),
  /** Small things that happen once. */
  once: z.array(z.string()).default([]),
});
export type Papers = z.infer<typeof papersSchema>;

export const initialPapers = (): Papers => papersSchema.parse({});
