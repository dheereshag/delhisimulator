import { festivalOn } from '../../calendar.ts';
import { companyFor, jobOn } from '../../companies.ts';
import { absoluteMinute, atMost, isSunday } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { patchOffice, type LeaveKind, type LeaveRequest } from './state.ts';
import { refusalLines } from './lines.ts';
import { bossHearts, bossMood, bossOf, crunch } from './mood.ts';
import type { Manner } from './people.ts';
import { points } from './standing.ts';

export const KINDS: Record<LeaveKind, { label: string; note: string }> = {
  casual: { label: 'Casual leave', note: 'Paid. Runs out at the end of the year' },
  sick: { label: 'Sick leave', note: 'Paid. Hard to refuse, awkward to be seen on' },
  earned: { label: 'Earned leave', note: 'Paid. Builds up with every week worked' },
  owed: { label: 'Day owed', note: 'For a Sunday you worked' },
  unpaid: { label: 'Unpaid leave', note: 'No pay for the day, no mark either' },
};

interface Reason {
  label: string;
  /** How much a reasonable person nods. */
  nod: number;
  /** Only when this is true. */
  when?: (state: SimState, from: number) => boolean;
  kinds?: readonly LeaveKind[];
}

const nearFestival = (_: SimState, from: number): boolean => [from - 1, from, from + 1].some((day) => festivalOn(day));

export const REASONS = {
  fever: { label: 'I have a fever', nod: 45, kinds: ['sick'] },
  dentist: { label: 'Dentist', nod: 18 },
  passport: { label: 'Passport office appointment', nod: 20 },
  family: { label: 'A family function', nod: 14 },
  sister: { label: 'My sister is coming to Delhi', nod: 16 },
  festival: { label: 'Going home for the festival', nod: 10, when: nearFestival },
  travel: { label: 'A trip I have already paid for', nod: 6 },
  plumber: { label: 'The plumber said “between nine and six”', nod: 8 },
  tired: { label: 'I am tired', nod: 4 },
  grandmother: { label: 'My grandmother', nod: 22 },
  personal: { label: 'Personal work', nod: 0 },
} as const satisfies Record<string, Reason>;
export type ReasonId = keyof typeof REASONS;

export const reasonFits = (state: SimState, id: ReasonId, kind: LeaveKind, from: number): boolean => {
  const { when, kinds }: Reason = REASONS[id];
  return (!when || when(state, from)) && (!kinds || kinds.includes(kind));
};

export interface LeaveAsk {
  kind: LeaveKind;
  from: number;
  days: number;
  reason: ReasonId;
  tone: Manner;
  /** Standing in front of the desk rather than writing. */
  inPerson?: boolean;
}

export type LeaveBalance = Record<Exclude<LeaveKind, 'unpaid'>, number>;

/** What he can still ask for. Every day asked for is set aside until the answer is in, so the sum gives nothing away. */
export function leaveBalance(state: SimState): LeaveBalance {
  const { leave, requests } = state.life.office;
  const balance = { ...leave };
  for (const one of requests) if (one.kind !== 'unpaid' && !answered(state, one)) balance[one.kind] -= workdays(one.from, one.days) - granted(one);
  return balance;
}

const covers = ({ from, days, answer, anyway }: LeaveRequest, day: number): 'yes' | 'half' | 'anyway' | null => {
  if (day < from || day >= from + days) return null;
  if (answer === 'approved') return 'yes';
  if (answer === 'half') return days === 1 ? (anyway ? 'anyway' : 'half') : day < from + Math.ceil(days / 2) ? 'yes' : anyway ? 'anyway' : null;
  return anyway ? 'anyway' : null;
};

const covering = (state: SimState, day: number): { request: LeaveRequest; how: 'yes' | 'half' | 'anyway' } | null => {
  for (const request of state.life.office.requests) {
    const how = covers(request, day);
    if (how && (how === 'anyway' || answered(state, request))) return { request, how };
  }
  return null;
};

export const answered = (state: SimState, { answerAt }: LeaveRequest): boolean => absoluteMinute(state) >= answerAt;

/** A Sunday, unless he has promised that one away. */
export const dayOff = (state: SimState, day = state.day): boolean => isSunday(day) && !state.life.office.sundays.includes(day);

/** The office does not expect him that day: approved leave, a Sunday, or no office at all. */
export function onLeave(state: SimState, day = state.day): boolean {
  return dayOff(state, day) || jobOn({ career: state.career, day }).company === null || covering(state, day)?.how === 'yes';
}

/** Granted in halves: expected after lunch. */
export const halfDay = (state: SimState, day = state.day): boolean => covering(state, day)?.how === 'half';
/** Refused, and not coming. They know. */
export const goingAnyway = (state: SimState, day = state.day): boolean => covering(state, day)?.how === 'anyway';
export const leaveOn = (state: SimState, day = state.day): LeaveRequest | null => covering(state, day)?.request ?? null;

/** Working days in a stretch. Sundays in between are free. */
export const workdays = (from: number, days: number): number => Array.from({ length: days }, (_, i) => from + i).filter((day) => !isSunday(day)).length;

export interface Factor { label: string; by: number }

const NOTICE = [
  { days: 7, by: 25, label: 'Asked a week ahead' }, { days: 3, by: 15, label: 'Asked in good time' },
  { days: 1, by: -5, label: 'Short notice' }, { days: 0, by: -25, label: 'For today' },
] as const;

const MOOD = { sunny: 15, flat: 0, sour: -20 } as const;

/** Everything that speaks for and against him, in the order a boss would think of it. */
export function factors(state: SimState, ask: LeaveAsk): Factor[] {
  const { office } = state.life;
  const notice = NOTICE.find(({ days }) => ask.from - state.day >= days)!;
  const last = office.excuses[ask.reason];
  const stale = last !== undefined && state.day - last < 21;
  const mood = bossMood(state);
  const taste = bossOf(state).taste[ask.tone] ?? 0;
  const length = workdays(ask.from, ask.days);
  const refused = office.requests.find((one) => one.answer === 'refused' && state.day - one.askedOn < 14);
  const list: Factor[] = [
    { label: notice.label, by: notice.by },
    { label: `“${REASONS[ask.reason].label}”`, by: REASONS[ask.reason].nod },
    { label: 'Same reason as last time', by: stale ? -25 : 0 },
    { label: `The boss is ${mood === 'flat' ? 'neither here nor there' : mood}`, by: MOOD[mood] },
    { label: 'Your file', by: -Math.round(points(state) * 0.4) },
    { label: 'You two get on', by: Math.min(15, bossHearts(state) * 3) },
    { label: taste < 0 ? 'Wrong tone for this boss' : 'Right tone for this boss', by: taste * 6 },
    { label: 'Busiest week of the month', by: crunch(state, ask.from) ? -22 : 0 },
    { label: 'Everybody wants that week', by: nearFestival(state, ask.from) ? -15 : 0 },
    { label: 'More than one day', by: -6 * Math.max(0, length - 1) },
    { label: 'Asked in person', by: ask.inPerson ? 12 : 0 },
    { label: 'Refused last time', by: refused ? 20 : 0 },
    { label: 'Costs them nothing', by: ask.kind === 'unpaid' ? 15 : ask.kind === 'owed' ? 30 : 0 },
  ];
  return list.filter(({ by }) => by);
}

const BASE_CHANCE = 45;

/** 5 to 97 percent. */
export function chance(state: SimState, ask: LeaveAsk): number {
  if (ask.reason === 'fever' && state.health < 55) return 97;
  const total = factors(state, ask).reduce((sum, { by }) => sum + by, BASE_CHANCE);
  return Math.max(5, Math.min(97, total));
}

export const odds = (percent: number): string => percent >= 72 ? 'Likely' : percent >= 42 ? 'Could go either way' : 'Unlikely';

/** Another request for the same days that is still open, or was granted. */
const taken = (state: SimState, from: number, days: number, besides?: number): boolean => state.life.office.requests.some((one) =>
  one.id !== besides && one.from < from + days && from < one.from + one.days && (!answered(state, one) || one.answer === 'approved'));
const TAKEN = 'There is already a request for those days';

/** Why it cannot even be sent, or null. */
export function askProblem(state: SimState, { kind, from, days }: LeaveAsk): string | null {
  const length = workdays(from, days);
  if (!jobOn(state).company) return 'Nobody to ask. That is one thing about not having a job';
  if (!length) return 'That is a Sunday. It is already yours';
  if (taken(state, from, days)) return TAKEN;
  if (kind === 'unpaid') return null;
  const left = Math.floor(leaveBalance(state)[kind]);
  return left >= length ? null : left ? `Only ${left} left of that kind` : 'None left of that kind';
}

/** Never twice in a row for somebody with a good file who asks a week ahead. */
function mercy(state: SimState, ask: LeaveAsk): boolean {
  return ask.from - state.day >= 7 && points(state) < 25 && state.life.office.requests[0]?.answer === 'refused';
}

function draw(state: SimState, ask: LeaveAsk, roll: number): LeaveRequest['answer'] {
  const percent = chance(state, ask);
  const score = roll * 100;
  if (score < percent || mercy(state, ask)) return !ask.inPerson && score > percent - 6 && percent < 90 ? 'lost' : 'approved';
  if (score < percent + 14) return 'half';
  return score < percent + 26 ? 'discuss' : 'refused';
}

function spend(state: SimState, kind: LeaveKind, days: number): SimState {
  if (kind === 'unpaid') return state;
  const { leave } = state.life.office;
  return patchOffice(state, { leave: { ...leave, [kind]: Math.max(0, leave[kind] - days) } });
}

/** Whole days that an answer grants. */
function granted({ from, days, answer }: Pick<LeaveRequest, 'from' | 'days' | 'answer'>): number {
  if (answer === 'approved') return workdays(from, days);
  return answer === 'half' ? (days === 1 ? 0.5 : workdays(from, Math.ceil(days / 2))) : 0;
}

/** Minutes until the boss has read it. Somebody who is ill this morning hears back before the shift. */
function wait(state: SimState, { inPerson, from }: LeaveAsk, roll: number): number {
  if (inPerson) return 0;
  const spread = Math.round(roll * 997) % 100;
  return from === state.day ? 10 + spread / 4 : 60 + spread;
}

/**
 * Asks the boss. The answer is drawn at once and arrives later, unless he is standing in front of the desk.
 * Returns the state unchanged when the request cannot be made; `askProblem` says why.
 */
export function requestLeave(state: SimState, ask: LeaveAsk, roll: number): SimState {
  if (askProblem(state, ask)) return state;
  const { office } = state.life;
  const answer = draw(state, ask, roll);
  const request: LeaveRequest = {
    id: office.nextId, kind: ask.kind, from: ask.from, days: ask.days, reason: ask.reason, tone: ask.tone, askedOn: state.day, answer,
    answerAt: absoluteMinute(state) + wait(state, ask, roll),
    words: refusalLines(companyFor(state).id, answer, roll), seen: !!ask.inPerson, moves: [], anyway: false,
  };
  const next = patchOffice(state, {
    nextId: office.nextId + 1, requests: [request, ...office.requests].slice(0, 12), excuses: { ...office.excuses, [ask.reason]: state.day },
  });
  return spend(next, ask.kind, granted(request));
}

export interface Move { id: 'swap' | 'proof' | 'sunday' | 'shorter' | 'resend' | 'anyway' | 'drop'; label: string; adds: number; problem?: string }

/** Why a yes to this would be worth nothing: the days are his already, or there are not enough of them left. */
function pointless(state: SimState, request: LeaveRequest, days: number): string | undefined {
  if (taken(state, request.from, days, request.id)) return TAKEN;
  const more = granted({ ...request, days, answer: 'approved' }) - granted(request);
  return request.kind !== 'unpaid' && more > leaveBalance(state)[request.kind] ? 'Not enough left of that kind' : undefined;
}

/** What can still be done about a no. Two honest tries, or none and a mark in the file. */
export function movesFor(state: SimState, request: LeaveRequest, cover: string | null): Move[] {
  if (!answered(state, request) || request.answer === 'approved' || request.anyway || request.from < state.day) return [];
  const { moves } = request;
  const tries = moves.length < 2;
  const list: (Move | false)[] = [
    request.answer === 'lost' && { id: 'resend', label: 'Send it again, with the first one attached', adds: 40 },
    tries && !moves.includes('swap') && {
      id: 'swap', label: cover ? `Swap with ${cover} · They get two of your tickets` : 'Swap with a colleague', adds: 32, problem: cover ? undefined : 'Nobody there knows you well enough yet',
    },
    tries && !moves.includes('proof') && {
      id: 'proof', label: 'Bring a certificate · ₹90', adds: request.kind === 'sick' ? 45 : 18, problem: state.balanceInr < 90 ? 'Not enough cash' : undefined,
    },
    tries && !moves.includes('sunday') && { id: 'sunday', label: 'Offer to work a Sunday for it', adds: 25 },
    tries && request.days > 1 && !moves.includes('shorter') && { id: 'shorter', label: 'Ask for one day less', adds: 16 },
    { id: 'anyway', label: 'Go anyway · A mark in the file for each day', adds: 0 },
    { id: 'drop', label: 'Let it go', adds: 0 },
  ];
  return list.filter((move): move is Move => !!move).map((move) => move.id === 'anyway' || move.id === 'drop' ? move
    : { ...move, problem: move.problem ?? pointless(state, request, move.id === 'shorter' ? request.days - 1 : request.days) });
}

const asked = ({ kind, from, days, reason, tone }: LeaveRequest): LeaveAsk => ({ kind, from, days, reason: reason as ReasonId, tone: tone as Manner });

function change(state: SimState, id: number, by: Partial<LeaveRequest>): SimState {
  return patchOffice(state, { requests: state.life.office.requests.map((one) => one.id === id ? { ...one, ...by } : one) });
}

/** The first Sunday he has not given away yet. */
export function nextSunday({ day, life: { office } }: SimState): number {
  let sunday = day + 7 - day % 7;
  while (office.sundays.includes(sunday)) sunday += 7;
  return sunday;
}

/** What a counter-move costs once it has worked, and the certificate even if it has not. */
function pledge(state: SimState, move: Move, answer: LeaveRequest['answer']): SimState {
  if (move.id === 'proof') return { ...state, balanceInr: state.balanceInr - atMost(state, 90) };
  if (move.id !== 'sunday' || answer !== 'approved') return state;
  return patchOffice(state, { sundays: [...state.life.office.sundays, nextSunday(state)] });
}

/** A second go at the same boss, with something in his hands. */
export function counter(state: SimState, id: number, move: Move, roll: number): SimState {
  const request = state.life.office.requests.find((one) => one.id === id);
  if (!request || move.problem) return state;
  if (move.id === 'drop') return patchOffice(state, { requests: state.life.office.requests.filter((one) => one.id !== id) });
  if (move.id === 'anyway') return change(state, id, { anyway: true });
  const days = move.id === 'shorter' ? request.days - 1 : request.days;
  const percent = Math.min(97, chance(state, asked({ ...request, days })) + move.adds);
  const answer = roll * 100 < percent ? 'approved' : 'refused';
  const next = pledge(change(state, id, { days, answer, moves: [...request.moves, move.id], words: refusalLines(companyFor(state).id, answer, roll), seen: true }), move, answer);
  const before = granted(request);
  return spend(next, request.kind, granted({ ...request, days, answer }) - before);
}

/** Calls off leave that has not begun and gives the days back. */
export function cancelLeave(state: SimState, id: number): SimState {
  const request = state.life.office.requests.find((one) => one.id === id);
  if (!request || request.from <= state.day) return state;
  const back = granted(request);
  const { leave, requests } = state.life.office;
  return patchOffice(state, {
    requests: requests.filter((one) => one.id !== id),
    leave: request.kind === 'unpaid' ? leave : { ...leave, [request.kind]: leave[request.kind] + back },
  });
}
