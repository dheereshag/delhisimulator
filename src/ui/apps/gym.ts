import '../gym/gym.css';
import { HOUSE_IDS, type HouseId } from '../../game/life/gym.ts';
import { HOUSES, PLANS } from '../../game/life/gym/houses.ts';
import { canCall, canTransfer, mortgaged, REF_DAYS, REFUND_DAYS, TRANSFER } from '../../game/life/gym/leaving.ts';
import { daysLeft, freezeProblem, memberOf, objectProblem, standing } from '../../game/life/gym/membership.ts';
import { planDay, SESSION, setsToday, SPLIT_TASKS, STATIONS, type StationId } from '../../game/life/gym/training.ts';
import { formatClock } from '../../game/simulation.ts';
import type { SimState } from '../../game/types.ts';
import { el, rupees } from '../dom.ts';
import { hand } from '../gym/hand.ts';
import { press, standingLine, type Act } from '../gym/plans.ts';
import type { AppContext, PhoneApp } from './app.ts';

const PEN = '#26407f';
const RED = '#a8322b';
const SHOWN_DAYS = 14;
const WHERE: Record<HouseId, string> = {
  popular: 'Up the iron stairs, in the lane', fittown: 'Above the mobile shop', twentyfour: 'Ring road, north-east corner',
};

const printed = (text: string): HTMLElement => el('h3', 'book-printed', text);
const mine = (text: string, color = PEN, size = 3): HTMLElement => hand(text, { color, size, width: 258 });

const soreness = (sore: number): string | null => sore > 70 ? 'everything aches' : sore > 45 ? 'stairs hurt' : sore > 15 ? 'a bit stiff' : null;

function today({ state, run }: AppContext): HTMLElement {
  const due = planDay(state);
  const sets = setsToday(state);
  const { sore } = state.life.body;
  const ache = soreness(sore);
  const done = sets.map(id => STATIONS[id as StationId].name).join(', ');
  return el('section', '',
    printed(`Day ${state.day}`),
    mine(due ? due === 'rest' ? 'Rest. On purpose.' : `${due[0].toUpperCase()}${due.slice(1)} day` : sets.length ? 'Whatever was free' : 'No plan yet', PEN, 4),
    due && due !== 'rest' && mine(SPLIT_TASKS[due]),
    done ? mine(`Did: ${done}. ${sets.length >= SESSION ? 'Enough.' : ''}`) : null,
    ache && mine(ache, RED),
    press({ key: 'plan', label: due ? 'Tear the plan out' : 'Copy out a plan', note: due ? undefined : 'Push, pull, legs, rest', run: () => run('gym:plan', due ? 'off' : 'on') }));
}

/** Two weeks of squares: a cross for training, an empty ring for a day off after one. */
function fortnight({ day, life: { gym: { days } } }: SimState): HTMLElement {
  const squares = Array.from({ length: SHOWN_DAYS }, (_, i) => day - SHOWN_DAYS + 1 + i).map(date => {
    const kind = date < 1 ? 'is-none' : days.includes(date) ? 'is-trained' : days.includes(date - 1) && date <= day ? 'is-rest' : '';
    const square = el('i', `book-day ${kind} ${date === day ? 'is-today' : ''}`);
    square.title = date < 1 ? '' : `Day ${date}: ${days.includes(date) ? 'trained' : 'rested'}`;
    return square;
  });
  const count = days.filter(date => date > day - SHOWN_DAYS).length;
  const row = el('div', 'book-days', ...squares);
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', `Trained on ${count} of the last ${SHOWN_DAYS} days`);
  return el('section', '', printed('Last two weeks'), row, el('p', 'book-note', 'A day off after a day on makes the next one worth more.'));
}

function bests({ life: { gym: { records } } }: SimState): HTMLElement {
  const rows = Object.entries(records).sort(([, a], [, b]) => b.day - a.day);
  return el('section', '', printed('Best so far'),
    ...(rows.length ? rows.map(([id, { load, reps, day }]) => {
      const { name, unit, count } = STATIONS[id as StationId];
      return el('div', 'book-best', mine(`${name} ${unit(load)}`), el('span', '', `${count(reps)}, day ${day}`));
    }) : [mine('Nothing here yet. Light and straight first.')]));
}

// --- Cards taped to the page ---

function cardActs({ state, run, close }: AppContext, house: HouseId): Act[] {
  const how = standing(state, house);
  const { price, days } = HOUSES[house].freeze;
  if (how === 'frozen') return [{ key: `thaw:${house}`, label: 'Thaw', run: () => run('gym:thaw', house) }];
  const acts: Act[] = [];
  const day = memberOf(state, house)!.plan === 'day';
  if (!day) acts.push({ key: `freeze:${house}`, label: `Freeze ${days} days · ${price ? rupees(price) : 'free'}`, note: freezeProblem(state, house) ?? undefined, disabled: !!freezeProblem(state, house), run: () => run('gym:freeze', house) });
  if (memberOf(state, house)!.renews) acts.push({ key: `object:${house}`, label: 'Object to the renewal', note: objectProblem(state, house) ?? undefined, disabled: !!objectProblem(state, house), run: () => run('gym:object', house) });
  if (canTransfer(state, house)) acts.push({ key: `transfer:${house}`, label: `Give the days to Rohit · ${rupees(TRANSFER)}`, run: () => run('gym:transfer', house) });
  if (mortgaged(state, house)) acts.push({ key: `bank:${house}`, label: 'Leave', note: 'The bank paid for this year. Pay the bank off first', disabled: true, run: () => {} });
  if (canCall(state, house)) acts.push({ key: `call:${house}`, label: 'Call Member Happiness, to leave', run: () => {
    close();
    run('gym:call', house);
  } });
  return acts;
}

function card(context: AppContext, house: HouseId): HTMLElement {
  const { state } = context;
  const { plan, renews } = memberOf(state, house)!;
  return el('div', `book-card is-${house}`,
    el('b', '', HOUSES[house].name), el('span', '', `${PLANS[plan].label}. ${standingLine(state, house)}`),
    renews && el('span', '', `Renews itself in ${daysLeft(state, house)} days`),
    el('div', 'gym-acts', ...cardActs(context, house).map(act => press(act))));
}

function memberships(context: AppContext): HTMLElement {
  const { state } = context;
  const { leaving } = state.life.gym;
  const held = HOUSE_IDS.filter(house => standing(state, house) !== 'none');
  const others = HOUSE_IDS.filter(house => !held.includes(house));
  return el('section', '', printed('Cards'),
    ...held.map(house => card(context, house)),
    leaving && el('p', 'book-note', leaving.refundOn ? `Leaving TwentyFour: ${rupees(leaving.amount)} is due on day ${leaving.refundOn}. They said ${REFUND_DAYS} days.` : `Leaving TwentyFour: take ${leaving.ref} to the desk, 11 to 4, Monday to Friday, by day ${leaving.day + REF_DAYS}.`),
    ...others.map(house => el('div', 'book-place', el('b', '', HOUSES[house].name), el('span', '', `${WHERE[house]} · ${hoursOf(house)} · ${rupees(HOUSES[house].prices.day)} a day`))));
}

const hoursOf = (house: HouseId): string => HOUSES[house].hours?.map(([from, to]) => `${formatClock(from)} to ${formatClock(to)}`).join(', ') ?? 'always open';

/** Something is running out, or something is waiting for him to come in. */
const badge = (state: SimState): number =>
  HOUSE_IDS.filter(house => standing(state, house) === 'member' && memberOf(state, house)!.plan !== 'day' && daysLeft(state, house) === 1).length + Number(!!state.life.gym.leaving && !state.life.gym.leaving.refundOn);

/** His training notebook. The lines came with it, and the rest is his own handwriting. */
export const gymApp: PhoneApp = {
  id: 'gym', name: 'Training', icon: 'gym', color: '#a8322b', badge,
  render: context => el('div', 'gym-book', today(context), fortnight(context.state), bests(context.state), memberships(context)),
};
