import { companyFor, COMPANIES, jobOn } from '../../companies.ts';
import { JOB } from '../../config.ts';
import type { Career } from '../../careerState.ts';
import { careerPayMultiplier } from '../../careerState.ts';
import type { SimState } from '../../types.ts';
import { dayRoll, raining, skyAt } from '../../weather.ts';
import { onTrip } from '../journey.ts';
import { floodAt } from '../lane.ts';
import { quiet } from '../quests/arrivals.ts';
import { setFriend } from '../social.ts';
import { initialOffice, patchOffice, patchToday, remember, restedSince, todayOf } from './state.ts';
import { endOfWeek, vanishes } from './cuts.ts';
import { dayOff, goingAnyway, halfDay, leaveOn, onLeave } from './leave.ts';
import { roommates, warm, warmth } from './people.ts';
import { countForPlan, credit, mark, review, type MarkId } from './standing.ts';

/** Minutes that somebody with a foot in the lift door is worth. */
export const LIFT = 8;

/** The last minute that still counts as on time today. */
export function dueBy(state: SimState): number {
  const { startMinute, endMinute, lateMinute } = companyFor(state);
  return (halfDay(state) ? Math.round((startMinute + endMinute) / 2) : lateMinute) + (todayOf(state).lift ? LIFT : 0);
}

/** Minutes before and after the hour in which the office is on his mind. */
const EXPECTED = { before: 120, after: 180 } as const;

/** They are looking at the door, or will be soon. */
export function dueSoon(state: SimState): boolean {
  const left = dueBy(state) - state.minuteOfDay;
  return !!jobOn(state).company && !onLeave(state) && !onTrip(state) && !quiet(state) && state.arrivedAt === null && left <= EXPECTED.before && left > -EXPECTED.after;
}

/** In the room while the day there goes on, or about to begin. His first day in town is before the contract. */
export const attending = (state: SimState): boolean =>
  state.zone === 'office' && !!jobOn(state).company && !quiet(state) && !onLeave(state) && state.minuteOfDay < companyFor(state).endMinute;

/** The office has a line of its own on the list. */
export const awaited = (state: SimState): boolean => dueSoon(state) || state.zone === 'office';

/** What he can say on the phone. Some of it is true. */
export const EXCUSES = {
  rain: { label: 'The road is under water', true: (s: SimState) => floodAt(s.day, s.minuteOfDay) > 0.25 || raining(s.day, s.minuteOfDay) },
  fog: { label: 'I cannot see the road', true: (s: SimState) => skyAt(s.day, s.minuteOfDay).fog > 0.4 },
  scooter: { label: 'The scooter has died', true: (s: SimState) => s.petrolL <= 0 || s.brokenBelt || s.brokenLamp },
  jam: { label: 'The bridge is one long car park', true: (s: SimState) => s.zone === 'street' && s.riding },
  alarm: { label: 'I overslept. That is all of it', true: () => true },
} as const;
export type ExcuseId = keyof typeof EXCUSES;

/** The office would rather know. Only before the hour, and only once. */
export function canCall(state: SimState): boolean {
  return !state.brokenPhone && !onLeave(state) && state.arrivedAt === null && todayOf(state).called === 'no' && state.minuteOfDay >= 300 && state.minuteOfDay <= dueBy(state) + 30;
}

export function callAhead(state: SimState, excuse: ExcuseId): SimState {
  if (!canCall(state)) return state;
  const holds = EXCUSES[excuse].true(state);
  return patchToday(state, { called: !holds ? 'thin' : excuse === 'alarm' ? 'true' : 'cause' });
}

/** Whoever likes him enough to stand in the lift door, and has not done it this week. */
export function liftHolder(state: SimState): string | null {
  const { company } = jobOn(state);
  if (!company || state.brokenPhone || onLeave(state) || state.arrivedAt !== null || todayOf(state).lift) return null;
  return roommates(company).find((id) => warmth(state, id) >= 2 && restedSince(state, `lift ${id}`, 7)) ?? null;
}

export function holdLift(state: SimState): SimState {
  const id = liftHolder(state);
  return id ? warm(remember(patchToday(state, { lift: true }), `lift ${id}`), id, -10) : state;
}

/** A call softens it. A cause that was nobody's fault, or sounds like one, softens it most. */
const LATE = { no: 'late', true: 'lateTold', cause: 'lateCause', thin: 'lateCause' } as const satisfies Record<string, MarkId>;

/** What the day will put into the file if it ends like this. */
export function judge(state: SimState): MarkId[] {
  // His contract starts on the second day.
  if (onLeave(state) || quiet(state)) return [];
  // Looking in on the cleaner after the shift is not a day at work.
  if (state.arrivedAt === null || state.arrivedAt >= companyFor(state).endMinute) return [absence(state)];
  const marks: MarkId[] = [];
  const { called, promised, tickets } = todayOf(state);
  const late = state.arrivedAt - dueBy(state);
  if (late >= 60 || (state.workedToday < JOB.shiftMinutes && !halfDay(state))) marks.push('veryLate');
  else if (late > 0) marks.push(LATE[called]);
  if (called === 'thin' && dayRoll(state.day, 74) < 0.5) marks.push('thinStory');
  if (state.outsideMinutes > 45 && !marks.includes('veryLate')) marks.push('leftEarly');
  if (tickets < promised) marks.push('promise');
  return marks;
}

function absence(state: SimState): MarkId {
  if (goingAnyway(state)) return 'wentAnyway';
  return todayOf(state).called === 'no' && state.incident?.stage !== 'jail' ? 'absent' : 'absentTold';
}

/** What an ordinary day in this job brings home. */
export function dayPay(state: SimState): number {
  const { startMinute, endMinute } = companyFor(state);
  return Math.round((endMinute - startMinute) * JOB.wageInrPerMin * careerPayMultiplier(state));
}

/** Paid leave is paid, and does not cost him the weekly bonus. */
function payLeave(state: SimState, next: SimState): SimState {
  const request = leaveOn(state);
  if (!request || request.kind === 'unpaid' || dayOff(state)) return next;
  if (halfDay(state)) return state.arrivedAt === null ? next : { ...next, monthPay: next.monthPay + Math.round(dayPay(state) / 2) };
  return onLeave(state) ? { ...next, monthPay: next.monthPay + dayPay(state), goodDays: next.goodDays + 1 } : next;
}

const PENSION_SHARE = 0.04;

/** A day worked brings earned leave a little closer, and puts something aside. */
function earn(state: SimState, next: SimState): SimState {
  if (state.workedToday < JOB.shiftMinutes) return next;
  const { leave, sundays, pension } = next.life.office;
  const sunday = sundays.includes(state.day);
  return patchOffice(next, {
    pension: pension + Math.round(dayPay(state) * PENSION_SHARE) * 2,
    sundays: sundays.filter((day) => day > state.day),
    leave: { ...leave, earned: leave.earned + 1 / companyFor(state).leave.earnedEvery, owed: leave.owed + Number(sunday) },
  });
}

/** The day is over: what goes into the file and what comes out of it. */
function fileDay(state: SimState, next: SimState): SimState {
  if (onLeave(state) || quiet(state)) return next;
  const marks = judge(state);
  // The page is written with yesterday's date.
  let filed: SimState = { ...next, day: state.day };
  for (const kind of marks) filed = mark(filed, kind);
  if (!marks.length) filed = credit(filed, todayOf(state).promised > 0 ? 'clean' : 'plain');
  if (marks.some((kind) => kind.startsWith('absent') || kind === 'wentAnyway')) filed = countForPlan(filed, 'absent');
  else if (state.arrivedAt !== null && state.arrivedAt <= dueBy(state)) filed = countForPlan(filed, 'onTime');
  return { ...filed, day: next.day };
}

const cleanWeek = (day: number, { life: { office } }: SimState): boolean => !office.marks.some((one) => one.day > day - 7);

/** Papers of a new job. The skills come along, the file and the boss's opinion do not. */
export function firstDay(state: SimState): SimState {
  const { career } = state;
  const { next } = career;
  if (!next || state.day < next.startDay) return state;
  const { counted, ...job } = next;
  const past = career.company ? [career.company, ...career.past].slice(0, 8) : career.past;
  const moved: Career = { ...career, ...job, next: null, past, ...(counted ? {} : { lessons: 0, shifts: 0 }) };
  return clearDesk({ ...state, career: moved });
}

export function clearDesk(state: SimState): SimState {
  const { company } = state.career;
  const { leave, stability } = company ? COMPANIES[company] : { leave: { casual: 0, sick: 0 }, stability: 60 };
  const { people, beats, excuses, last } = state.life.office;
  const office = {
    ...initialOffice(), people, beats, excuses, last, leave: { casual: leave.casual, sick: leave.sick, earned: 0, owed: 0 }, health: stability,
  };
  return setFriend({ ...state, life: { ...state.life, office } }, 'boss', { points: 0 });
}

/** Casual and sick leave start again with the year. */
function newYear(state: SimState): SimState {
  const { company } = state.career;
  if (!company || state.day % 56 !== 1) return state;
  const { casual, sick } = COMPANIES[company].leave;
  return patchOffice(state, { leave: { ...state.life.office.leave, casual, sick } });
}

/** Called once every midnight, with the last minute of the old day and the first of the new one. */
export function settleOffice(state: SimState, next: SimState): SimState {
  if (state.career.company || state.career.next) {
    next = earn(state, payLeave(state, fileDay(state, next)));
    if (state.day % 7 === 6) next = endOfWeek(review(cleanWeek(state.day, next) && state.career.shifts > 3 ? credit(next, 'week') : next));
    next = vanishes(next);
  }
  return newYear(firstDay(next));
}
