import { FESTIVALS, SEASONS, seasonOf, weekday, yearOf, type FestivalId, type SeasonId } from '../../game/calendar.ts';
import { printOf } from '../../game/art/festivals/print.ts';
import { rupees } from '../../game/format.ts';
import { nameOf, type Photograph } from '../../game/life/festivals.ts';
import { tenancy } from '../../game/life/property.ts';
import { didOn, square, thisYear, type Square } from '../../game/life/yearbook.ts';
import { rentOwed } from '../../game/simulation.ts';
import type { SimState } from '../../game/types.ts';
import { el, heading, icon, row } from '../dom.ts';
import { sprite } from '../home/picture.ts';
import type { AppContext, PhoneApp } from './app.ts';

/** The free calendar from the sweet shop: two inks, Sundays in red, and a different paper for every season. */
const PAPERS: Record<SeasonId, string> = { smog: '#e6d5b4', winter: '#d3e0ea', spring: '#d5e6cd', summer: '#fbdc9a', monsoon: '#bfdcd8' };
export const PICTURES: Record<FestivalId, string> = {
  diwali: 'festival-lamp', gurpurab: 'fest-bread', lohri: 'fest-fire', holi: 'fest-colour', league: 'fest-cup', eid: 'fest-moon', rakhi: 'fest-thread', independence: 'fest-flag',
};
const KEEPSAKES: Record<string, readonly [icon: string, name: string, about: string]> = {
  steel: ['fest-steel', 'A steel spoon', 'Bought for luck. So far it has mostly been used for noodles'],
  cap: ['cap', 'The Lane No. 9 cap', 'One size. It is not my size'],
  cup: ['fest-cup', 'The Street Cup', 'It lives with me on odd weeks, and with Rohit’s mother on even ones'],
  lid: ['plate', 'The lid of the Street Cup', 'They have the rest. We have the part that shines'],
  thread: ['fest-thread', 'A red thread', 'She said a year. I have not taken it off since'],
  spool: ['spool', 'The winning spool', 'There is still a piece of somebody else’s kite in it'],
};
const NAMES = Object.fromEntries(Object.values(FESTIVALS).map(({ id, name }) => [id, name]));

let chosen: number | null = null;

const spoken = (names: readonly string[]): string => names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0] ?? '';

// --- The eight weeks ---

/** What a square means, for whoever hears the page instead of seeing it. */
function describe({ day, festival, birthdays, payday, rent, today }: Square): string {
  const marks = [festival?.name, ...birthdays.map(id => `${nameOf(id)}’s birthday`), payday && 'payday', rent && 'rent due'].filter(Boolean);
  return `${weekday(day)}, day ${day}${today ? ', today' : ''}${marks.length ? ': ' + marks.join(', ') : ''}`;
}

function mark({ festival, birthdays, payday, rent }: Square): HTMLElement | null {
  const picture = festival ? PICTURES[festival.id] : birthdays.length ? 'birthday' : rent ? 'key' : payday ? 'cash' : null;
  return picture ? icon(picture, festival ? 'size-6' : 'size-5') : null;
}

function cell(each: Square, picked: number, refresh: () => void): HTMLButtonElement {
  const { day, season, past, today } = each;
  const sunday = weekday(day) === 'Sun';
  const element = el('button', `relative grid h-10 cursor-pointer place-items-end rounded-md border-2 hover:brightness-105 focus-visible:outline-2 focus-visible:outline-ink ${day === picked ? 'border-ink' : 'border-transparent'}`,
    el('span', `absolute top-0.5 left-1 text-[11px] leading-none ${today ? 'rounded bg-ink px-1 py-0.5 font-bold text-paper' : sunday ? 'font-bold text-air' : 'text-ink'}`, String(day)),
    mark(each));
  element.type = 'button';
  element.style.background = past ? `color-mix(in srgb, ${PAPERS[season]} 45%, #fff8e7)` : PAPERS[season];
  element.ariaLabel = describe(each);
  element.ariaPressed = String(day === picked);
  element.addEventListener('click', () => {
    chosen = day;
    refresh();
  });
  return element;
}

function sheet({ state, refresh }: AppContext, picked: number): HTMLElement {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(name => el('span', `text-center text-[11px] font-bold ${name === 'Sun' ? 'text-air' : 'text-ink/75'}`, name));
  const seasons = SEASONS.map(({ id, name }) => {
    const swatch = el('span', 'size-3 rounded-sm border border-ink/40');
    swatch.style.background = PAPERS[id];
    return el('span', 'flex items-center gap-1', swatch, name.replace(' season', ''));
  });
  return el('div', 'grid gap-1.5 rounded-xl bg-paper p-2',
    el('div', 'grid grid-cols-7 gap-0.5', ...days, ...thisYear(state).map(each => cell(each, picked, refresh))),
    el('div', 'flex flex-wrap justify-between gap-x-2 text-[11px] text-ink/80', ...seasons));
}

// --- The day he has put his finger on ---

const inDays = (away: number): string => away === 0 ? 'Today' : away === 1 ? 'Tomorrow' : away === -1 ? 'Yesterday' : away > 0 ? `In ${away} days` : `${-away} days ago`;

function festivalLine(state: SimState, each: Square): string {
  const seen = didOn(state, each);
  if (!each.past) return each.festival!.tease;
  return seen ? 'You were there' : 'You missed it. It comes round every year';
}

function detail(state: SimState, picked: number): HTMLElement {
  const each = square(state, picked);
  const { festival, birthdays, payday, rent } = each;
  const rows = [
    festival && row(PICTURES[festival.id], festival.name, festivalLine(state, each)),
    ...birthdays.map(id => row('birthday', `${nameOf(id)}’s birthday`, 'A present counts for more today')),
    rent && row('key', tenancy(state).word, `${rupees(rentOwed(state))} to ${tenancy(state).payTo}`),
    payday && row('cash', 'Payday', 'Whatever you worked for this week'),
  ].filter((line): line is HTMLElement => !!line);
  return el('div', 'grid gap-1.5',
    heading(`${weekday(picked)}, day ${picked}`, el('span', 'normal-case', `${inDays(picked - state.day)} · ${seasonOf(picked).name}`)),
    ...(rows.length ? rows : [el('p', 'rounded-xl bg-white/60 px-2.5 py-2 text-xs text-ink/80', 'Nothing written here. Suspicious.')]));
}

// --- What is behind it ---

function photograph(state: SimState, shot: Photograph): HTMLElement {
  const { festival, year, note, with: friends, late } = shot;
  const names = spoken(friends.map(nameOf));
  const { name, draw } = printOf(state, shot);
  return el('figure', 'grid justify-items-center rounded-sm bg-white pt-2 pb-2.5 shadow-[0_1px_0_#0003]',
    sprite(name, draw, 2),
    el('figcaption', 'w-58 leading-snug',
      el('div', 'text-xs font-bold', `${NAMES[festival]}, year ${year}`),
      el('p', 'text-[11px] text-biro italic', note),
      names && el('p', 'text-[11px] text-ink/75', `With ${names}`),
      late && el('p', 'text-[11px] text-ink/75', 'From a plate that somebody kept')));
}

function album(state: SimState): HTMLElement[] {
  const { album: photos } = state.life.festivals;
  if (!photos.length) return [heading('Album'), el('p', 'rounded-xl bg-white/60 px-2.5 py-2 text-xs text-ink/80', 'Empty so far. Every festival leaves one photograph.')];
  return [heading('Album'), ...[...photos].reverse().map(shot => photograph(state, shot))];
}

function shelf({ life: { festivals: { keepsakes } } }: SimState): HTMLElement[] {
  const kept = keepsakes.filter(id => KEEPSAKES[id]).map(id => row(...KEEPSAKES[id]));
  return kept.length ? [heading('Kept'), ...kept] : [];
}

function render(context: AppContext): HTMLElement {
  const { state } = context;
  const shown = chosen && yearOf(chosen) === yearOf(state.day) ? chosen : state.day;
  return el('div', 'grid gap-1.5 p-2.5', sheet(context, shown), detail(state, shown), ...album(state), ...shelf(state));
}

export const calendarApp: PhoneApp = { id: 'calendar', name: 'Calendar', icon: 'fest-calendar', color: '#c8463a', render };
