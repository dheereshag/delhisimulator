import { gameOver } from './finance.ts';
import { companyFor } from './companies.ts';
import { SHOP_HOURS } from './config.ts';
import { dressedUp } from './life/enclave/wardrobe.ts';
import { advanceMinutes, applyWork, isWorkTime } from './simulation.ts';
import type { SimState } from './types.ts';

export const JOBS = {
  pitch: { label: 'Present the deck · Formals & phone', minutes: 45, pay: 110 },
  notes: { label: 'Take meeting minutes', minutes: 30, pay: 35 },
  crates: { label: 'Unload ration crates · −8 HP', minutes: 40, pay: 80 },
  orders: { label: 'Call customers · Working phone', minutes: 25, pay: 45 },
} as const;

export type Task = keyof typeof JOBS;

export function available(state: SimState, task: Task): boolean {
  if (gameOver(state) || state.incident || state.health <= 0) return false;
  const end = state.minuteOfDay + JOBS[task].minutes;
  if (task === 'pitch' || task === 'notes') {
    if (state.zone !== 'office' || state.meetingDay === state.day) return false;
    if (!isWorkTime(state) || end > companyFor(state).endMinute) return false;
    return task === 'notes' || (!state.brokenPhone && dressedUp(state));
  }
  if (state.zone !== 'street' || state.gigDay === state.day) return false;
  if (state.minuteOfDay < SHOP_HOURS.open || end > SHOP_HOURS.close) return false;
  return task === 'orders' ? !state.brokenPhone : !state.brokenLeg && state.health > 13;
}

export function completeTask(state: SimState, task: Task): SimState {
  if (!available(state, task)) return state;
  const { minutes, pay } = JOBS[task];
  const office = state.zone === 'office';
  const later = office ? applyWork(state, minutes) : advanceMinutes(state, minutes);
  if (gameOver(later) || later.health <= 0) return later;
  return {
    ...later,
    monthPay: later.monthPay + (office ? pay : 0),
    balanceInr: later.balanceInr + (office ? 0 : pay),
    meetingBonus: office ? pay : state.meetingBonus,
    meetingDay: office ? state.day : state.meetingDay,
    gigDay: office ? state.gigDay : state.day,
    health: later.health - (task === 'crates' ? 8 : 0),
    mood: 'happy',
  };
}
