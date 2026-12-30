import { EXPERIENCE, LESSONS, payAt, roleName, TOP_RANK, type Application, type Career, type Job, type Path } from './careerState.ts';
import { addressOf, companyFor, COMPANIES, COMPANY_IDS, jobOn, type CompanyId } from './companies.ts';
import { JOB } from './config.ts';
import { hygienePenalty } from './hygiene.ts';
import { alumni, gone } from './life/office/cuts.ts';
import { roommates, warmth } from './life/office/people.ts';
import { points } from './life/office/standing.ts';
import { tight } from './life/body.ts';
import { dressedUp } from './life/enclave/wardrobe.ts';
import { mastery } from './life/skills.ts';
import { track } from './life/stats.ts';
import { formatClock, isSunday } from './simulation.ts';
import type { SimState } from './types.ts';
import { dayRoll } from './weather.ts';

export { careerPayMultiplier, careerSchema, EXPERIENCE, initialCareer, LESSONS, roleName, type Application, type Career, type Path } from './careerState.ts';

// --- What is going ---

export interface Opening { company: CompanyId; rank: number }

export const hourly = (company: CompanyId, rank: number, raise = 0): number => Math.round(payAt(company, rank, raise) * JOB.wageInrPerMin * 60);
export const hoursOf = (company: CompanyId): string => `${formatClock(COMPANIES[company].startMinute)} to ${formatClock(COMPANIES[company].endMinute)}`;

/** Shifts still missing before anyone reads his CV for the next role. */
export function shiftsShort({ career }: SimState): number {
  return career.rank === TOP_RANK ? 0 : Math.max(0, EXPERIENCE[career.rank] - career.shifts);
}

/** Trained and seasoned enough for the next rung. */
export const readyForMore = (state: SimState): boolean => state.career.rank < TOP_RANK && state.career.lessons >= LESSONS && !shiftsShort(state);

const hires = (company: CompanyId, rank: number): boolean => rank >= COMPANIES[company].ranks[0] && rank <= COMPANIES[company].ranks[1];

/** The rung this firm would talk to him about, if any. */
function rungAt(state: SimState, company: CompanyId): number | null {
  const { rank } = state.career;
  if (hires(company, rank + 1) && (readyForMore(state) || !hires(company, rank))) return rank + 1;
  return hires(company, rank) ? rank : null;
}

const SHOWN = 5;

/** This week's openings: a step up first where there is one. The list changes on Sundays. */
export function openings(state: SimState): Opening[] {
  const { career, day } = state;
  const week = Math.floor(day / 7);
  const list = COMPANY_IDS
    .filter((company) => company !== career.company && company !== career.next?.company && !gone(career, company))
    .map((company) => ({ company, rank: rungAt(state, company), order: dayRoll(week, 200 + COMPANY_IDS.indexOf(company)) }))
    .filter((one): one is Opening & { order: number } => one.rank !== null)
    .sort((a, b) => a.order - b.order);
  const better = list.filter(({ rank }) => rank > career.rank).slice(0, career.company ? 4 : 3);
  const rest = list.filter((one) => !better.includes(one));
  return [...better, ...rest].slice(0, SHOWN).map(({ company, rank }) => ({ company, rank }));
}

/** Days before a firm that has said no, or was left waiting for a signature, wants to see him again. */
const COOLING_DAYS = 6;
const MET: readonly Application['result'][] = ['failed', 'offer'];

/** What is still in the way of applying, or null. */
export function openingProblem(state: SimState, { company, rank }: Opening): string | null {
  const { career } = state;
  if (career.next) return 'You have just signed somewhere else';
  if (applicationAt(state, company)) return 'Already applied';
  const met = career.applications.find((one) => one.company === company && MET.includes(one.result) && state.day - one.day < COOLING_DAYS);
  if (met) return `They have met you. Try again from day ${met.day + COOLING_DAYS}`;
  if (rank <= career.rank) return null;
  if (career.lessons < LESSONS) return `Wants ${LESSONS - career.lessons} more ${LESSONS - career.lessons === 1 ? 'lesson' : 'lessons'}`;
  const short = shiftsShort(state);
  return short ? `Wants ${short} more ${short === 1 ? 'shift' : 'shifts'} of experience` : null;
}

// --- Applying ---

export type Route = Application['route'];

/** Who can put his CV on the right desk, and how well he has to know them. */
const FRIENDS_AT: Partial<Record<CompanyId, string>> = {
  papaya: 'priya', chai: 'priya', atlas: 'rohit', limitless: 'rohit', kettle: 'neha', northgate: 'neha', bharat: 'imran', sector: 'imran', metro: 'kavya', sunrise: 'kavya',
};

export function referrer(state: SimState, company: CompanyId): string | null {
  const friend = FRIENDS_AT[company];
  if (friend && warmth(state, friend) >= 3) return friend;
  if (!alumni(state.career, company) || state.career.record === 'dismissed') return null;
  return roommates(company).find((id) => warmth(state, id) >= 2) ?? null;
}

export const ROUTES: Record<Route, { label: string; minutes: number; chance: number }> = {
  portal: { label: 'Fill in the portal', minutes: 20, chance: 0.45 },
  letter: { label: 'Write to them', minutes: 25, chance: 0.6 },
  referral: { label: 'Ask a friend there', minutes: 10, chance: 0.88 },
  recruiter: { label: 'They rang', minutes: 0, chance: 1 },
};

const LOST_FAITH = { clean: 0, rough: 0.08, dismissed: 0.18 } as const;

export function applyChance(state: SimState, route: Route, company: CompanyId): number {
  const { record } = state.career;
  const history = route === 'referral' ? 0 : LOST_FAITH[record] + (alumni(state.career, company) && record !== 'clean' ? 0.2 : 0);
  return Math.max(0.1, Math.min(0.95, ROUTES[route].chance + mastery(state, 'smarts') * 0.15 - history));
}

const workingDay = (day: number): number => isSunday(day) ? day + 1 : day;
const SLOTS = [660, 900] as const;

/** The first hour in which nobody else is interviewing him. */
function freeSlot({ career }: SimState, from: number): { day: number; minute: number } {
  for (let day = workingDay(from); ; day = workingDay(day + 1)) {
    const minute = SLOTS.find((slot) => !career.applications.some((one) => one.result === 'invite' && one.day === day && one.minute === slot));
    if (minute) return { day, minute };
  }
}

export const applicationAt = ({ career, day }: SimState, company: CompanyId): Application | undefined =>
  career.applications.find((one) => one.company === company && !over(one, day));

const OFFER_DAYS = 3;
/** After this a letter nobody answered is forgotten, and he may write again. */
const SILENT_DAYS = 6;
const over = (one: Application, day: number): boolean =>
  one.result === 'failed' || (one.result === 'ghost' && day > one.day + SILENT_DAYS) || (one.result === 'offer' && day > one.day + OFFER_DAYS) || (one.result === 'invite' && day > one.day) || (one.result === 'rejected' && day > one.day + 1);

const withCareer = (state: SimState, change: Partial<Career>): SimState => ({ ...state, career: { ...state.career, ...change } });

/** Forgets what is long over, so that the list stays a list. */
const file = (state: SimState, one: Application): SimState =>
  withCareer(state, { applications: [one, ...state.career.applications.filter((old) => old.company !== one.company)].slice(0, 8) });

/** The answer is drawn when it is sent. The third silence in a row is always broken by somebody. */
export function apply(state: SimState, opening: Opening, route: Route, roll: number): SimState {
  if (openingProblem(state, opening)) return state;
  const attempts = state.career.attempts + 1;
  const luck = attempts >= 3 || roll < applyChance(state, route, opening.company);
  const result = luck ? 'invite' : roll > 0.8 ? 'rejected' : 'ghost';
  const when = luck ? freeSlot(state, state.day + 1) : { day: state.day + 2, minute: 660 };
  return file(withCareer(state, { attempts: luck ? 0 : attempts }), { ...opening, route, result, ...when, raise: 0, settled: false });
}

/** One polite line. Works more often than it should. */
export function followUp(state: SimState, company: CompanyId, roll: number): SimState {
  const one = applicationAt(state, company);
  if (one?.result !== 'ghost' || state.day < one.day) return state;
  const invited = roll < 0.75;
  return file(state, { ...one, result: invited ? 'invite' : 'rejected', ...(invited ? freeSlot(state, state.day + 1) : { day: state.day }) });
}

/** Good people get rung up. The company does not have to be a good one. */
export function recruiterCall(state: SimState): SimState | null {
  const { career, day } = state;
  const quiet = career.applications.some((one) => one.route === 'recruiter' && day - one.day < 10);
  if (day < 5 || quiet || isSunday(day) || dayRoll(day, 211) > (career.company ? 0.1 : 0.45) || points(state) > 30) return null;
  const [opening] = openings(state).filter((one) => !openingProblem(state, one)).sort((a, b) => dayRoll(day, 220 + COMPANY_IDS.indexOf(a.company)) - dayRoll(day, 220 + COMPANY_IDS.indexOf(b.company)));
  return opening ? apply(state, opening, 'recruiter', 0) : null;
}

// --- Where each one stands ---

export type Stage = 'waiting' | 'silence' | 'rejected' | 'invited' | 'now' | 'offer';

export function stageOf({ day, minuteOfDay }: SimState, one: Application): Stage {
  if (one.result === 'offer') return 'offer';
  if (one.result === 'invite') return day === one.day && minuteOfDay >= one.minute - EARLY && minuteOfDay < one.minute + 60 ? 'now' : 'invited';
  if (day < one.day) return 'waiting';
  return one.result === 'ghost' ? 'silence' : 'rejected';
}

/** They let him in a little before the hour. */
const EARLY = 15;

export const active = (state: SimState): Application[] => state.career.applications.filter((one) => !over(one, state.day) && !(one.result === 'invite' && one.day === state.day && state.minuteOfDay >= one.minute + 60));

export const interviewNow = (state: SimState): Application | undefined => active(state).find((one) => stageOf(state, one) === 'now');

const dayWord = (state: SimState, day: number): string => day === state.day ? 'today' : day === state.day + 1 ? 'tomorrow' : `on day ${day}`;

export function stageWords(state: SimState, one: Application): string {
  switch (stageOf(state, one)) {
    case 'waiting': return `Sent. They answer by day ${one.day}`;
    case 'silence': return 'No answer. A second letter sometimes helps';
    case 'rejected': return 'They have “gone in another direction”';
    case 'now': return `They are waiting at the Career Centre, until ${formatClock(one.minute + 60)}`;
    case 'invited': return `Interview ${dayWord(state, one.day)}, ${formatClock(one.minute)}, at the Career Centre`;
    case 'offer': return `Offer. Sign by day ${one.day + OFFER_DAYS}`;
  }
}

const invites = (state: SimState): Application[] => active(state).filter((one) => one.result === 'invite' && one.day === state.day);

/** Stop a time skip at the same reminder a player working in real time would hear. */
export function nextInterviewReminder(state: SimState): number | null {
  if (state.brokenPhone) return null;
  return invites(state).map(({ minute }) => minute - 60).filter((minute) => minute > state.minuteOfDay).sort((a, b) => a - b)[0] ?? null;
}

export function interviewReminder(state: SimState, before?: SimState): string | null {
  if (state.brokenPhone) return null;
  const due = invites(state).filter(({ minute }) => !before || (state.minuteOfDay >= minute - 60 && (before.day < state.day || before.minuteOfDay < minute - 60)));
  if (!due.length) return null;
  return `Interview today · Career Centre · ${due.map(({ company, minute }) => `${COMPANIES[company].name}, ${formatClock(minute)}`).join(' and ')}`;
}

export function careerSummary(state: SimState): string {
  const { rank, path, company, next, lessons } = state.career;
  const place = company ? ` at ${COMPANIES[company].name}` : ', between jobs';
  const current = roleName(rank, path) + place + (next && state.day < next.startDay ? `. ${COMPANIES[next.company].name} from day ${next.startDay}` : '');
  const urgent = active(state).find((one) => ['offer', 'now', 'invited'].includes(stageOf(state, one)));
  if (urgent) return `${current} → ${COMPANIES[urgent.company].name}: ${stageWords(state, urgent)}`;
  if (rank === TOP_RANK) return `${current}. There is no further up. There is a window`;
  const short = shiftsShort(state);
  const goal = lessons < LESSONS ? `${lessons} of ${LESSONS} lessons for ${roleName(rank + 1, path)}`
    : short ? `${short} more ${short === 1 ? 'shift' : 'shifts'} for ${roleName(rank + 1, path)}` : `Ready for ${roleName(rank + 1, path)}`;
  return `${current} → ${goal}`;
}

// --- The interview ---

export const PASS = 62;

/** How he starts, before he has said a word: what they see, what they smell, who sent him. */
export function firstImpression(state: SimState, { route, company }: Application): { mood: number; notes: string[] } {
  const smell = hygienePenalty(state);
  const formal = dressedUp(state);
  const parts: [boolean, number, string][] = [
    [formal, 10, 'The pressed shirt is noticed'],
    [!formal && company === 'northgate', -12, 'Mr. Chaudhry looks at the collar. For a long time'],
    [!formal && company === 'limitless', 6, 'Nobody here owns an iron. Good'],
    [tight(state), -4, 'One button is working very hard'],
    [smell > 0, -10 * smell, 'The window is opened'],
    [route === 'referral', 10, 'Somebody has put in a word'],
    [route === 'recruiter', 6, 'They called you, after all'],
    [state.life.needs.energy < 25, -6, 'You have slept in worse chairs, and it shows'],
  ];
  const counted = parts.filter(([yes]) => yes);
  return { mood: Math.max(10, counted.reduce((sum, [, by]) => sum + by, 42)), notes: counted.map(([, , note]) => note) };
}

const TALK = { '2': 11, '1': 6, '0': 1, '-1': -7, '-2': -12 } as const;
export const answerWorth = (taste: number): number => TALK[String(Math.max(-2, Math.min(2, taste))) as keyof typeof TALK];
export const SKILL = { right: 10, wrong: -9 } as const;

/** The handshake at the end. A good talk leaves more to ask for. */
export function finishInterview(state: SimState, company: CompanyId, mood: number): SimState {
  const one = applicationAt(state, company);
  return one ? file(state, { ...one, result: mood >= PASS ? 'offer' : 'failed', day: state.day }) : state;
}

/** The most they would add before they fold the paper: 4 to 28 percent. Fixed for the day, so nobody can fish for it. */
export function ceiling(state: SimState, company: CompanyId, mood: number): number {
  const record = { clean: 0, rough: -3, dismissed: -7 }[state.career.record];
  return Math.max(4, Math.min(28, Math.round(6 + (mood - PASS) * 0.35 + dayRoll(state.day, 230 + COMPANY_IDS.indexOf(company)) * 10 + mastery(state, 'charm') * 5 + record)));
}

export function settlePay(state: SimState, company: CompanyId, raise: number): SimState {
  const one = applicationAt(state, company);
  return one?.result === 'offer' ? file(state, { ...one, raise, settled: true }) : state;
}

export interface Offer extends Opening { raise: number; address: string; perHour: number; lastDay: number }

/** Every offer on the table, with the building and the floor. */
export const offers = (state: SimState): Offer[] => active(state).filter(({ result }) => result === 'offer').map(({ company, rank, raise, day }) => ({
  company, rank, raise, address: addressOf(company), perHour: hourly(company, rank, raise), lastDay: day + OFFER_DAYS,
}));

// --- Signing, leaving, staying ---

export type Goodbye = 'notice' | 'now';
export const NOTICE_DAYS = 4;

/** With notice he starts in some days and leaves friends behind. Without, he starts tomorrow, and they remember. */
export function sign(state: SimState, company: CompanyId, how: Goodbye): SimState {
  const offer = offers(state).find((one) => one.company === company);
  if (!offer) return state;
  const wait = state.career.company && how === 'notice' ? NOTICE_DAYS : 1;
  const next: Job = { company, rank: offer.rank, raise: offer.raise, startDay: workingDay(state.day + wait), counted: false };
  const record = state.career.company ? (how === 'notice' ? 'clean' : 'rough') : state.career.record;
  const signed = withCareer(offer.rank > state.career.rank ? track(state, 'promotions') : state, { next, record, applications: [] });
  return state.career.company ? signed : { ...signed, life: { ...signed.life, office: { ...signed.life.office, spell: null } } };
}

/** What the present boss puts on the table to keep him: something like half the difference. */
export function counterOffer(state: SimState, company: CompanyId): number {
  const offer = offers(state).find((one) => one.company === company);
  const { rank, raise } = jobOn(state);
  if (!offer || !state.career.company || points(state) >= 25 || state.career.shifts < 6) return 0;
  const gap = offer.perHour / hourly(state.career.company, rank, raise) - 1;
  return gap > 0.03 ? Math.min(20, Math.max(5, Math.round(gap * 60))) : 0;
}

export function stay(state: SimState, extra: number): SimState {
  return withCareer(state, { raise: state.career.raise + extra, applications: [] });
}

/** Asking the present boss for the next rung. */
export function promotionProblem(state: SimState): string | null {
  const { career } = state;
  const { company } = career;
  if (!company || career.next) return 'This is not the moment';
  if (career.rank === TOP_RANK) return 'There is no chair above this one';
  if (career.lessons < LESSONS) return `${LESSONS - career.lessons} more ${LESSONS - career.lessons === 1 ? 'lesson' : 'lessons'} first`;
  if (shiftsShort(state)) return `${shiftsShort(state)} more ${shiftsShort(state) === 1 ? 'shift' : 'shifts'} first`;
  if (!hires(company, career.rank + 1)) return `${companyFor(state).name} has nothing above ${roleName(career.rank, career.path)}`;
  return points(state) >= 25 ? 'Not with that file' : null;
}

/** The same firm, the next rung. Paid a little less than a stranger would get, as always. */
export function promote(state: SimState, path: Path = state.career.path): SimState {
  if (promotionProblem(state)) return state;
  const { career } = state;
  return withCareer(track(state, 'promotions'), { rank: career.rank + 1, path, lessons: 0, shifts: 0, raise: Math.max(0, Math.round(career.raise / 2) - 2) });
}

export const study = (state: SimState): SimState =>
  state.career.lessons >= LESSONS || state.career.rank === TOP_RANK ? state : withCareer(track(state, 'lessons'), { lessons: state.career.lessons + 1 });

const FALLBACK_DAYS = 9;

/** Nobody stays outside for ever: an agency always needs somebody for the phones. */
export function agencyOffer(state: SimState): SimState | null {
  const { spell } = state.life.office;
  if (!spell || state.career.next || state.day - spell.since < FALLBACK_DAYS || offers(state).length) return null;
  const rank = Math.min(2, state.career.rank);
  return file(state, { company: rank ? 'evening' : 'kettle', rank, route: 'recruiter', result: 'offer', day: state.day, minute: 660, raise: 0, settled: true });
}

