import { dayOfYear, FESTIVALS, festivalOn, nextFestival, seasonOf, WEEKDAYS, YEAR, yearOf, type SeasonId } from '../../game/calendar.ts';
import { SEASON_LINES } from '../../game/forecast.ts';
import { propertyOf, tenancy } from '../../game/life/property.ts';
import { rentOwed } from '../../game/simulation.ts';
import { el, rupees } from '../dom.ts';
import type { Build } from './sheet.ts';

const SEASON_COLORS: Record<SeasonId, string> = { smog: '#dcc39a', winter: '#c3d3de', spring: '#d3e2a8', summer: '#f6c778', monsoon: '#9fcbc2' };

/** One square of the year. Weeks start on Monday, because rent does. */
function square(day: number, today: number): HTMLElement {
  const festival = festivalOn(day);
  const past = dayOfYear(day) < dayOfYear(today);
  const box = el('td', [day === today && 'is-today', past && 'is-past', festival && 'is-festival'].filter(Boolean).join(' '), String(dayOfYear(day)));
  box.style.background = SEASON_COLORS[seasonOf(day).id];
  if (festival) box.title = festival.name;
  return box;
}

function year(today: number): HTMLElement {
  const first = (yearOf(today) - 1) * YEAR + 1;
  const weeks = Array.from({ length: YEAR / 7 }, (_, week) => {
    const festival = Object.entries(FESTIVALS)[week][1];
    return el('tr', '', ...Array.from({ length: 7 }, (_, i) => square(first + week * 7 + i, today)), el('th', '', festival.name));
  });
  return el('table', 'year', el('thead', '', el('tr', '', ...[1, 2, 3, 4, 5, 6, 0].map(i => el('th', '', WEEKDAYS[i])))), el('tbody', '', ...weeks));
}

const inDays = (days: number): string => days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;

/** The one with the cow. He has ringed the days himself. */
export const almanac: Build = context => ({
  label: 'Calendar', look: 'almanac', out: 'Step back',
  render: () => {
    const state = context.state();
    const { day, rentDueDay } = state;
    const season = seasonOf(day);
    const today = festivalOn(day);
    const next = nextFestival(day);
    return [
      el('header', '', el('h2', '', season.name), el('p', '', SEASON_LINES[season.id])),
      year(day),
      el('p', 'year-note', today ? `Today: ${today.name}. ${today.tease}.` : `${next.festival.name} ${inDays(next.inDays)}. ${next.festival.tease}.`),
      el('p', 'year-note', day > rentDueDay ? `${tenancy(state).word} is late: ${rupees(rentOwed(state))}. ${propertyOf(state).home === 'room' ? 'She knows. You know.' : 'Everybody knows.'}` : `${tenancy(state).word}, ${rupees(rentOwed(state))}, ${inDays(rentDueDay - day)}.`),
    ];
  },
});
