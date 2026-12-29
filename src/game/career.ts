import { initialCareer, nextMultiplier, roles, type Career } from './careerState.ts';
import { question, questionMenu } from './careerQuiz.ts';
import { firms } from './companies.ts';
import { JOB } from './config.ts';
import { gameOver } from './finance.ts';
import { hygienePenalty } from './hygiene.ts';
import { advanceMinutes, formatClock, isSunday } from './simulation.ts';
import type { Menu, MenuOption, SimState } from './types.ts';

export { careerPayMultiplier, careerSchema, initialCareer, type Career } from './careerState.ts';

const sources = ['portal', 'email'] as const;
type Source = typeof sources[number];
const slots = { portal: 11 * 60, email: 15 * 60 };
const hours = { portal: '11 AM–noon', email: '3–4 PM' };

interface Result {
  state: SimState;
  page: string | null;
  message?: string;
}

function status({ career, day, minuteOfDay }: SimState, source: Source) {
  const app = career[source];
  if (!app) return 'vacant';
  if (day < app.day) return 'pending';
  if (app.result === 'invite') {
    if (day > app.day || minuteOfDay >= slots[source] + 60) return 'missed';
    return minuteOfDay < slots[source] ? 'invite' : 'open';
  }
  if (app.result === 'offer' && day > app.day + 2) return 'expired';
  return app.result;
}

function notice(state: SimState, source: Source): string {
  const app = state.career[source];
  switch (status(state, source)) {
    case 'pending': return 'Check mail on day ' + app!.day;
    case 'invite':
    case 'open': return 'Career Centre today · ' + hours[source];
    case 'ghost': return 'Ghosted · Send follow-up · 10 min';
    case 'rejected': return '“CV on file” · Try again';
    case 'failed': return 'Interview failed · Reapply';
    case 'missed': return 'No-show · Reapply';
    case 'expired': return 'Offer expired · Reapply';
    case 'offer': return 'Offer · Sign by day ' + (app!.day + 2);
    case 'vacant': return source === 'portal' ? 'Job portal · 20 min' : 'Cold email · 15 min';
  }
}

/** Stop a time skip at the same reminder a player working in real time would hear. */
export function nextInterviewReminder(state: SimState): number | null {
  if (state.brokenPhone) return null;
  for (const source of sources) {
    const minute = slots[source] - 60;
    if (status(state, source) === 'invite' && minute > state.minuteOfDay) return minute;
  }
  return null;
}

export function interviewReminder(state: SimState, before?: SimState): string | null {
  if (state.brokenPhone) return null;
  const upcoming = sources.filter(source => {
    const stage = status(state, source);
    if (stage !== 'invite' && stage !== 'open') return false;
    if (!before) return true;
    const reminder = slots[source] - 60;
    return state.minuteOfDay >= reminder && (before.day < state.day || before.minuteOfDay < reminder);
  });
  if (!upcoming.length) return null;
  return 'Interview today · Career Centre · ' + upcoming.map(source => hours[source]).join(' & ');
}

export function careerSummary(state: SimState): string {
  const { rank, employer, startDay, lessons } = state.career;
  const company = employer ? ' at ' + firms[employer][rank - 1].name : '';
  const current = roles[rank] + company + (startDay > state.day ? ' from day ' + startDay : '');
  if (rank === 2) return 'Goal reached · ' + current;
  const goal = lessons < 3 ? 'Study for ' + roles[rank + 1] + ' · ' + lessons + '/3' : 'Apply for ' + roles[rank + 1];
  const active = sources.find(source => ['offer', 'open', 'invite'].includes(status(state, source)));
  return current + ' → ' + (active ? notice(state, active) : goal);
}

function vacancy(state: SimState, source: Source): MenuOption {
  const { rank, lessons } = state.career;
  const stage = status(state, source);
  return {
    id: source, icon: source === 'portal' ? 'job' : 'mail',
    label: firms[source][rank].name + ' · ' + notice(state, source),
    disabled: lessons < 3 || ['invite', 'open', 'pending'].includes(stage),
  };
}

function hub(state: SimState): Menu {
  const { rank, lessons } = state.career;
  if (rank === 2) return { title: careerSummary(state) + '. Now you get to schedule the meetings.', options: [] };
  const wage = JOB.wageInrPerMin * nextMultiplier(state.career);
  return {
    title: 'Goal · Operations lead. Next · ' + roles[rank + 1] + ' · ₹' + wage * 60 + '/h',
    options: [
      { id: 'study', icon: 'study', label: 'Study · ' + lessons + '/3 lessons', disabled: lessons >= 3 },
      ...sources.map(source => vacancy(state, source)),
    ],
  };
}

function reception(state: SimState): Menu {
  const interviews = sources.filter(source => ['invite', 'open'].includes(status(state, source)));
  const tip = hygienePenalty(state) ? 'Freshen up before meeting HR.' : 'Bring your best spreadsheet story.';
  return {
    title: interviews.length ? 'Interview desk · ' + tip : 'No interviews today. Check your inbox on the phone.',
    options: interviews.map(source => ({
      id: source, icon: 'job', label: firms[source][state.career.rank].name + ' · ' + hours[source],
      disabled: status(state, source) !== 'open',
    })),
  };
}

export function careerMenu(state: SimState, page: string): Menu {
  const { rank, lessons } = state.career;
  if (page === 'interview') return reception(state);
  if (page === 'study') {
    if (rank === 2 || lessons === 3) return { title: 'Lessons complete. Check your phone for openings.', options: [] };
    return questionMenu(question(rank, lessons, false), false);
  }
  if (page === 'panel-portal' || page === 'panel-email') {
    const source = page === 'panel-portal' ? 'portal' : 'email';
    if (status(state, source) !== 'open') return { title: 'Interview window closed.', options: [] };
    return questionMenu(question(rank, lessons, true), true);
  }
  if (state.brokenPhone) return { title: 'Screen shattered. Raju Mobile can help.', options: [] };
  if (page === 'pitch') return {
    title: 'Cold email · Choose your opening · 15 min',
    options: [
      { id: 'sample', icon: 'mail', label: rank === 0 ? 'I built a returns dashboard. Demo attached.' : 'I made a shift plan for your weekend rush.' },
      { id: 'generic', icon: 'mail', label: 'Respected Sir/Madam, please do the needful.' },
    ],
  };
  if (page === 'sign-portal' || page === 'sign-email') {
    const source = page === 'sign-portal' ? 'portal' : 'email';
    if (status(state, source) !== 'offer') return { title: 'Offer unavailable.', options: [] };
    const company = firms[source][rank];
    const wage = JOB.wageInrPerMin * nextMultiplier(state.career) * 60;
    const hours = formatClock(company.startMinute) + '–' + formatClock(company.endMinute);
    return {
      title: company.name + ' · ' + roles[rank + 1] + ' · ₹' + wage + '/h · ' + hours + '. ' + company.culture,
      options: [{ id: 'accept', label: 'Start tomorrow · ' + company.duty, icon: 'job' }],
    };
  }
  return hub(state);
}

function quiz(state: SimState, source: Source | null, id: string): Result {
  const { rank, lessons } = state.career;
  const task = question(rank, lessons, !!source);
  const later = advanceMinutes(state, source ? 45 : 30);
  const correct = Number(id) === task.correct;
  if (!source) {
    const career = { ...later.career, lessons: lessons + Number(correct) };
    const message = career.lessons === 3 ? 'Course complete! Apply on your phone.' : 'Correct · ' + career.lessons + '/3 lessons done.';
    return { state: { ...later, career }, page: null, message: correct ? message : task.hint };
  }
  const presentable = hygienePenalty(state) <= (state.outfit === 'formal' ? 1 : 0);
  const result = correct && presentable ? 'offer' : 'failed';
  const career: Career = { ...later.career, [source]: { result, day: later.day } };
  const message = !correct ? task.hint : presentable ? 'Offer received! Sign on your phone within two days.' : 'HR noticed the smell. Freshen up and reapply.';
  return { state: { ...later, career }, page: null, message };
}

function submit(state: SimState, source: Source, sample: boolean, roll: () => number): Result {
  const follow = status(state, source) === 'ghost';
  const later = advanceMinutes(state, follow ? 10 : source === 'email' ? 15 : 20);
  const draw = roll();
  const chance = follow ? 0.8 : source === 'portal' ? 0.5 : sample ? 0.7 : 0.25;
  const attempts = state.career.attempts + 1;
  const result = attempts >= 3 || draw < chance ? 'invite' : draw > 0.85 || follow ? 'rejected' : 'ghost';
  const day = later.day + (result === 'ghost' ? 2 : 1);
  const career: Career = { ...later.career, attempts, [source]: { result, day: isSunday(day) ? day + 1 : day } };
  const message = follow ? 'Follow-up sent. Fingers crossed.' : source === 'email' ? 'Sent. Refreshing won’t make HR type faster.' : 'CV uploaded. Then retyped into 14 boxes.';
  return { state: { ...later, career }, page: null, message };
}

function accept(state: SimState, employer: Source): Result {
  const rank = state.career.rank === 0 ? 1 : 2;
  const career: Career = { ...initialCareer(), rank, employer, previousEmployer: state.career.employer, startDay: state.day + 1 };
  const message = rank === 2 ? 'Goal reached! Operations lead. Your first meeting could have been an email.' : 'New job tomorrow! Study leadership for your next switch.';
  return { state: { ...state, career }, page: null, message };
}

export function careerChoice(state: SimState, page: string, id: string, roll = Math.random): Result {
  if (state.incident || gameOver(state) || state.health <= 0) return { state, page: null };
  const option = careerMenu(state, page).options.find(item => item.id === id);
  if (!option || option.disabled) return { state, page: null };
  if (page === 'study') return quiz(state, null, id);
  if (page === 'interview') return { state, page: 'panel-' + id };
  if (page.startsWith('panel-')) return quiz(state, page === 'panel-email' ? 'email' : 'portal', id);
  if (page.startsWith('sign-')) return accept(state, page === 'sign-email' ? 'email' : 'portal');
  if (page === 'pitch') return submit(state, 'email', id === 'sample', roll);
  if (id === 'study') return { state, page: 'study' };
  const source = id === 'portal' ? 'portal' : 'email';
  if (status(state, source) === 'offer') return { state, page: 'sign-' + source };
  if (source === 'email' && status(state, source) !== 'ghost') return { state, page: 'pitch' };
  return submit(state, source, false, roll);
}
