import '../goals/goals.css';
import { dayOfYear, FESTIVALS, SEASONS, seasonOf, YEAR, type Festival } from '../../game/calendar.ts';
import { ACHIEVEMENTS, GROUPS, hasEarned, type Achievement, type GroupId } from '../../game/life/achievements.ts';
import { CHAPTERS, chapterOf, complete, following, isDone } from '../../game/life/chapters.ts';
import { claimable, rewardOf, STREAK, streakNow, thisWeeks, todays, worthOf, type BigTask, type Standing, type Task } from '../../game/life/dailies.ts';
import { questsOf } from '../../game/life/quests.ts';
import { festivalsSeen, plain, reached, wanted, wasAt, type Goal } from '../../game/life/quests/goal.ts';
import { numbers, WISHES } from '../../game/life/quests/ending.ts';
import { chapterName } from '../../game/life/quests/pages.ts';
import { stepNow } from '../../game/life/quests/firstDays.ts';
import type { SimState } from '../../game/types.ts';
import { button, el, icon, rupees } from '../dom.ts';
import { chapterPicture } from '../goals/pages.ts';
import type { AppContext, PhoneApp } from './app.ts';
import { PICTURES } from './calendar.ts';

const TABS = { story: ['q-trunk', 'Story'], today: ['q-board', 'Today'], medals: ['q-medal', 'Medals'], numbers: ['gym-book', 'Numbers'], year: ['fest-calendar', 'Year'] } as const;
type Tab = keyof typeof TABS;
const PAPERS = { smog: '#b98f4e', winter: '#7fa6c0', spring: '#7fae6d', summer: '#e0a23c', monsoon: '#5f9f98' } as const;

let tab: Tab = 'story';
let looked: string | null = null;

const note = (text: string): HTMLElement => el('p', 'goal-note', text);

function tabs({ refresh, state }: AppContext): HTMLElement {
  const news: Partial<Record<Tab, number>> = { today: claimable(state), medals: questsOf(state).fresh.length };
  return el('nav', 'goal-tabs', ...(Object.keys(TABS) as Tab[]).map(id => {
    const [picture, name] = TABS[id];
    const each = el('button', '', icon(picture, 'size-6'), news[id] ? `${name} ${news[id]}` : name);
    each.type = 'button';
    each.ariaPressed = String(id === tab);
    each.addEventListener('click', () => {
      tab = id;
      refresh();
    });
    return each;
  }));
}

// --- The story ---

/** A line of its own for each. How it is done stands only under the one he follows, and on the others while the mouse rests there. */
function item(state: SimState, goal: Goal, done: boolean, end?: string, explained = false): HTMLElement[] {
  const of = wanted(goal);
  return [el('span', 'goal-tick', done && '✓'), el('span', '', el('b', '', goal.text), explained && goal.how),
    el('span', 'goal-count', end ?? (of > 1 && !done ? `${plain(Math.min(of, goal.have(state)))} / ${plain(of)}` : ''))];
}

function goalRow({ state, run }: AppContext, goal: Goal, must: boolean): HTMLElement {
  if (isDone(state, goal.id)) return el('div', 'goal-item is-done', ...item(state, goal, true));
  const followed = following(state)?.id === goal.id;
  const row = el('button', `goal-item ${followed ? 'is-followed' : ''}`, ...item(state, goal, false, undefined, followed));
  if (must) row.children[1].append(el('strong', 'block', 'The chapter cannot end without this one'));
  row.type = 'button';
  row.ariaPressed = String(followed);
  row.title = followed ? 'You follow this one on the street' : `${goal.how}. Press to follow it`;
  row.addEventListener('click', () => run('quests:pin', goal.id));
  return row;
}

function wishes(state: SimState): HTMLElement[] {
  return [el('h2', 'goal-title', 'Whoever stays'), note('The story is told. These are only wishes.'),
    ...WISHES.map(wish => {
      const done = questsOf(state).wishes.includes(wish.id);
      return el('div', `goal-item ${done ? 'is-done' : ''}`, ...item(state, wish, done || reached(state, wish), undefined, !done));
    })];
}

function chapter(context: AppContext): HTMLElement[] {
  const { state, run, close } = context;
  const now = chapterOf(state);
  if (!now) return wishes(state);
  const { chapter: index, done } = questsOf(state);
  const left = Math.max(0, now.needs - done.length);
  const word = complete(state) ? 'Enough. The page turns when you have a quiet moment, one chapter a day.' : left ? `Any ${left} more will do${now.must ? ', with the marked one among them' : ''}. The lit one shows on the street; press another to follow it.` : 'Only the marked one is missing.';
  return [
    el('div', '', el('div', 'goal-note', chapterName(index)), el('h2', 'goal-title', now.title), note(now.about)),
    el('div', '', ...now.goals.map(goal => goalRow(context, goal, !!now.must?.includes(goal.id)))),
    note(word),
    button('Read the first page again', () => {
      close();
      run('quests:read', String(index));
    }),
  ];
}

function past({ state, run, close }: AppContext): HTMLElement[] {
  const read = CHAPTERS.slice(0, questsOf(state).chapter);
  if (!read.length) return [];
  return [el('h3', '', 'In the trunk'), el('div', 'goal-past', ...read.map(({ id, title }, i) => {
    const each = el('button', '', chapterPicture(state, id, 1), title);
    each.type = 'button';
    each.addEventListener('click', () => {
      close();
      run('quests:read', String(i));
    });
    return each;
  }))];
}

function firstSteps({ state, run }: AppContext): HTMLElement[] {
  const { newcomer, alone } = questsOf(state);
  const where = state.zone === 'room' || state.zone === 'corridor' ? 'home' as const : 'city' as const;
  if (!newcomer || alone || state.day > 3 || !stepNow({ state, where, scooter: { x: 0, y: 0 } })) return [];
  return [button('I will find my own way, thank you', () => run('quests:alone'))];
}

// --- The notice board ---

function task({ run }: AppContext, { task: each, have, done, claimed }: Standing<Task | BigTask>, gets: string): HTMLElement {
  const count = claimed ? 'Paid' : each.of > 1 ? `${plain(have)} / ${plain(each.of)}` : '';
  return el('div', `goal-item ${claimed ? 'is-done' : ''}`, icon(each.icon, 'size-5'), el('span', '', el('b', '', each.text), gets),
    done && !claimed ? button('Collect', () => run('quests:claim', each.id), { primary: true }) : el('span', 'goal-count', count));
}

function today(context: AppContext): HTMLElement[] {
  const { state } = context;
  const tasks = todays(state);
  const week = thisWeeks(state);
  if (!tasks.length) return [el('h2', 'goal-title', 'Nothing yet'), note('New papers go up on the notice board in the market every morning, from tomorrow on.')];
  const days = streakNow(state);
  return [el('h2', 'goal-title', 'On the board today'), el('div', '', ...tasks.map(each => task(context, each, rewardOf(each.task)))),
    note(days ? `${days} ${days === 1 ? 'day' : 'days'} in a row with at least one. The third pays ${rupees(STREAK[3])} extra, and every seventh ${rupees(STREAK[7])}.` : `One a day keeps a row going. The third day pays ${rupees(STREAK[3])} extra, and every seventh ${rupees(STREAK[7])}.`),
    ...week ? [el('h3', '', 'All week'), task(context, week, `${week.task.prize}. ${worthOf(week.task)}`)] : []];
}

// --- Medals ---

const hidden = (state: SimState, { secret, id }: Achievement): boolean => !!secret && !hasEarned(state, id);

function about(state: SimState): HTMLElement {
  const each = ACHIEVEMENTS.find(({ id }) => id === looked);
  if (!each) return el('div', 'goal-medal-about', 'Press one to read what is engraved on it.');
  if (hidden(state, each)) return el('div', 'goal-medal-about', el('b', 'block', 'Nobody will say'), 'There is only one way to find out, and it is not a good idea.');
  const earned = hasEarned(state, each.id);
  const of = wanted(each);
  return el('div', 'goal-medal-about', el('b', 'block', each.name), each.text, earned ? el('div', '', each.how) : of > 1 && el('div', '', `${plain(Math.min(of, each.have(state)))} of ${plain(of)}`));
}

function medal({ state, run, refresh }: AppContext, each: Achievement): HTMLElement {
  const earned = hasEarned(state, each.id);
  const fresh = questsOf(state).fresh.includes(each.id);
  const element = el('button', `goal-medal ${earned ? 'is-earned' : ''} ${fresh ? 'is-fresh' : ''}`, icon(hidden(state, each) ? 'q-secret' : each.icon, 'size-8'));
  element.type = 'button';
  element.ariaLabel = hidden(state, each) ? 'A secret' : `${each.name}${earned ? ', earned' : ''}`;
  element.ariaPressed = String(looked === each.id);
  element.addEventListener('click', () => {
    looked = each.id;
    if (fresh) run('quests:seen', each.id);
    refresh();
  });
  return element;
}

function medals(context: AppContext): HTMLElement[] {
  const { state, run } = context;
  const fresh = questsOf(state).fresh.length;
  return [
    el('div', 'flex items-end justify-between', el('h2', 'goal-title', `${questsOf(state).achievements.length} of ${ACHIEVEMENTS.length}`), fresh > 0 && button('All seen', () => run('quests:seen'))),
    ...(Object.keys(GROUPS) as GroupId[]).flatMap(group => [el('h3', '', GROUPS[group]), el('div', 'goal-medals', ...ACHIEVEMENTS.filter(each => each.group === group).map(each => medal(context, each)))]),
    about(state),
  ];
}

// --- Numbers, and the year ---

function records({ state }: AppContext): HTMLElement[] {
  const { records: best, gig, treats } = state.life;
  const rows = ([
    ['Best day with Zaldi', gig.best.day && `₹${plain(gig.best.day)}`], ['Happy customers in a row', gig.best.streak], ['Runs in one game', best.cricketBest], ['Kites cut in a row', best.kiteStreak],
    ['Water puffs in one go', best.golgappaBest], ['Best rush at the stall', best.rushBest], ['Fastest row of cones', best.slalomBest && `${best.slalomBest.toFixed(1)} s`], ['Different dishes', treats.tried.length], ['Most days in a row on the board', questsOf(state).streakBest],
  ] as const).filter(([, value]) => value);
  const list = (all: ReadonlyArray<readonly [string, string]>): HTMLElement => el('dl', 'goal-records', ...all.flatMap(([label, value]) => [el('dt', '', label), el('dd', '', value)]));
  return [el('h2', 'goal-title', 'So far'), list(numbers(state)), ...rows.length ? [el('h3', '', 'Personal bests'), list(rows.map(([label, value]) => [label, typeof value === 'number' ? plain(value) : String(value)]))] : []];
}

const inDays = (days: number): string => days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`;

function feast({ state }: AppContext, on: number, { id, name, tease }: Festival): HTMLElement {
  const been = wasAt(state, id);
  return el('div', 'goal-feast', icon(PICTURES[id], 'size-7'),
    el('span', '', el('b', 'block', name), been ? 'You were there' : tease), el('span', 'goal-count', been && '✓ ', inDays((on - dayOfYear(state.day) + YEAR) % YEAR)));
}

function year(context: AppContext): HTMLElement[] {
  const { state } = context;
  const now = seasonOf(state.day);
  return [
    el('h2', 'goal-title', now.name), note(`${festivalsSeen(state)} of ${Object.keys(FESTIVALS).length} festivals so far. Every one of them comes round again.`),
    ...SEASONS.map(({ id, name }) => {
      const all = Object.entries(FESTIVALS).filter(([day]) => seasonOf(Number(day)).id === id);
      const line = el('div', `goal-season ${id === now.id ? 'is-now' : ''}`, el('i'), el('div', '', el('b', 'text-[13px]', name), ...all.map(([day, each]) => feast(context, Number(day), each))));
      line.style.setProperty('--season', PAPERS[id]);
      return line;
    }),
  ];
}

const PAGES: Record<Tab, (context: AppContext) => HTMLElement[]> = { story: context => [...chapter(context), ...firstSteps(context), ...past(context)], today, medals, numbers: records, year };

export const goalsApp: PhoneApp = {
  id: 'goals', name: 'Goals', icon: 'q-trunk', color: '#a9c4cc',
  news: state => claimable(state) + questsOf(state).fresh.length > 0,
  render: context => el('div', '', tabs(context), el('div', 'goal-page', ...PAGES[tab](context))),
};
