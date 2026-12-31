import { interviewReminder, nextInterviewReminder } from './career.ts';
import { companyFor, jobOn } from './companies.ts';
import { gameOver } from './finance.ts';
import { nextPart } from './life/office/day.ts';
import { dayOff } from './life/office/leave.ts';
import { teamShare } from './life/office/duties.ts';
import { countForPlan, credit } from './life/office/standing.ts';
import { happened, patchToday, tick, todayOf } from './life/office/state.ts';
import { grade, GRADES, makeTicket, queueFor, type Grade, type Ticket, type TicketKind } from './life/office/tickets.ts';
import { gain, mastery } from './life/skills.ts';
import { track } from './life/stats.ts';
import { advanceMinutes, applyWork, isWorkTime } from './simulation.ts';
import type { SimState } from './types.ts';

/** What one ticket takes out of the day. */
export const TICKET_MINUTES = 45;
/** Letting the clock do the work pays the hours, but not all of them. */
export const IDLE_SHARE = 0.85;

/** Share of the pot by ticket. After the third the boss says “leave some for tomorrow”. */
const SHARES = [0.45, 0.45, 0.45, 0.2, 0.2] as const;

export const pot = (state: SimState): number => Math.round((40 + jobOn(state).rank * 35) * (1 + mastery(state, 'smarts')) * teamShare(state));

export interface InTray { kind: TicketKind; seed: number; pay: number; done: boolean }

export function inTray(state: SimState): InTray[] {
  const { company } = jobOn(state);
  if (!company) return [];
  const { tickets } = todayOf(state);
  const closed = closedOf(state);
  const pay = Math.round(pot(state) * (SHARES[tickets] ?? 0));
  return queueFor(company, state.day).map((kind, i) => ({ kind, seed: state.day * 101 + i, pay, done: closed.includes(i) }));
}

/** A day that was saved before he could choose only knows how many there were. */
function closedOf(state: SimState): number[] {
  const { tickets, closed } = todayOf(state);
  return closed.length < tickets ? Array.from({ length: tickets }, (_, i) => i) : closed;
}

/** Harder with the rung, a little easier for somebody who has just started. */
export const difficulty = (state: SimState): number => Math.min(5, jobOn(state).rank + Number(state.day > 14));

export const ticketAt = (state: SimState, index: number): Ticket => {
  const { kind, seed } = inTray(state)[index];
  return makeTicket(kind, seed, difficulty(state));
};

export function atWork(state: SimState): boolean {
  return state.zone === 'office' && !state.incident && state.health > 0 && !gameOver(state) && isWorkTime(state);
}

/** The first ticket he may still start before the lights go out, or -1. Every other open one will do as well. */
export function nextTicket(state: SimState): number {
  if (!atWork(state) || companyFor(state).endMinute - state.minuteOfDay < TICKET_MINUTES) return -1;
  return inTray(state).findIndex(({ done }) => !done);
}

export interface TicketResult { state: SimState; grade: Grade; pay: number }

/** Closes one ticket: the minutes, the money, the plan and what he learned. */
export function finishTicket(state: SimState, mistakes: number, seconds: number, index = nextTicket(state)): TicketResult | null {
  const ticket = inTray(state)[index];
  if (nextTicket(state) < 0 || !ticket || ticket.done) return null;
  const { kind, pay } = ticket;
  const result = grade(kind, mistakes, seconds);
  const later = applyWork(state, TICKET_MINUTES);
  if (gameOver(later) || later.health <= 0) return { state: later, grade: result, pay: 0 };
  const earned = Math.round(pay * GRADES[result].share);
  const paid = { ...later, monthPay: later.monthPay + earned, ticketBonus: later.ticketBonus + earned };
  return { state: count(gain(track(paid, 'tickets'), 'smarts', result === 'rough' ? 3 : 8), result, index), grade: result, pay: earned };
}

const EXTRA_CREDITS = 2;

function count(state: SimState, result: Grade, index: number): SimState {
  const today = todayOf(state);
  const tickets = today.tickets + 1;
  const extra = today.promised > 0 && tickets > today.promised && tickets <= today.promised + EXTRA_CREDITS && result !== 'rough';
  const next = countForPlan(patchToday(state, { tickets, closed: [...closedOf(state), index], clean: today.clean + Number(result === 'clean') }), 'tickets');
  return extra ? credit(next, 'extra') : next;
}

/** Minutes of the shift spent looking at a screen. Paid, less than work. */
export function idle(state: SimState, minutes: number): SimState {
  const later = applyWork(state, minutes);
  if (later === state) return state;
  const spent = later.workedToday - state.workedToday;
  const wages = Math.round((later.monthPay - state.monthPay) * IDLE_SHARE);
  return patchToday({ ...later, monthPay: state.monthPay + wages }, { idled: todayOf(state).idled + Math.max(0, spent) });
}

/** The next minute that wants something from him: an interview, a part of the day, or the end of it. */
export function skipTo(state: SimState): number {
  const { endMinute } = companyFor(state);
  return Math.min(nextInterviewReminder(state) ?? endMinute, nextPart(state) ?? endMinute, endMinute);
}

export function skip(state: SimState, to = skipTo(state)): { state: SimState; message: string | null } {
  if (!atWork(state)) return { state, message: null };
  const later = idle(state, to - state.minuteOfDay);
  if (gameOver(later) || later.health <= 0) return { state: later, message: null };
  return { state: later, message: interviewReminder(later, state) };
}

/** Early, and at his desk: the clock may go on without him, until the system wakes up. */
export function waitForWork(state: SimState): SimState {
  const { startMinute } = companyFor(state);
  const early = state.zone === 'office' && !state.incident && !gameOver(state) && !dayOff(state) && state.minuteOfDay < startMinute;
  return early ? advanceMinutes(state, startMinute - state.minuteOfDay) : state;
}

/** The lights are half off. One more ticket, for the feeling and a little money. Once an evening. */
export function mayStay(state: SimState): boolean {
  const { endMinute } = companyFor(state);
  return state.zone === 'office' && !state.incident && state.arrivedAt !== null && state.minuteOfDay >= endMinute && state.minuteOfDay < endMinute + 60 &&
    !happened(state, 'late') && inTray(state).some(({ done }) => !done);
}

/** What a clean one is worth after hours. */
export const overtimePay = (state: SimState): number => pot(state) * 0.35;

export function overtime(state: SimState, mistakes: number, seconds: number): TicketResult | null {
  if (!mayStay(state)) return null;
  const index = inTray(state).findIndex(({ done }) => !done);
  const { kind } = inTray(state)[index];
  const result = grade(kind, mistakes, seconds);
  const pay = Math.round(overtimePay(state) * GRADES[result].share);
  const later = advanceMinutes(state, TICKET_MINUTES);
  if (gameOver(later) || later.health <= 0) return { state: later, grade: result, pay: 0 };
  const paid = credit(tick(gain(track(later, 'tickets'), 'smarts', 6), 'late'), 'overtime');
  const { tickets } = todayOf(paid);
  return { state: countForPlan(patchToday({ ...paid, monthPay: paid.monthPay + pay }, { tickets: tickets + 1, closed: [...closedOf(paid), index] }), 'tickets'), grade: result, pay };
}
