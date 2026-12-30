import { companyFor, jobOn, type CompanyId } from '../../companies.ts';
import type { Career } from '../../careerState.ts';
import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { money } from '../effects.ts';
import { pauseLoans } from '../loans.ts';
import { message } from '../social.ts';
import { dayPay } from './attendance.ts';
import { bossHearts } from './mood.ts';
import { colleaguesAt } from './people.ts';
import { points } from './standing.ts';
import { patchOffice, type Spell } from './state.ts';

/** Nobody announces it. This is what a person with eyes sees, by days left. */
export const SIGNS = [
  { from: 9, sign: 'The good biscuits are gone. These ones are square', talk: 'It always starts with the biscuits.' },
  { from: 7, sign: 'A note on the printer: colour needs a signature', talk: 'I asked for a pen. They asked me why.' },
  { from: 5, sign: 'A town hall. The word “family” was used four times', talk: 'My last company was also a family. We do not speak.' },
  { from: 3, sign: 'The small meeting room is booked for all of Thursday', talk: 'Everybody is suddenly very neat. Do you smell a CV?' },
  { from: 1, sign: 'Human resources has bought tissues. Two boxes', talk: 'Whatever happens tomorrow, we have lunch after.' },
] as const;

export const signFor = (state: SimState): typeof SIGNS[number] | null => {
  const { cut } = state.life.office;
  return cut && state.day < cut.day ? [...SIGNS].reverse().find(({ from }) => cut.day - state.day <= from) ?? SIGNS[0] : null;
};

const QUIET_WEEKS = 42;
const FIRST_CUT = 21;

/** Saturday's numbers. Below a certain line somebody upstairs books a room for a Thursday. */
export function endOfWeek(state: SimState): SimState {
  const { office } = state.life;
  const { stability } = companyFor(state);
  const swing = dayRoll(state.day, 81) * 22 - 12 + (stability - 62) / 6;
  const health = Math.max(5, Math.min(100, office.health + swing));
  const due = health < 45 && !office.cut && state.day >= FIRST_CUT && state.day - office.lastCut >= QUIET_WEEKS && state.career.company !== 'limitless';
  // The die is cast with the first biscuit, so no reload on the day itself changes it.
  return patchOffice(state, { health, cut: due ? { day: thursdayAfter(state.day + 7), roll: dayRoll(state.day, 83), known: false } : office.cut });
}

const thursdayAfter = (day: number): number => day + ((4 - day % 7) + 7) % 7;

/** 4 to 75 percent: how close his name is to the top of the list. */
export function risk(state: SimState): number {
  const rank = state.career.rank >= 3 ? 6 : 0;
  return Math.max(4, Math.min(75, 24 + rank + points(state) * 0.7 - bossHearts(state) * 3 - Math.min(12, state.career.shifts / 2)));
}

export type CutOutcome = 'none' | 'spared' | 'out';
export function cutToday(state: SimState): CutOutcome {
  const { cut } = state.life.office;
  if (!cut || state.day < cut.day) return 'none';
  return cut.roll * 100 < risk(state) ? 'out' : 'spared';
}

/** Why somebody is about to ask him for a minute, once the morning has settled. */
export function calledIn(state: SimState): 'plan' | Exclude<CutOutcome, 'none'> | null {
  if (state.minuteOfDay < companyFor(state).startMinute + 45) return null;
  if (state.life.office.stage === 4) return 'plan';
  const outcome = cutToday(state);
  return outcome === 'none' ? null : outcome;
}

/** Somebody else carried the box. Their desk stays empty for a while. */
export function survive(state: SimState): { state: SimState; gone: string | null } {
  const { office } = state.life;
  const { company } = jobOn(state);
  const left = company ? colleaguesAt(company).filter(({ id }) => !office.gone.includes(id)) : [];
  const gone = left.length > 1 ? left[Math.floor((office.cut?.roll ?? 0) * 977) % left.length].id : null;
  const next = patchOffice(state, { cut: null, lastCut: state.day, health: 66, gone: gone ? [...office.gone, gone] : office.gone });
  return { state: next, gone };
}

export interface Payoff { severance: number; leave: number; pension: number; total: number; days: number }

/** What the envelope holds. A plan that failed pays half, a company that vanished pays nothing. */
export function payoff(state: SimState, why: Spell['why']): Payoff {
  const { leave: { earned, owed }, pension } = state.life.office;
  const share = { cut: 1, plan: 0.5, quit: 0, vanished: 0 }[why];
  const days = Math.min(9, 3 + Math.floor(state.career.shifts / 6));
  const severance = Math.round(days * share * dayPay(state));
  const unused = why === 'vanished' ? 0 : Math.round((Math.floor(earned) + Math.floor(owed)) * dayPay(state));
  const back = Math.round(pension * 0.75);
  return { severance, leave: unused, pension: back, total: severance + unused + back, days: Math.round(days * share) };
}

const RENT_GRACE = 7;

/** Out of the door. The rank, the lessons, the shifts and a contract he has already signed are his; the chair is not. */
export function loseJob(state: SimState, why: Spell['why']): SimState {
  const { career } = state;
  const { company } = jobOn(state);
  if (!company) return state;
  const record = why === 'plan' ? 'dismissed' : why === 'quit' ? 'rough' : 'clean';
  const left: Career = { ...career, company: null, raise: 0, record, past: [company, ...career.past].slice(0, 8), attempts: 0 };
  const kind = why !== 'quit';
  const paid = money(state, payoff(state, why).total);
  const next = patchOffice(kind ? pauseLoans(paid) : paid, {
    marks: [], credits: [], stage: 0, plan: null, cut: null, requests: [], sundays: [], pension: 0, box: [],
    leave: { casual: 0, sick: 0, earned: 0, owed: 0 }, spell: { since: state.day, why, told: 'not yet', lies: 0, beat: 0, claim: why === 'vanished' ? state.monthPay : 0 },
  });
  return { ...next, career: left, rentDueDay: next.rentDueDay + (kind ? RENT_GRACE : 0), mood: 'annoyed', monthPay: why === 'vanished' ? 0 : next.monthPay };
}

// --- The one that is too good to be true ---

const BUBBLE_DAYS = 13;

export const BUBBLE_SIGNS = [
  { after: 2, text: 'Payday is “moving to a more agile rhythm”.' },
  { after: 5, text: 'The coffee machine has been collected. By its owner.' },
  { after: 8, text: 'Two men measured the slide and would not say why.' },
  { after: 10, text: 'Ricky is working from “an island, spiritually”.' },
  { after: 12, text: 'Half the bean bags have left. Nobody saw them go.' },
] as const;

export const bubbleSign = (state: SimState): string | null => {
  const { career, day } = state;
  return career.company === 'limitless' ? [...BUBBLE_SIGNS].reverse().find(({ after }) => day - career.startDay >= after)?.text ?? null : null;
};

/** One morning the floor is empty. The week's wages went with it. */
export function vanishes(state: SimState): SimState {
  const { career, day } = state;
  if (career.company !== 'limitless' || day - career.startDay < BUBBLE_DAYS) return state;
  const dolly = 'The door is locked and the slide is gone. Everyone is on the pavement. Keep your payslips. The labour office opens at ten. Dolly';
  return message(loseJob(state, 'vanished'), 'Dolly', dolly);
}

export const alumni = (career: Career, company: CompanyId): boolean => career.past.includes(company);
export const gone = (career: Career, company: CompanyId): boolean => company === 'limitless' && alumni(career, company);
