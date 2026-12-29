import { regressionMenu, reproduce } from './regression.ts';
import { interviewReminder, nextInterviewReminder } from './career.ts';
import { companyFor } from './companies.ts';
import { gameOver } from './finance.ts';
import { applyWork, formatClock, isWorkTime } from './simulation.ts';
import type { Menu, SimState } from './types.ts';

const testMinutes = 30;

interface Result {
  state: SimState;
  page: string | null;
  message?: string;
  routine?: boolean;
}

// Run real sample inputs against the candidate patches. A second, boundary case catches near misses.
type Sample = [a: number, b: number, expected: number];
const patches = {
  'a + b': (a: number, b: number) => a + b,
  'a − b': (a: number, b: number) => a - b,
  'a × b': (a: number, b: number) => a * b,
  'floor(a / b)': (a: number, b: number) => Math.floor(a / b),
  'ceil(a / b)': (a: number, b: number) => Math.ceil(a / b),
  'a % b': (a: number, b: number) => a % b,
  'max(0, a − b)': (a: number, b: number) => Math.max(0, a - b),
  'min(a, b)': (a: number, b: number) => Math.min(a, b),
  'max(a, b)': (a: number, b: number) => Math.max(a, b),
};

interface Ticket {
  spec: string;
  cases: [Sample, Sample];
  choices: (keyof typeof patches)[];
}

function ticket(state: SimState): Ticket {
  const n = 4 + (state.day * 7) % 19;
  const odd = state.day % 2;
  switch (companyFor(state).id) {
    case 'base':
      return odd
        ? { spec: 'Add a bonus b to salary a', cases: [[n * 100, 80, n * 100 + 80], [80, 0, 80]], choices: ['a − b', 'a + b', 'a × b'] }
        : { spec: 'Pay a hours at ₹b per hour', cases: [[n, 120, n * 120], [0, 120, 0]], choices: ['a × b', 'a + b', 'max(a, b)'] };
    case 'chai':
      return odd
        ? { spec: 'Bill a less coupon b, never negative', cases: [[n * 5, 10, n * 5 - 10], [10, 25, 0]], choices: ['a − b', 'min(a, b)', 'max(0, a − b)'] }
        : { spec: 'Limit order a to stock b', cases: [[n, n + 5, n], [9, 0, 0]], choices: ['min(a, b)', 'max(a, b)', 'a − b'] };
    case 'metro':
      return odd
        ? { spec: 'Peak of two gate counts a and b', cases: [[n, n + 4, n + 4], [8, 3, 8]], choices: ['min(a, b)', 'max(a, b)', 'a + b'] }
        : { spec: 'Change from yesterday b to today a, including losses', cases: [[n + 8, n, 8], [3, 8, -5]], choices: ['max(0, a − b)', 'a + b', 'a − b'] };
    case 'sector':
      return odd
        ? { spec: 'Trucks for a crates, capacity b', cases: [[n * 8, 8, n], [9, 8, 2]], choices: ['floor(a / b)', 'ceil(a / b)', 'a % b'] }
        : { spec: 'Loose crates after filling boxes of b from a', cases: [[n * 8 + 3, 8, 3], [8, 8, 0]], choices: ['a % b', 'ceil(a / b)', 'floor(a / b)'] };
    case 'bharat':
      return odd
        ? { spec: 'Full teams of b from a riders', cases: [[n * 3, 3, n], [8, 3, 2]], choices: ['a % b', 'ceil(a / b)', 'floor(a / b)'] }
        : { spec: 'Open jobs a after b dispatches, floor at zero', cases: [[n, 3, n - 3], [5, 9, 0]], choices: ['max(0, a − b)', 'a − b', 'max(a, b)'] };
  }
}

function skipUntil(state: SimState): number {
  const end = companyFor(state).endMinute;
  return Math.min(nextInterviewReminder(state) ?? end, end);
}

function patchMenu(state: SimState): Menu {
  const { spec, cases, choices } = ticket(state);
  const tests = cases.map(([a, b, expected]) => '(' + a + ', ' + b + ') → ' + expected);
  return {
    title: spec + ' · ' + tests.join(' · ') + ' · Run tests · 30 min',
    options: choices.map((label, i) => ({ id: String(i), label, icon: 'screen' })),
  };
}

export function workMenu(state: SimState, page = 'desk'): Menu {
  const company = companyFor(state);
  if (state.zone !== 'office' || state.phase !== 'exploring' || state.incident || state.health <= 0 || gameOver(state)) {
    return { title: 'Visit your desk to work.', options: [] };
  }
  const hours = formatClock(company.startMinute) + '–' + formatClock(company.endMinute);
  if (!isWorkTime(state)) return { title: company.name + ' · Mon–Sat · ' + hours, options: [] };
  const remaining = company.endMinute - state.minuteOfDay;
  const stop = skipUntil(state);
  const skip = stop === company.endMinute ? 'Skip to shift end' : 'Work until interview reminder';
  const canPatch = !state.ticketBonus && remaining >= testMinutes;
  const review = state.day % 3 === 0;
  const duty = review ? 'Reproduce a reported bug' : company.duty;
  if (page === 'patch' && canPatch) return review ? regressionMenu(state) : patchMenu(state);
  const reward = state.ticketBonus ? 'Done today' : '30 min · +₹' + bonus(state);
  return {
    title: company.name + ' · ' + hours + ' · ' + company.culture,
    options: [
      { id: 'patch', label: duty + ' · ' + reward, icon: 'screen', disabled: !canPatch },
      { id: 'routine', label: 'Work normally · Stop anytime', icon: 'job' },
      { id: 'finish', label: skip + ' · ' + (stop - state.minuteOfDay) + ' min paid', icon: 'next' },
    ],
  };
}

function bonus(state: SimState): number {
  return 100 + (state.career.rank - Number(state.day < state.career.startDay)) * 50;
}

function testPatch(state: SimState, id: string): string | null {
  const { choices, cases } = ticket(state);
  const run = patches[choices[Number(id)]];
  for (const [a, b, expected] of cases) {
    const output = run(a, b);
    if (output !== expected) {
      return 'Failed (' + a + ', ' + b + ') · Got ' + output + ', expected ' + expected + '. Revise at desk.';
    }
  }
  return null;
}

function runTests(state: SimState, id: string): Result {
  const later = applyWork(state, testMinutes);
  if (gameOver(later) || later.health <= 0) return { state: later, page: null };
  let success = 'Both tests passed. Merged!';
  if (state.day % 3 === 0) {
    const report = reproduce(state, id);
    if (!report) return { state: later, page: null, message: 'Output matched the expected value. Try a different input.' };
    success = report;
  } else {
    const failure = testPatch(state, id);
    if (failure) return { state: later, page: null, message: failure };
  }
  const ticketBonus = bonus(state);
  return {
    state: { ...later, ticketBonus, monthPay: later.monthPay + ticketBonus, mood: 'happy' },
    page: null, message: success + ' +₹' + ticketBonus + ' on your next payslip.',
  };
}

export function workChoice(state: SimState, page: string, id: string): Result {
  const menu = workMenu(state, page);
  if (!menu.options.some(option => option.id === id && !option.disabled)) return { state, page: null };
  if (id === 'routine') return { state, page: null, routine: true };
  if (id === 'patch') return { state, page: 'patch' };
  if (id === 'finish') {
    const later = applyWork(state, skipUntil(state) - state.minuteOfDay);
    if (gameOver(later) || later.health <= 0) return { state: later, page: null };
    const message = interviewReminder(later, state) ?? 'Shift over. Wages added to month-end pay.';
    return { state: later, page: null, message };
  }
  return runTests(state, id);
}
