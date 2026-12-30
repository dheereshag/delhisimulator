import { JOB } from './config.ts';
import type { SimState } from './types.ts';

interface Workplace {
  id: string;
  name: string;
  duty: string;
  culture: string;
  startMinute: number;
  endMinute: number;
  lateMinute: number;
  targetMinutes: number;
  /** Lowest and highest rung of the ladder it hires for. */
  ranks: readonly [number, number];
  /** What it pays next to the usual wage for the rung. */
  pay: number;
  /** Paid days a year, and shifts for each day of earned leave. */
  leave: { casual: number; sick: number; earnedEvery: number };
  /** 0 to 100: how likely it is to still exist next year. */
  stability: number;
  perk: string;
  /** What the offer letter mentions on the last page. */
  smallPrint: string;
  /** Sends people to other countries. */
  abroad?: boolean;
}

/** The five that own a building. */
export const companies = {
  base: {
    id: 'base', name: 'Skyline Tower', duty: 'Keep the payroll adding up',
    culture: 'Paper first. Every fix needs a printout.',
    startMinute: JOB.startMinute, endMinute: JOB.endMinute, lateMinute: JOB.lateMinute, targetMinutes: JOB.targetMinutes,
    ranks: [0, 2], pay: 1, leave: { casual: 2, sick: 2, earnedEvery: 10 }, stability: 62,
    perk: 'Biscuits. The good ones when a client comes', smallPrint: 'The chair stays with the company.',
  },
  chai: {
    id: 'chai', name: 'ChaiCart', duty: 'Fix the checkout before breakfast',
    culture: 'Breakfast rush. Ship before the chai cools.',
    startMinute: 510, endMinute: 1050, lateMinute: 525, targetMinutes: 480,
    ranks: [0, 3], pay: 1, leave: { casual: 2, sick: 1, earnedEvery: 9 }, stability: 48,
    perk: 'All the tea a person can hold', smallPrint: 'Launch weeks have eight days.',
  },
  metro: {
    id: 'metro', name: 'MetroMetrics', duty: 'Count passengers who will not stand still',
    culture: 'Flex mornings. Every chart gets peer review.',
    startMinute: 600, endMinute: 1140, lateMinute: 660, targetMinutes: 450,
    ranks: [1, 4], pay: 1, leave: { casual: 3, sick: 2, earnedEvery: 9 }, stability: 70,
    perk: 'A clock that forgives you until eleven', smallPrint: 'Opinions need a sample size.',
  },
  sector: {
    id: 'sector', name: 'Sector 9 Logistics', duty: 'Fit forty tonnes into thirty',
    culture: 'Roll call at eight. Trucks leave on the dot.',
    startMinute: 480, endMinute: 1020, lateMinute: 480, targetMinutes: 480,
    ranks: [1, 4], pay: 1, leave: { casual: 2, sick: 2, earnedEvery: 8 }, stability: 74,
    perk: 'Home by five, every day', smallPrint: 'Late means after 8:00:00.',
  },
  bharat: {
    id: 'bharat', name: 'Bharat Dispatch', duty: 'Empty the queue before the night does',
    culture: 'Late shift. Nobody leaves a backlog for mornings.',
    startMinute: 660, endMinute: 1200, lateMinute: 690, targetMinutes: 510,
    ranks: [1, 4], pay: 1, leave: { casual: 2, sick: 2, earnedEvery: 9 }, stability: 66,
    perk: 'Dinner at seven, cooked by Wasim himself', smallPrint: 'Lifting may happen.',
  },
} as const satisfies Record<string, Workplace>;

/** Their tenants. Each has a floor to itself, by lift from the reception. */
export const tenants = {
  kettle: {
    id: 'kettle', name: 'Kettle & Sons Insurance', duty: 'Settle claims about umbrellas',
    culture: 'Founded 1951. The carpet is original.',
    startMinute: 600, endMinute: 1050, lateMinute: 630, targetMinutes: 390,
    ranks: [0, 3], pay: 0.94, leave: { casual: 4, sick: 3, earnedEvery: 6 }, stability: 95,
    perk: 'The kindest leave rules in Delhi', smallPrint: 'Promotions follow funerals.',
    building: 'base', floor: 2,
  },
  northgate: {
    id: 'northgate', name: 'Northgate Bank', duty: 'Say no in eleven polite ways',
    culture: 'Formals. Whispering. A lift with a carpet.',
    startMinute: 540, endMinute: 1080, lateMinute: 545, targetMinutes: 480,
    ranks: [2, 5], pay: 1.08, leave: { casual: 3, sick: 3, earnedEvery: 7 }, stability: 90,
    perk: 'A letterhead that frightens landlords', smallPrint: 'Shirt and trousers, or a word in the corridor.',
    building: 'base', floor: 9,
  },
  limitless: {
    id: 'limitless', name: 'Limitless Ventures', duty: 'Disrupt something by Friday',
    culture: 'No desks, no titles, no invoices.',
    startMinute: 630, endMinute: 1110, lateMinute: 690, targetMinutes: 420,
    ranks: [0, 3], pay: 1.35, leave: { casual: 5, sick: 5, earnedEvery: 5 }, stability: 5,
    perk: 'Bean bags, a slide and unlimited everything', smallPrint: 'Salaries are a journey.',
    building: 'chai', floor: 4,
  },
  papaya: {
    id: 'papaya', name: 'Papaya Games', duty: 'Find out why the horse is upside down',
    culture: 'Everyone plays. Nobody sleeps in launch month.',
    startMinute: 630, endMinute: 1170, lateMinute: 675, targetMinutes: 480,
    ranks: [1, 4], pay: 1.04, leave: { casual: 3, sick: 2, earnedEvery: 9 }, stability: 42,
    perk: 'A fridge full of juice and no questions', smallPrint: 'You may be drawn as a goblin.',
    building: 'metro', floor: 3,
  },
  atlas: {
    id: 'atlas', name: 'Atlas Bridge Consulting', duty: 'Draw arrows for other companies',
    culture: 'Suits, airports, and slides about slides.',
    startMinute: 570, endMinute: 1140, lateMinute: 585, targetMinutes: 510,
    ranks: [2, 5], pay: 1.1, leave: { casual: 2, sick: 2, earnedEvery: 7 }, stability: 78,
    perk: 'They send people abroad, and pay for the ticket', smallPrint: 'A passport is assumed.',
    building: 'metro', floor: 6, abroad: true,
  },
  sunrise: {
    id: 'sunrise', name: 'Sunrise Power', duty: 'Put the sun on other people’s roofs',
    culture: 'Muddy boots welcome. Lights off at five.',
    startMinute: 510, endMinute: 1020, lateMinute: 530, targetMinutes: 450,
    ranks: [2, 5], pay: 0.98, leave: { casual: 3, sick: 3, earnedEvery: 6 }, stability: 80,
    perk: 'Nobody has ever emailed after five', smallPrint: 'You will be asked to climb a ladder.',
    building: 'sector', floor: 2,
  },
  evening: {
    id: 'evening', name: 'Evening Star Support', duty: 'Explain the internet to Ohio',
    culture: 'It is always somebody’s morning.',
    startMinute: 780, endMinute: 1290, lateMinute: 795, targetMinutes: 450,
    ranks: [0, 2], pay: 1.06, leave: { casual: 2, sick: 3, earnedEvery: 8 }, stability: 60,
    perk: 'Mornings off, and a van home', smallPrint: 'On the phone your name is Alan.',
    building: 'bharat', floor: 2,
  },
} as const satisfies Record<string, Workplace & { building: keyof typeof companies; floor: number }>;

/** What a man between jobs is measured against: nothing. */
const idle = {
  id: 'idle', name: 'Between jobs', duty: 'Find the next one', culture: 'No boss. No biscuits.',
  startMinute: 0, endMinute: 0, lateMinute: 0, targetMinutes: 0,
  ranks: [0, 5], pay: 0, leave: { casual: 0, sick: 0, earnedEvery: 99 }, stability: 100, perk: 'The mornings', smallPrint: '',
} as const satisfies Workplace;

export type BuildingId = keyof typeof companies;
export type TenantId = keyof typeof tenants;
export type CompanyId = BuildingId | TenantId;
export type Company = Workplace & { id: CompanyId | 'idle' };

export const COMPANIES: Record<CompanyId, Workplace & { id: CompanyId; building?: BuildingId; floor?: number }> = { ...companies, ...tenants };
export const COMPANY_IDS = Object.keys(COMPANIES) as [CompanyId, ...CompanyId[]];

export const isTenant = (id: string): id is TenantId => Object.hasOwn(tenants, id);

/** The building he has to walk into, and the floor above its reception. */
export const buildingOf = (id: CompanyId): BuildingId => isTenant(id) ? tenants[id].building : id;
export const floorOf = (id: CompanyId): number => isTenant(id) ? tenants[id].floor : 0;

export function addressOf(id: CompanyId): string {
  return isTenant(id) ? `Floor ${tenants[id].floor}, the ${companies[tenants[id].building].name} building` : 'Ground floor of its own building';
}

type Employed = Pick<SimState, 'career' | 'day'>;

/** The job that counts today. A signed contract takes over on its first morning. */
export function jobOn({ career, day }: Employed) {
  return career.next && day >= career.next.startDay ? career.next : career;
}

export const employed = (state: Employed): boolean => jobOn(state).company !== null;

export function companyFor(state: Employed): Company {
  const { company } = jobOn(state);
  return company ? COMPANIES[company] : idle;
}
