import { farOff, openings, WINDOW, windowOpen, type Opening } from '../../../game/life/papers/form.ts';
import { weekday } from '../../../game/calendar.ts';
import { formatClock } from '../../../game/simulation.ts';
import { el } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { act, note, plain, title, whileShown } from './kit.ts';

const FIRST = 570;
const HALF_HOURS = Array.from({ length: 13 }, (_, i) => FIRST + i * 30);
const LOOKS_LIKE = 7.4;

interface Watching { on: number; all: Opening[]; days: number[]; time: number }
let watching: Watching | null = null;

export const isWatching = (): boolean => watching !== null;
export const stopWatching = (): void => { watching = null; };

const cellKey = (day: number, minute: number): string => `slot:${day}:${minute}`;

function grid({ days }: Watching, take: (day: number, minute: number) => void): { root: HTMLElement; cells: Map<string, HTMLButtonElement> } {
  const cells = new Map<string, HTMLButtonElement>();
  const root = el('div', 'slots-days', el('span', ''), ...days.map(day => el('span', '', `${weekday(day).slice(0, 3)} ${day}`)));
  root.style.setProperty('--days', String(days.length));
  for (const minute of HALF_HOURS) {
    root.append(el('span', '', formatClock(minute).replace(/ [AP]M/, '')));
    for (const day of days) {
      const cell = plain(cellKey(day, minute), '', () => take(day, minute));
      cell.disabled = true;
      cell.setAttribute('aria-label', `Day ${day}, ${formatClock(minute)}`);
      cells.set(cellKey(day, minute), cell);
      root.append(cell);
    }
  }
  return { root, cells };
}

/** Seven squares turn green, each for about a second. One button takes whichever is green, for people without a mouse. */
function board(now: Watching, { run, refresh }: AppContext): HTMLElement {
  const take = (day: number, minute: number): void => {
    watching = null;
    run('papers:book', `${day}|${minute}`);
    run('papers:try');
    refresh();
  };
  const { root, cells } = grid(now, take);
  const open = (): Opening | undefined => now.all.find(({ at, stays }) => now.time >= at && now.time < at + stays);
  const grab = plain('slot:grab', 'Take the green one', () => {
    const one = open();
    if (one) return take(one.day, one.minute);
    say.textContent = 'Nothing there. Somebody in this city was faster, and somebody else was faster than him.';
  }, 'slots-take');
  const say = el('p', 'slots-say', 'Somewhere in this city four hundred people have a finger on the same button.');
  say.setAttribute('role', 'status');
  const show = (): void => {
    for (const { day, minute, at, stays } of now.all) {
      const cell = cells.get(cellKey(day, minute))!;
      const lit = now.time >= at && now.time < at + stays;
      cell.disabled = !lit;
      cell.classList.toggle('is-open', lit);
      cell.classList.toggle('is-gone', !lit && now.time >= at + stays);
    }
    // Never really disabled, because it would lose the finger that waits on it.
    grab.setAttribute('aria-disabled', String(!open()));
  };
  whileShown(root, dt => {
    now.time += dt;
    show();
    if (now.time < LOOKS_LIKE || watching !== now) return;
    watching = null;
    run('papers:try');
    refresh();
  });
  queueMicrotask(() => grab.focus({ preventScroll: true }));
  return el('div', 'slots', root, grab, say);
}

function elsewhere(day: number): HTMLElement {
  return el('ul', 'slots-far', ...farOff(day).map(({ town, km, note: words }) => el('li', '', el('b', '', town), `${km.toLocaleString('en-US')} km`, el('small', '', `Free tomorrow. ${words}.`))));
}

export function appointments(context: AppContext, again: boolean): HTMLElement {
  const { state, refresh } = context;
  const { day, minuteOfDay } = state;
  if (watching?.on !== day) watching = null;
  if (watching) return el('section', '', title('Delhi, now'), board(watching, context));
  const open = windowOpen(minuteOfDay);
  const start = (): void => {
    const all = openings(state);
    watching = { on: day, all, days: [...new Set(all.map(one => one.day))].sort((a, b) => a - b), time: 0 };
    refresh();
  };
  return el('section', '',
    title(again ? 'Another appointment' : 'Get an appointment'),
    note(open ? 'The machine is giving them out. Each one is there for about a second.' : `Delhi has none. New ones fall out of the machine from ${formatClock(WINDOW.from)} to ${formatClock(WINDOW.to)}, every day.`),
    act({ key: 'slots:look', label: 'Look at the board', note: open ? `${WINDOW.minutes} min a look` : `From ${formatClock(WINDOW.from)}`, main: open, disabled: !open, run: start }),
    title('Free elsewhere'), elsewhere(day));
}
