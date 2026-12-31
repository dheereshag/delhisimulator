import type { SimState } from '../../types.ts';
import { patchOffice, type Credit, type Mark, type Plan } from './state.ts';

/** What goes into the file, how much it weighs, and how it is typed there. */
export const MARKS = {
  late: { points: 4, label: 'Late' },
  lateTold: { points: 2, label: 'Late, but he rang first' },
  lateCause: { points: 1, label: 'Late, and so was half the city' },
  veryLate: { points: 7, label: 'Half a day missing' },
  absentTold: { points: 6, label: 'Absent, gave notice' },
  absent: { points: 14, label: 'Absent, no word' },
  wentAnyway: { points: 10, label: 'Leave refused, went anyway' },
  promise: { points: 3, label: 'Promised a ticket, did not finish it' },
  lie: { points: 12, label: 'Seen in good health on a sick day' },
  thinStory: { points: 3, label: 'Excuse did not survive a phone call' },
  asleep: { points: 3, label: 'Asleep at the desk' },
  row: { points: 4, label: 'Raised his voice at a client' },
  leftEarly: { points: 3, label: 'Left before the end' },
  dodged: { points: 2, label: 'Promised in a meeting, forgot in the corridor' },
  badCall: { points: 4, label: 'A decision the team remembers' },
} as const;
export type MarkId = keyof typeof MARKS;

/** What works marks off again. */
export const CREDITS = {
  clean: { points: 3, label: 'On time, full day, promises kept' },
  plain: { points: 1, label: 'A quiet day' },
  week: { points: 6, label: 'A whole week without a mark' },
  extra: { points: 1, label: 'More tickets than promised' },
  crisis: { points: 6, label: 'Saved the afternoon' },
  covered: { points: 6, label: 'Covered for a colleague' },
  lesson: { points: 2, label: 'Finished a lesson' },
  overtime: { points: 2, label: 'Stayed until it was done' },
  spoke: { points: 2, label: 'Said the useful thing in a meeting' },
  printer: { points: 1, label: 'Reached an understanding with the printer' },
  goodCall: { points: 2, label: 'Made the right call for somebody' },
  solved: { points: 4, label: 'Answered what nobody else could' },
} as const;
export type CreditId = keyof typeof CREDITS;

export const STAGES = [
  { at: 0, name: 'In good standing', next: 'The file is read on Saturdays. At 25 points the boss has a quiet word.' },
  { at: 25, name: 'Noticed', next: 'At 45 points on a Saturday human resources writes a letter.' },
  { at: 45, name: 'Warned in writing', next: 'At 65 points on a Saturday it becomes an improvement plan.' },
  { at: 65, name: 'On an improvement plan', next: 'A missed plan ends in a last meeting.' },
  { at: 65, name: 'One last meeting', next: 'Human resources is waiting at the desk.' },
] as const;

/** The first days are for finding the toilet. */
export const GENTLE_DAYS = 2;
const KEPT = 24;

/** What the file adds up to, 0 to 100. */
export function points({ life: { office } }: SimState): number {
  return Math.min(100, office.marks.reduce((sum, { left }) => sum + left, 0));
}

export const labelOf = ({ kind }: Mark | Credit): string => (MARKS as Record<string, { label: string }>)[kind]?.label ?? (CREDITS as Record<string, { label: string }>)[kind]?.label ?? kind;

export function mark(state: SimState, kind: MarkId): SimState {
  if (state.day <= GENTLE_DAYS || !state.career.company) return state;
  const { points: weight } = MARKS[kind];
  const { marks } = state.life.office;
  return patchOffice(state, { marks: [...marks, { kind, day: state.day, points: weight, left: weight }].slice(-KEPT) });
}

/** The oldest marks go first. Points nobody owes are not saved up. */
export function workOff(state: SimState, amount: number): SimState {
  let rest = amount;
  const marks = state.life.office.marks.map((one) => {
    const taken = Math.min(rest, one.left);
    rest -= taken;
    return taken ? { ...one, left: one.left - taken } : one;
  });
  return patchOffice(state, { marks });
}

export function credit(state: SimState, kind: CreditId): SimState {
  if (!state.career.company) return state;
  const { points: worth } = CREDITS[kind];
  const credits = [{ kind, day: state.day, points: worth }, ...state.life.office.credits].slice(0, 8);
  return patchOffice(workOff(state, worth), { credits });
}

/** Marks that still count, latest first. */
export const openMarks = (state: SimState): Mark[] => state.life.office.marks.filter(({ left }) => left > 0).reverse();

export const PLAN = { onTime: 5, tickets: 10, days: 7 } as const;

/** The three targets on the plan, and whether each is met. */
export function planTargets({ onTime, tickets, absent }: Plan): { label: string; done: boolean }[] {
  return [
    { label: `On time on ${PLAN.onTime} days · ${onTime} so far`, done: onTime >= PLAN.onTime },
    { label: `${PLAN.tickets} tickets finished · ${tickets} so far`, done: tickets >= PLAN.tickets },
    { label: absent ? 'No day absent · missed' : 'No day absent · so far, so good', done: !absent },
  ];
}

export function countForPlan(state: SimState, what: 'onTime' | 'tickets' | 'absent'): SimState {
  const { plan } = state.life.office;
  return plan ? patchOffice(state, { plan: { ...plan, [what]: plan[what] + 1 } }) : state;
}

const newPlan = (day: number, extended: boolean): Plan => ({ until: day + PLAN.days, extended, onTime: 0, tickets: 0, absent: 0 });

/** All three close it. Two buy another week, once. */
function closePlan(state: SimState, plan: Plan): SimState {
  const met = planTargets(plan).filter(({ done }) => done).length;
  if (met === 3) return patchOffice(workOff(state, Math.max(0, points(state) - 20)), { plan: null, stage: 0 });
  if (met === 2 && !plan.extended) return patchOffice(state, { plan: newPlan(state.day, true) });
  return patchOffice(state, { plan: null, stage: 4 });
}

/** What the number asks for, whatever has been said so far. */
const wanted = (total: number): number => STAGES.slice(0, 4).filter(({ at }) => total >= at).length - 1;

/** What Saturday brings if nothing changes, by the step it would lead to. */
const COMING = ['', 'the boss has a quiet word', 'human resources writes a letter', 'it becomes an improvement plan'] as const;

/** Everything another feature needs to know about how he stands. `due` is true when Saturday will make it worse. */
export function standing(state: SimState): { points: number; stage: number; name: string; next: string; due: boolean } {
  const { stage } = state.life.office;
  const total = points(state);
  const { name, next } = STAGES[stage];
  if (stage >= 3 || wanted(total) <= stage) return { points: total, stage, name, next, due: false };
  return { points: total, stage, name: `${name}, until Saturday`, next: `If ${STAGES[stage + 1].at} points are still here on Saturday night, ${COMING[stage + 1]}. Good days take points off.`, due: true };
}

/** Saturday night. It gets one step worse a week at most, and as much better as he has earned. */
export function review(state: SimState): SimState {
  const { plan, stage } = state.life.office;
  if (plan) return plan.until <= state.day ? closePlan(state, plan) : state;
  if (stage === 4) return state;
  const next = Math.min(stage + 1, wanted(points(state)));
  return patchOffice(state, { stage: next, plan: next === 3 ? newPlan(state.day, false) : null });
}
