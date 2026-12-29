import * as z from 'zod';
import type { SimState } from './types.ts';

export const roles = ['Office assistant', 'Data analyst', 'Operations lead'] as const;
const pay = [1, 1.5, 2.5] as const;

const application = z.object({
  // Resolve the draw once at submission, so checking email or reloading never rerolls it.
  result: z.enum(['ghost', 'rejected', 'invite', 'failed', 'offer']),
  day: z.int().positive(),
}).nullable();

export const careerSchema = z.object({
  rank: z.literal([0, 1, 2]),
  employer: z.enum(['portal', 'email']).nullable(),
  previousEmployer: z.enum(['portal', 'email']).nullable().default(null),
  startDay: z.int().positive(),
  lessons: z.int().min(0).max(3),
  attempts: z.int().nonnegative(),
  portal: application,
  email: application,
});

export type Career = z.infer<typeof careerSchema>;

export function initialCareer(): Career {
  return { rank: 0, employer: null, previousEmployer: null, startDay: 1, lessons: 0, attempts: 0, portal: null, email: null };
}

/** A job change must never reprice hours worked earlier today. */
export function careerPayMultiplier({ career, day }: SimState): number {
  const rank = day < career.startDay ? Math.max(0, career.rank - 1) : career.rank;
  return pay[rank];
}

export function nextMultiplier(career: Career): number {
  return pay[career.rank + 1];
}
