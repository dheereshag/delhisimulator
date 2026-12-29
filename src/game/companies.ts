import { JOB } from './config.ts';
import type { SimState } from './types.ts';

export const companies = {
  base: {
    id: 'base', name: 'Skyline Tower', duty: 'Automate payroll',
    culture: 'Paper first. Every fix needs a printout.',
    startMinute: JOB.startMinute, endMinute: JOB.endMinute, lateMinute: JOB.lateMinute, targetMinutes: JOB.targetMinutes,
  },
  chai: {
    id: 'chai', name: 'ChaiCart', duty: 'Fix checkout totals',
    culture: 'Breakfast rush. Ship before the chai cools.',
    startMinute: 510, endMinute: 1050, lateMinute: 525, targetMinutes: 480,
  },
  metro: {
    id: 'metro', name: 'MetroMetrics', duty: 'Audit ridership reports',
    culture: 'Flex mornings. Every chart gets peer review.',
    startMinute: 600, endMinute: 1140, lateMinute: 660, targetMinutes: 450,
  },
  sector: {
    id: 'sector', name: 'Sector 9 Logistics', duty: 'Plan truck capacity',
    culture: 'Roll call at eight. Trucks leave on the dot.',
    startMinute: 480, endMinute: 1020, lateMinute: 480, targetMinutes: 480,
  },
  bharat: {
    id: 'bharat', name: 'Bharat Dispatch', duty: 'Balance dispatch queues',
    culture: 'Late shift. Nobody leaves a backlog for mornings.',
    startMinute: 660, endMinute: 1200, lateMinute: 690, targetMinutes: 510,
  },
} as const;

export type CompanyId = keyof typeof companies;

export const firms = {
  portal: [companies.chai, companies.sector],
  email: [companies.metro, companies.bharat],
};

export function companyFor({ career, day }: SimState) {
  const pending = day < career.startDay;
  const source = pending ? career.previousEmployer : career.employer;
  const rank = career.rank - Number(pending);
  return source && rank > 0 ? firms[source][rank - 1] : companies.base;
}
