import * as z from 'zod';
import { COMPANIES, COMPANY_IDS, companyFor, jobOn } from './companies.ts';
import type { SimState } from './types.ts';

export const roles = ['Office assistant', 'Data analyst', 'Operations lead', 'Operations manager', 'Head of operations', 'Branch director'] as const;
/** For people who would rather know things than people. */
const EXPERT_ROLES: Partial<Record<number, string>> = { 3: 'Senior specialist', 4: 'Principal specialist', 5: 'The person they call' };
export const TOP_RANK = roles.length - 1;

/** What an hour is worth on each rung. The first two steps nearly double it. After that they are about 40 percent. */
const PAY = [1, 1.9, 3.5, 5, 7, 9.5] as const;
/** Shifts anybody wants to see before the next step up. */
export const EXPERIENCE = [6, 15, 18, 20, 24] as const;
export const LESSONS = 3;

export type Path = 'lead' | 'expert';
export const roleName = (rank: number, path: Path = 'lead'): string => (path === 'expert' && EXPERT_ROLES[rank]) || roles[rank];

const company = z.enum(COMPANY_IDS);
const rank = z.int().min(0).max(TOP_RANK);

const applicationSchema = z.object({
  company,
  rank,
  route: z.enum(['portal', 'letter', 'referral', 'recruiter']),
  // Drawn once when it is sent, so checking the phone or reloading never rerolls it.
  result: z.enum(['ghost', 'rejected', 'invite', 'failed', 'offer']),
  day: z.int().positive(),
  /** When the interview starts. */
  minute: z.int().default(660),
  /** Percent above the usual pay that he talked them into. */
  raise: z.number().default(0),
  settled: z.boolean().default(false),
});
export type Application = z.infer<typeof applicationSchema>;

const jobSchema = z.object({
  company, rank, raise: z.number().default(0), startDay: z.int().positive(),
  /** In saves from before contracts, lessons and shifts already belong to the new job. */
  counted: z.boolean().default(false),
});

const currentSchema = z.object({
  rank,
  path: z.enum(['lead', 'expert']).default('lead'),
  /** Null between jobs. The rank is his to keep. */
  company: company.nullable().default('base'),
  raise: z.number().default(0),
  /** A contract he has signed and not started. */
  next: jobSchema.nullable().default(null),
  startDay: z.int().positive().default(1),
  lessons: z.int().min(0).max(LESSONS).default(0),
  /** Days worked in this job. Saves from before anyone counted have served their time. */
  shifts: z.int().nonnegative().default(15),
  attempts: z.int().nonnegative().default(0),
  applications: z.array(applicationSchema).default([]),
  /** How he left the last place. The next one always asks. */
  record: z.enum(['clean', 'rough', 'dismissed']).default('clean'),
  past: z.array(company).default([]),
});
export type Career = z.infer<typeof currentSchema>;
export type Job = z.infer<typeof jobSchema>;

const OLD_FIRMS = { portal: ['chai', 'sector'], email: ['metro', 'bharat'] } as const;
const oldSchema = z.object({
  rank: z.literal([0, 1, 2]),
  employer: z.enum(['portal', 'email']).nullable(),
  previousEmployer: z.enum(['portal', 'email']).nullable().default(null),
  startDay: z.int().positive().default(1),
});

/** Saves from when there were five companies kept the ladder and the side he came in by. */
function upgrade(data: unknown): unknown {
  const old = oldSchema.safeParse(data);
  if (!old.success) return data;
  const { rank: reached, employer, previousEmployer, startDay } = old.data;
  const at = (side: typeof employer, step: number) => side && step > 0 ? OLD_FIRMS[side][step - 1] : 'base';
  if (!reached) return { ...data as object, company: 'base' };
  const next = { company: at(employer, reached), rank: reached, startDay, counted: true };
  return { ...data as object, rank: reached - 1, company: at(previousEmployer, reached - 1), next };
}

export const careerSchema = z.preprocess(upgrade, currentSchema);

export function initialCareer(): Career {
  return currentSchema.parse({ rank: 0, shifts: 0 });
}

/** A job change must never reprice hours worked earlier today. */
export function careerPayMultiplier(state: SimState): number {
  const { rank: step, raise } = jobOn(state);
  return PAY[step] * companyFor(state).pay * (1 + raise / 100);
}

/** Pay for a rung somewhere else, on the same scale. */
export const payAt = (id: keyof typeof COMPANIES, step: number, raise = 0): number => PAY[step] * COMPANIES[id].pay * (1 + raise / 100);
