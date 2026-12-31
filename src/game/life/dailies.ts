import { rupees } from '../format.ts';
import { bathed } from '../hygiene.ts';
import { isSunday } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { dayRoll, rainOn } from '../weather.ts';
import { applyEffects, type Effects } from './effects.ts';
import { patchQuests, questsOf, type Round } from './quests.ts';
import { unlocked } from './quests/arrivals.ts';
import { counts, kilometres, peopleMet, thingsFor, when, wholeDays } from './quests/goal.ts';
import { owns } from './flat.ts';
import type { SkillId } from './skills.ts';
import { stat, track } from './stats.ts';

type Kind = 'road' | 'work' | 'food' | 'people' | 'play' | 'home' | 'city';
type Count = (state: SimState) => number;

interface Paper {
  id: string;
  text: string;
  icon: string;
  of: number;
  have: Count;
  /** `have` already is about today, so that nothing from this morning has to be taken off. */
  today?: boolean;
  when?: (state: SimState) => boolean;
}
export interface Task extends Paper { kind: Kind; cash: number; skill: SkillId }
export interface BigTask extends Paper { prize: string; effects: Effects }

const working = (s: SimState): boolean => !isSunday(s.day) && s.career.company !== null;
const sunday = (s: SimState): boolean => isSunday(s.day);
const wet = (s: SimState): boolean => rainOn(s.day).length > 0;
const did = (...ids: Parameters<typeof counts>) => (s: SimState): boolean => counts(...ids)(s) > 0;
const onTime = when(s => s.arrivedAt !== null && s.arrivedAt <= 570);
const petted = (s: SimState): number => Object.values(s.life.city.pettedOn).filter(day => day === s.day).length;
const calls = (s: SimState): number => Number(s.life.social.calledOn === s.day);

export const TASKS: readonly Task[] = [
  // The road
  { id: 'two', kind: 'road', text: 'Deliver two orders', icon: 'gig-app', of: 2, have: counts('deliveries', 'rides'), cash: 40, skill: 'riding' },
  { id: 'four', kind: 'road', text: 'Deliver four orders', icon: 'gig-bag', of: 4, have: counts('deliveries', 'rides'), when: s => stat(s, 'deliveries') > 5, cash: 70, skill: 'riding' },
  { id: 'whole', kind: 'road', text: 'Deliver one order in perfect condition', icon: 'gig-star', of: 1, have: counts('perfectDeliveries'), when: did('deliveries'), cash: 50, skill: 'riding' },
  { id: 'wet', kind: 'road', text: 'Bring somebody dinner on a wet day', icon: 'rain', of: 1, have: counts('deliveries'), when: wet, cash: 60, skill: 'riding' },
  { id: 'taxi', kind: 'road', text: 'Bring one passenger home', icon: 'gig-ride', of: 1, have: counts('rides'), when: did('rides'), cash: 45, skill: 'charm' },
  { id: 'far', kind: 'road', text: 'Ride twelve kilometres', icon: 'helmet', of: 12, have: kilometres, cash: 40, skill: 'riding' },
  { id: 'slide', kind: 'road', text: 'Slide round five corners', icon: 'wheel', of: 5, have: counts('drifts'), when: did('drifts'), cash: 35, skill: 'riding' },
  { id: 'tip', kind: 'road', text: 'Collect ₹60 in tips', icon: 'gig-coin', of: 60, have: counts('tips'), when: did('tips'), cash: 45, skill: 'charm' },
  // Work
  { id: 'clock', kind: 'work', text: 'Be at your desk by 9:30', icon: 'snooze', of: 1, today: true, have: onTime, when: s => working(s) && s.career.company === 'base', cash: 35, skill: 'smarts' },
  { id: 'day', kind: 'work', text: 'Work four hours', icon: 'job', of: 240, today: true, have: s => s.workedToday, when: working, cash: 45, skill: 'smarts' },
  { id: 'tickets', kind: 'work', text: 'Close five tickets', icon: 'screen', of: 5, have: counts('tickets'), when: working, cash: 45, skill: 'smarts' },
  { id: 'lesson', kind: 'work', text: 'Finish a lesson', icon: 'study', of: 1, have: counts('lessons'), when: s => s.career.lessons < 3, cash: 45, skill: 'smarts' },
  { id: 'typing', kind: 'work', text: 'Finish one typing job', icon: 'screen', of: 1, have: counts('freelance'), when: s => owns(s, 'pc'), cash: 45, skill: 'smarts' },
  // Food
  { id: 'cook', kind: 'food', text: 'Cook two meals', icon: 'noodles', of: 2, have: counts('meals'), cash: 30, skill: 'cooking' },
  { id: 'tea', kind: 'food', text: 'Drink a tea at the stall', icon: 'tea', of: 1, have: counts('chaiDrunk'), cash: 20, skill: 'charm' },
  { id: 'street', kind: 'food', text: 'Eat two things from the street', icon: 'samosa', of: 2, have: counts('streetFood'), cash: 35, skill: 'cooking' },
  { id: 'puffs', kind: 'food', text: 'Eat eight water puffs', icon: 'gig-golgappa', of: 8, have: counts('golgappas'), when: s => s.day > 3, cash: 40, skill: 'charm' },
  { id: 'rush', kind: 'food', text: 'Survive one rush behind the tea counter', icon: 'stall-stove', of: 1, have: counts('rushes'), when: did('rushes'), cash: 50, skill: 'cooking' },
  { id: 'cups', kind: 'food', text: 'Sell twenty-five cups', icon: 'stall-cart', of: 25, have: counts('cupsSold'), when: s => s.life.stall.owned, cash: 60, skill: 'cooking' },
  // People
  { id: 'talk', kind: 'people', text: 'Talk with three people', icon: 'contacts', of: 3, have: counts('chats'), cash: 35, skill: 'charm' },
  { id: 'present', kind: 'people', text: 'Give somebody a present', icon: 'gift', of: 1, have: counts('gifts'), when: s => peopleMet(s) > 2, cash: 45, skill: 'charm' },
  { id: 'call', kind: 'people', text: 'Ring Mum', icon: 'soc-phone', of: 1, today: true, have: calls, cash: 25, skill: 'charm' },
  { id: 'stranger', kind: 'people', text: 'Meet somebody new', icon: 'heart', of: 1, have: peopleMet, when: s => peopleMet(s) < 9, cash: 45, skill: 'charm' },
  { id: 'lane', kind: 'people', text: 'Do something good for the lane', icon: 'key', of: 2, have: s => s.life.gali.respect, when: s => s.day > 2 && s.life.gali.respect < 90, cash: 40, skill: 'charm' },
  { id: 'pet', kind: 'people', text: 'Pet two animals', icon: 'paw', of: 2, today: true, have: petted, cash: 20, skill: 'charm' },
  // Play
  { id: 'cricket', kind: 'play', text: 'Play a match', icon: 'bat', of: 1, have: counts('cricketMatches'), when: s => !wet(s), cash: 35, skill: 'fitness' },
  { id: 'six', kind: 'play', text: 'Hit two sixes', icon: 'bat', of: 2, have: counts('sixes'), when: s => !wet(s) && stat(s, 'cricketMatches') > 1, cash: 55, skill: 'fitness' },
  { id: 'kite', kind: 'play', text: 'Cut two kites', icon: 'kite', of: 2, have: counts('kitesCut'), when: s => !wet(s) && s.life.terrace.open, cash: 50, skill: 'fitness' },
  { id: 'reps', kind: 'play', text: 'Do twenty clean repetitions', icon: 'gym', of: 20, have: counts('gymReps'), when: s => s.life.gym.lastVisit > 0, cash: 40, skill: 'fitness' },
  { id: 'song', kind: 'play', text: 'Play one song on the guitar', icon: 'guitar', of: 1, have: counts('songs'), when: s => owns(s, 'guitar'), cash: 30, skill: 'charm' },
  // Home
  { id: 'wash', kind: 'home', text: 'Have a proper wash', icon: 'shower', of: 1, have: counts('showers'), when: s => !bathed(s), cash: 20, skill: 'fitness' },
  { id: 'thing', kind: 'home', text: 'Unpack something for the room', icon: 'parcel', of: 1, have: thingsFor('room'), when: s => s.life.flat.boxes.length > 0 || s.life.flat.orders.some(({ day }) => day <= s.day), cash: 30, skill: 'cooking' },
  { id: 'send', kind: 'home', text: 'Send ₹200 home', icon: 'cash', of: 200, have: counts('sentHome'), when: s => s.balanceInr > 4000, cash: 30, skill: 'charm' },
  // The city
  { id: 'photo', kind: 'city', text: 'Take a photograph worth keeping', icon: 'snapshot', of: 1, have: counts('photos'), when: s => sunday(s) && unlocked(s, 'gallery') && stat(s, 'photos') > 0, cash: 45, skill: 'charm' },
  { id: 'event', kind: 'city', text: 'Stop for whatever is going on in the street', icon: 'eye', of: 1, have: counts('encounters'), cash: 40, skill: 'charm' },
  { id: 'trip', kind: 'city', text: 'Take the metro to somewhere else', icon: 'metro-card', of: 1, have: counts('trips'), when: sunday, cash: 65, skill: 'smarts' },
];

export const BIG_TASKS: readonly BigTask[] = [
  { id: 'w-orders', text: 'Deliver twenty orders this week', icon: 'gig-bag', of: 20, have: counts('deliveries', 'rides'), prize: 'The Golden Pin of Zaldi, West Zone', effects: { cash: 350, xp: { riding: 60 } } },
  { id: 'w-cook', text: 'Cook ten meals this week', icon: 'q-cooker', of: 10, have: counts('meals'), prize: 'A crate of mangoes from the fruit seller', effects: { groceries: 6, cash: 100, xp: { cooking: 60 } } },
  { id: 'w-people', text: 'Have fifteen good conversations', icon: 'contacts', of: 15, have: counts('chats'), prize: 'A jar of Sushma aunty’s lemon pickle, the good jar', effects: { cash: 150, groceries: 3, xp: { charm: 60 } } },
  { id: 'w-road', text: 'Ride eighty kilometres this week', icon: 'helmet', of: 80, have: kilometres, prize: 'A full tank, on Motor Works', effects: { cash: 250, xp: { riding: 60 } } },
  { id: 'w-play', text: 'Play four matches this week', icon: 'bat', of: 4, have: counts('cricketMatches'), prize: 'The match ball, signed by everybody who could find a pen', effects: { cash: 200, fun: 25, xp: { fitness: 60 } } },
  { id: 'w-work', text: 'Work five whole days', icon: 'job', of: 5, have: wholeDays, when: s => s.career.company !== null, prize: 'Employee of the week, with your name nearly right', effects: { cash: 250, xp: { smarts: 60 } } },
  { id: 'w-stall', text: 'Sell a hundred and fifty cups', icon: 'stall-tea', of: 150, have: counts('cupsSold'), when: s => s.life.stall.owned, prize: 'Raghu’s second-best ladle', effects: { cash: 300, xp: { cooking: 60 } } },
  { id: 'w-gifts', text: 'Give four presents', icon: 'gift', of: 4, have: counts('gifts'), prize: 'Four thank-you notes and one cake', effects: { cash: 150, fun: 20, groceries: 2, xp: { charm: 60 } } },
];

// --- Pinning them up ---

const SALT = 1410;
export const A_DAY = 3;
/** A photograph of every count on the board, so that only what happens from now on counts. */
const startOf = (state: SimState, papers: readonly Paper[]): Round['start'] =>
  Object.fromEntries(papers.map(({ id, have, today }) => [id, today ? 0 : have(state)]));

/** Three different kinds of thing, and nothing that hung there yesterday. */
export function deal(state: SimState): Task[] {
  const { daily } = questsOf(state);
  const left = TASKS.filter(({ id, when: may }) => !daily.ids.includes(id) && (may?.(state) ?? true))
    .map(task => ({ task, order: dayRoll(state.day, SALT + TASKS.indexOf(task)) }))
    .sort((a, b) => a.order - b.order).map(({ task }) => task);
  const kinds = new Set<Kind>();
  return left.filter(({ kind }) => !kinds.has(kind) && kinds.size < A_DAY && kinds.add(kind));
}

const weekOf = (day: number): number => Math.floor((day - 1) / 7) + 1;
/** The board opens on the second day. On the first he has enough to do. */
export const boardOpen = (state: SimState): boolean => state.day > 1 || !questsOf(state).newcomer;

function dealWeek(state: SimState): BigTask {
  const { weekly } = questsOf(state);
  const open = BIG_TASKS.filter(({ id, when: may }) => !weekly.ids.includes(id) && (may?.(state) ?? true));
  return open[Math.floor(dayRoll(weekOf(state.day), SALT - 1) * open.length)];
}

/** Puts up today’s papers, and on the first morning of a week the large one. */
export function refresh(state: SimState): SimState {
  if (!boardOpen(state)) return state;
  let next = state;
  const { daily, weekly } = questsOf(state);
  if (daily.day !== state.day) {
    const tasks = deal(state);
    next = patchQuests(next, { daily: { day: state.day, ids: tasks.map(({ id }) => id), start: startOf(state, tasks), ready: [], claimed: [] } });
  }
  if (weekly.day !== weekOf(state.day)) {
    const task = dealWeek(state);
    next = patchQuests(next, { weekly: { day: weekOf(state.day), ids: [task.id], start: startOf(state, [task]), ready: [], claimed: [] } });
  }
  return next;
}

// --- Doing them ---

export interface Standing<T extends Paper = Task> { task: T; have: number; done: boolean; claimed: boolean }

function standings<T extends Paper>(state: SimState, { ids, start, ready, claimed }: Round, all: readonly T[]): Standing<T>[] {
  return ids.flatMap(id => all.find(task => task.id === id) ?? []).map(task => {
    const have = Math.max(0, Math.min(task.of, Math.floor(task.have(state) - (start[task.id] ?? 0))));
    const paid = claimed.includes(task.id);
    const done = paid || ready.includes(task.id) || have >= task.of;
    return { task, have: done ? task.of : have, done, claimed: paid };
  });
}

export const todays = (state: SimState): Standing[] => questsOf(state).daily.day === state.day ? standings(state, questsOf(state).daily, TASKS) : [];
export const thisWeeks = (state: SimState): Standing<BigTask> | null =>
  questsOf(state).weekly.day === weekOf(state.day) ? standings(state, questsOf(state).weekly, BIG_TASKS)[0] ?? null : null;

export const claimable = (state: SimState): number =>
  todays(state).filter(({ done, claimed }) => done && !claimed).length + Number((each => !!each && each.done && !each.claimed)(thisWeeks(state)));

export const TASK_XP = 15;
/** Extra money after so many days in a row. The last of them comes round every week. */
export const STREAK = { 3: 60, 7: 150 } as const;
export const streakBonus = (days: number): number => days % 7 === 0 ? STREAK[7] : days % 7 === 3 ? STREAK[3] : 0;

/** Still counting if he did something yesterday or has today. */
export const streakNow = (state: SimState): number => {
  const { taskStreak, streakOn } = questsOf(state);
  return state.day - streakOn <= 1 ? taskStreak : 0;
};

export interface Claim { state: SimState; title: string; gets: string; bonus: number }

const taken = (round: Round, id: string): Round => ({ ...round, claimed: [...round.claimed, id] });

/** The first paper of a day keeps the row going, and some days in it are worth more. */
function pay(state: SimState, task: Task): Claim {
  const { daily, streakOn, streakBest, taskStreak } = questsOf(state);
  const first = streakOn !== daily.day;
  const days = !first ? taskStreak : daily.day - streakOn === 1 ? taskStreak + 1 : 1;
  const bonus = first ? streakBonus(days) : 0;
  const paid = applyEffects(track(state, 'tasksDone'), { cash: task.cash + bonus, fun: 3, xp: { [task.skill]: TASK_XP } });
  return {
    title: task.text, bonus, gets: rewardOf(task),
    state: patchQuests(paid, { daily: taken(daily, task.id), taskStreak: days, streakOn: daily.day, streakBest: Math.max(streakBest, days) }),
  };
}

function payWeek(state: SimState, task: BigTask): Claim {
  const paid = applyEffects(track(state, 'tasksDone'), task.effects);
  return { title: task.text, gets: `${task.prize}. ${worthOf(task)}`, bonus: 0, state: patchQuests(paid, { weekly: taken(questsOf(state).weekly, task.id) }) };
}

/** Takes a finished paper off the board and is paid for it. */
export function claim(state: SimState, id: string): Claim | null {
  const ready = <T extends Paper>(each: Standing<T> | null | undefined): each is Standing<T> => each?.task.id === id && each.done && !each.claimed;
  const [day, week] = [todays(state).find(({ task }) => task.id === id), thisWeeks(state)];
  return ready(day) ? pay(state, day.task) : ready(week) ? payWeek(state, week.task) : null;
}

/** Writes down what has just been finished. It stays finished, even when he sells the lamp again. */
export function finish(state: SimState): { state: SimState; now: Array<Task | BigTask> } {
  const { daily, weekly } = questsOf(state);
  const known = [...daily.ready, ...weekly.ready];
  const now = [...todays(state), ...[thisWeeks(state) ?? []].flat()]
    .filter(({ task, done, claimed }) => done && !claimed && !known.includes(task.id)).map(({ task }) => task);
  if (!now.length) return { state, now };
  const mark = (round: Round): Round => ({ ...round, ready: [...round.ready, ...now.map(({ id }) => id).filter(id => round.ids.includes(id))] });
  return { now, state: patchQuests(state, { daily: mark(daily), weekly: mark(weekly) }) };
}

/** What he finished and never fetched is sent to him when its paper comes down. Ask this before `refresh`. */
export function sendOn(state: SimState): { state: SimState; now: Claim[] } {
  const { daily, weekly } = questsOf(state);
  const due = <T extends Paper>({ ready, claimed }: Round, over: boolean, all: readonly T[]): T[] =>
    over ? all.filter(({ id }) => ready.includes(id) && !claimed.includes(id)) : [];
  const now: Claim[] = [];
  const book = (paid: Claim): void => {
    now.push(paid);
    state = paid.state;
  };
  for (const task of due(daily, daily.day !== state.day, TASKS)) book(pay(state, task));
  for (const task of due(weekly, weekly.day !== weekOf(state.day), BIG_TASKS)) book(payWeek(state, task));
  return { state, now };
}

/** What the large paper brings besides the honour, in numbers. */
export const worthOf = ({ effects: { cash = 0, xp = {} } }: Pick<BigTask, 'effects'>): string =>
  [rupees(cash), ...Object.entries(xp).map(([skill, points]) => `${points} ${skill}`)].join(' and ');
export const rewardOf = ({ cash, skill }: Pick<Task, 'cash' | 'skill'>): string => `${rupees(cash)} and ${TASK_XP} ${skill}`;
