import { coverFor } from '../../../game/life/office/day.ts';
import { answered, askProblem, chance, factors, KINDS, leaveBalance, movesFor, odds, REASONS, reasonFits, type LeaveAsk, type ReasonId } from '../../../game/life/office/leave.ts';
import { MANNERS, nameOf, type Manner } from '../../../game/life/office/people.ts';
import type { LeaveKind, LeaveRequest } from '../../../game/life/office/state.ts';
import { isSunday } from '../../../game/simulation.ts';
import type { SimState } from '../../../game/types.ts';
import { el } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { choice, ink, press, section, typed } from './parts.ts';

const AHEAD = 21;
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

/** The form as he has filled it in so far. */
const draft: LeaveAsk = { kind: 'casual', from: 0, days: 1, reason: 'personal', tone: 'honest' };

const dayWord = (state: SimState, day: number): string => `${day === state.day ? 'Today' : day === state.day + 1 ? 'Tomorrow' : WEEK[day % 7]}, day ${day}`;

/** Keeps the draft possible: days pass, and not every reason fits every kind. */
function tidy(state: SimState): void {
  if (draft.from < state.day) draft.from = isSunday(state.day + 1) ? state.day + 2 : state.day + 1;
  if (reasonFits(state, draft.reason, draft.kind, draft.from)) return;
  draft.reason = (Object.keys(REASONS) as ReasonId[]).find((id) => reasonFits(state, id, draft.kind, draft.from))!;
}

function form({ state, run, refresh }: AppContext): Node[] {
  tidy(state);
  const set = (change: Partial<LeaveAsk>): void => {
    Object.assign(draft, change);
    refresh();
  };
  const days = Array.from({ length: AHEAD }, (_, i) => state.day + i).filter((day) => !isSunday(day));
  const reasons = (Object.keys(REASONS) as ReasonId[]).filter((id) => reasonFits(state, id, draft.kind, draft.from));
  const problem = askProblem(state, draft);
  const speaks = [...factors(state, draft)].sort((a, b) => Math.abs(b.by) - Math.abs(a.by)).slice(0, 4);
  return [
    section('Ask for leave'),
    choice('Kind', (Object.keys(KINDS) as LeaveKind[]).map((id) => [id, KINDS[id].label] as const), draft.kind, (kind) => set({ kind })),
    choice('From', days.map((day) => [String(day), dayWord(state, day)] as const), String(draft.from), (from) => set({ from: Number(from) })),
    choice('For', ['1', '2', '3', '4', '6', '8', '12'].map((n) => [n, n === '1' ? 'One day' : `${n} days`] as const), String(draft.days), (n) => set({ days: Number(n) })),
    choice('Because', reasons.map((id) => [id, REASONS[id].label] as const), draft.reason, (reason) => set({ reason })),
    choice('Tone', (Object.keys(MANNERS) as Manner[]).map((id) => [id, MANNERS[id]] as const), draft.tone, (tone) => set({ tone })),
    el('p', 'file-note', KINDS[draft.kind].note + '.'),
    ...(problem ? [ink(problem + '.')] : [el('div', 'file-odds', el('b', '', odds(chance(state, draft))), ...speaks.map(({ label, by }) => el('span', by > 0 ? 'is-for' : 'is-against', label)))]),
    press('Send it', 'Asking in person helps. So does asking early', () => run('office:leave', JSON.stringify(draft)), { disabled: !!problem, main: true }),
  ];
}

const STATUS: Record<LeaveRequest['answer'], string> = { approved: 'Approved', half: 'Half', refused: 'Refused', discuss: '“Let us discuss”', lost: 'Lost' };

function request({ state, run }: AppContext, one: LeaveRequest): HTMLElement {
  const known = answered(state, one);
  const cover = coverFor(state);
  const days = `${dayWord(state, one.from)}${one.days > 1 ? ` to day ${one.from + one.days - 1}` : ''}`;
  const moves = movesFor(state, one, cover && nameOf(cover));
  return el('article', 'file-request',
    typed(days, known ? (one.anyway ? 'Going anyway' : STATUS[one.answer]) : 'Unread'),
    known && ink(one.words),
    moves.length > 0 && el('div', 'file-buttons', ...moves.map(({ id, label, problem }) => press(label, problem ?? null, () => run('office:counter', `${one.id} ${id}`), { disabled: !!problem }))),
    known && one.answer === 'approved' && one.from > state.day && press('Hand the days back', null, () => run('office:cancel', String(one.id))));
}

export function leavePage(context: AppContext): Node[] {
  const { state } = context;
  const { requests, sundays } = state.life.office;
  const balance = leaveBalance(state);
  const open = requests.filter((one) => one.from + one.days > state.day);
  return [
    el('header', 'file-name', el('b', '', 'Leave'), 'Days that are yours, in theory'),
    ...(['casual', 'sick', 'earned', 'owed'] as const).map((kind) => typed(KINDS[kind].label, `${Math.floor(balance[kind])} left`)),
    ...sundays.map((day) => ink(`Working Sunday, day ${day}. Promised.`)),
    ...(open.length ? [section('Requests'), ...open.map((one) => request(context, one))] : []),
    ...form(context),
  ];
}
