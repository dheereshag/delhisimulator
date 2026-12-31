import type { SimState } from '../types.ts';
import { figureOf, LONG_WALK, type Body, type DayLog, type Portrait } from './body.ts';

/** What the Health app makes of the week. It has no scales in it on purpose. */
export type Entry = Body['week'][number];

/** The last seven days with today at the end. */
export function weekOf({ day, life: { body } }: SimState): Entry[] {
  return [...body.week, { ...body.today, day }].slice(-7);
}

/** How he looked, oldest first, and how he looks now. */
export function pictures(state: SimState): Portrait[] {
  const { album } = state.life.body;
  const { build, look } = figureOf(state);
  const now = { day: state.day, build, look };
  const last = album.at(-1);
  if (!last) return [now];
  return last.build === build && JSON.stringify(last.look) === JSON.stringify(look) ? album : [...album, now];
}

// --- Plain advice ---

type Facts = Record<'rich' | 'protein' | 'meals' | 'lift' | 'cardio' | 'steps' | 'slept' | 'sore', number>;

const FULL_DAYS = 2;

function factsOf({ life: { body: { week, sore } } }: SimState): Facts {
  const mean = (of: keyof DayLog): number => week.reduce((sum, entry) => sum + entry[of], 0) / week.length;
  return {
    rich: mean('rich'), protein: mean('protein'), meals: mean('meals'), lift: mean('lift'), cardio: mean('cardio'),
    steps: mean('steps'), slept: mean('slept'), sore,
  };
}

/** The most urgent first. Nobody reads more than two. */
const ADVICE: readonly (readonly [when: (facts: Facts) => boolean, text: string])[] = [
  [({ sore }) => sore > 70, 'Everything aches. That is the training working, but it only works in bed. Take two days off.'],
  [({ slept }) => slept < 360, 'Less than six hours of sleep a night. Bodies are built in bed. So are moods.'],
  [({ meals }) => meals < 1, 'Meals are going missing. That makes a man hungry, not healthy. Eat something proper every day.'],
  [({ rich, steps, lift, cardio }) => rich > 1 + Math.min(2, steps / LONG_WALK) + lift + 2 * cardio, 'One fried thing a day passes through without leaving a note. This week they came in groups.'],
  [({ lift, protein }) => lift > 0.25 && protein < 1, 'You are lifting, and feeding it plain rice. Eggs or lentils twice a day would help.'],
  [({ steps, cardio }) => steps < LONG_WALK * 0.4 && cardio < 0.25, 'Not much walking this week. Down the market road and back is a good start, and the pigeons are free.'],
];
const EARLY = 'Nothing to report yet. Eat, walk and sleep for two days, then look again.';
const FINE = 'Nothing to fix. Carry on, and try not to become boring about it.';

export function advice(state: SimState): string[] {
  if (state.life.body.week.length < FULL_DAYS) return [EARLY];
  const facts = factsOf(state);
  const found = ADVICE.filter(([when]) => when(facts)).map(([, text]) => text).slice(0, 2);
  return found.length ? found : [FINE];
}

// --- Seven days of rest and movement in the right order ---

const RESTED = 420;
const STROLL = 6000;
const DAWN = 6 * 60;
/** Done or not, by what the day was like and how many minutes he slept in the night after it. */
interface Task { label: string; task: string; done: (today: DayLog, tonight: number) => boolean }

export type TaskId = 'rest' | 'walk' | 'sweat';
const TASKS: Record<TaskId, Task> = {
  rest: { label: 'Rest', task: 'No training, then seven hours of sleep.', done: ({ effort }, tonight) => effort < 0.4 && tonight >= RESTED },
  walk: { label: 'Walk', task: 'Six thousand steps, at any speed.', done: ({ steps }) => steps >= STROLL },
  sweat: { label: 'Sweat', task: 'A match, or an hour of training.', done: ({ lift, cardio }) => lift + cardio >= 0.45 },
};

export const PLAN: readonly TaskId[] = ['rest', 'walk', 'sweat', 'rest', 'walk', 'sweat', 'rest'];
/** Days that have to be kept for the week to count. Life happens on the others. */
export const ENOUGH = 5;
const GAIN = 5;

export type DayMark = 'kept' | 'missed' | 'today' | 'ahead';
export interface PlanDay { day: number; label: string; task: string; mark: DayMark }

/** The plan with what has become of each day, or as it would run from today when he is not on it. */
export function planOf(state: SimState): PlanDay[] {
  const { body } = state.life;
  const start = body.plan || state.day;
  return PLAN.map((id, i) => {
    const day = start + i;
    const { label, task, done } = TASKS[id];
    const entry = body.week.find(entry => entry.day === day);
    const tonight = day + 1 === state.day ? body.today : body.week.find(entry => entry.day === day + 1);
    const mark = day === state.day ? 'today' : day > state.day ? 'ahead' : entry && done(entry, tonight?.slept ?? 0) ? 'kept' : 'missed';
    return { day, label, task, mark };
  });
}

const REMINDERS: Record<TaskId, (today: DayLog) => string> = {
  rest: () => 'No training, early night',
  walk: ({ steps }) => `${Math.min(steps, STROLL).toLocaleString('en-US')} of ${STROLL.toLocaleString('en-US')} steps`,
  sweat: () => 'A match or a workout',
};

/** One line for the objectives, or null when today is not on a plan. */
export function reminder(state: SimState): { title: string; detail: string; done: boolean } | null {
  const { plan, today } = state.life.body;
  const id = plan ? PLAN[state.day - plan] : undefined;
  return id ? { title: `${TASKS[id].label} day`, detail: REMINDERS[id](today), done: keptToday(state) } : null;
}

/** Whether today is already safe. Rest is only known the next morning. */
function keptToday(state: SimState): boolean {
  const id = PLAN[state.day - state.life.body.plan];
  return !!state.life.body.plan && id !== undefined && id !== 'rest' && TASKS[id].done(state.life.body.today, 0);
}

const withPlan = (state: SimState, plan: number): SimState =>
  ({ ...state, life: { ...state.life, body: { ...state.life.body, plan } } });

export const startPlan = (state: SimState): SimState => withPlan(state, state.day);
export const stopPlan = (state: SimState): SimState => withPlan(state, 0);

/** The plan ends when he gets up after its last night, or by six if he never went to bed. */
const planOver = ({ day, minuteOfDay, life: { body } }: SimState): boolean =>
  !!body.plan && (day > body.plan + PLAN.length || (day === body.plan + PLAN.length && minuteOfDay >= DAWN));

/** Closes the week once all its nights are over, and says how many days he kept. */
export function settlePlan(state: SimState): { state: SimState; kept: number | null } {
  const { stamina } = state.life.body;
  if (!planOver(state)) return { state, kept: null };
  const kept = planOf(state).filter(({ mark }) => mark === 'kept').length;
  const over = stopPlan(state);
  if (kept < ENOUGH) return { state: over, kept };
  const body = { ...over.life.body, stamina: Math.min(95, stamina + GAIN), sore: 0 };
  return { state: { ...over, life: { ...over.life, body } }, kept };
}
