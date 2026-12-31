import { careerPayMultiplier, roleName } from '../../../game/career.ts';
import { COMPANIES, companyFor, employed } from '../../../game/companies.ts';
import { JOB } from '../../../game/config.ts';
import { canCall, dayPay, dueBy, EXCUSES, liftHolder, type ExcuseId } from '../../../game/life/office/attendance.ts';
import { decides, spiritWords } from '../../../game/life/office/duties.ts';
import { bossOf } from '../../../game/life/office/mood.ts';
import { nameOf } from '../../../game/life/office/people.ts';
import { labelOf, openMarks, planTargets, standing } from '../../../game/life/office/standing.ts';
import { todayOf, type Mark } from '../../../game/life/office/state.ts';
import { formatClock } from '../../../game/simulation.ts';
import type { SimState } from '../../../game/types.ts';
import { el, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { ink, press, section, typed } from './parts.ts';

const INKED: Record<number, string> = { 0: 'Nothing to add.', 1: 'We should talk.', 2: 'He has the letter. He has read it twice.', 3: 'Let him do it. I think he can.', 4: 'Ask Nandini for the room.' };
const LAST = 3;

/** The number, once, with what made it. */
function score(state: SimState): HTMLElement {
  const { points, name } = standing(state);
  const reasons = openMarks(state).slice(0, LAST).map((mark) => el('li', '', `${labelOf(mark)}, day ${mark.day}`));
  return el('div', 'file-score',
    el('strong', '', String(Math.round(points))),
    el('div', '', el('b', '', name), reasons.length ? el('ul', '', ...reasons) : el('p', '', 'No open marks. The page is so white it reflects.')));
}

function plan(state: SimState): Node[] {
  const { plan: open } = state.life.office;
  if (!open) return [];
  return [section(`Improvement plan, until day ${open.until}`), ...planTargets(open).map(({ label, done }) => el('div', 'file-task', el('i', done ? 'is-done' : ''), label))];
}

const entry = (mark: Mark): HTMLElement => el('div', `file-entry ${mark.left ? '' : 'is-settled'}`,
  el('span', '', `Day ${mark.day}`), el('span', '', labelOf(mark)), el('b', '', mark.left ? String(mark.left) : ''), !mark.left && el('em', '', 'Settled'));

function entries(state: SimState): Node[] {
  const { marks, credits } = state.life.office;
  const good = credits.slice(0, 4).map((one) => el('div', 'file-entry is-credit', el('span', '', `Day ${one.day}`), el('span', '', labelOf(one)), el('b', '', `−${one.points}`)));
  return [
    ...(marks.length ? [section('Entries'), ...[...marks].reverse().slice(0, 8).map(entry)] : []),
    ...(good.length ? [section('Taken off'), ...good] : []),
  ];
}

/** While he is not there yet: things that can be done from the traffic. */
function morning({ state, run }: AppContext): Node[] {
  const friend = liftHolder(state);
  const call = canCall(state);
  if (!friend && !call) return [];
  return [
    section(`Expected by ${formatClock(dueBy(state))}`),
    ...(call ? [
      el('p', 'file-note', 'Late counts less when they know. They may ring somebody to check the story.'),
      el('div', 'file-buttons', ...Object.entries(EXCUSES).map(([id, { label, true: holds }]) =>
        press(label, id === 'alarm' ? 'True. Counts half' : holds(state) ? 'True. Hardly counts' : 'Not true. Hardly counts, if nobody checks', () => run('office:call', id as ExcuseId)))),
    ] : []),
    ...(friend ? [el('div', 'file-buttons', press(`Ask ${nameOf(friend)} to hold the lift`, '8 more minutes, once a week', () => run('office:lift')))] : []),
  ];
}

function slip(state: SimState): Node[] {
  const { startMinute, endMinute, name } = companyFor(state);
  const { pension } = state.life.office;
  const { tickets, promised } = todayOf(state);
  return [
    section('Pay slip'),
    typed('An hour', rupees(Math.round(JOB.wageInrPerMin * 60 * careerPayMultiplier(state)))),
    typed('A normal day', rupees(dayPay(state))),
    typed('So far this week, paid on Saturday', rupees(state.monthPay)),
    typed('Pension savings, both halves', rupees(pension)),
    section(name),
    typed('Monday to Saturday', `${formatClock(startMinute)} to ${formatClock(endMinute)}`),
    typed('Tickets today', promised ? `${tickets} of ${promised} promised` : String(tickets)),
    ...(decides(state) && state.career.path === 'lead' ? [el('p', 'file-note', `The team: ${spiritWords(state).toLowerCase()}.`)] : []),
  ];
}

const RECORD = { clean: 'Left with a clean sheet', rough: 'Left from one day to the next. They will be asked about it', dismissed: 'The plan did not work out. They will be asked about it' } as const;

/** What is left in the folder when nobody pays for the paper. */
function between(state: SimState): Node[] {
  const { rank, path, past, record } = state.career;
  const since = state.life.office.spell?.since;
  return [
    el('header', 'file-name', el('b', '', state.life.body.name), `${roleName(rank, path)}, between jobs`),
    el('p', 'file-note', 'The last company kept the paper. The paper clip is yours. So is the rung you reached.'),
    ...(since === undefined ? [] : [typed('Free since', `day ${since}`)]), typed('Rent is due', `day ${state.rentDueDay}`),
    ...(past.length ? [section('Has worked at'), ...past.map((id) => typed(COMPANIES[id].name, '')), el('p', 'file-note', RECORD[record] + '.')] : []),
  ];
}

export function filePage(context: AppContext): Node[] {
  const { state } = context;
  const { rank, path } = state.career;
  if (!employed(state)) return between(state);
  const { stage, next, due } = standing(state);
  return [
    el('header', 'file-name', el('b', '', state.life.body.name), `${roleName(rank, path)}, ${companyFor(state).name}`),
    score(state), el('p', 'file-note', next), ink(`${due ? 'I read these on Saturdays.' : INKED[stage]} ${bossOf(state).name.replace(/^(Mr\.|Ms\.|Dr\.) /, '')[0]}.`),
    ...morning(context), ...plan(state), ...entries(state), ...slip(state),
  ];
}
