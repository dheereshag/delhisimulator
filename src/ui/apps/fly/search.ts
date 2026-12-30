import { ALLOWANCE, billFor, buyProblem, checksFor, companyTrip, EXTRA_IDS, EXTRAS, fareFor, FARES, FURTHEST, included, LENGTHS, nextSale, priceTag, saleOn, uncovered, watched, type Bill, type ExtraId, type Wish } from '../../../game/life/flights/fares.ts';
import { flightsOf } from '../../../game/life/flights/state.ts';
import { COUNTRIES, visaStatus, type Country } from '../../../game/life/papers.ts';
import type { SimState } from '../../../game/types.ts';
import { orderOf } from '../../../game/systems/airport/orders.ts';
import { el, icon, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { keyed, plain } from '../papers/kit.ts';
import { dayName, longDay, PLACES, poster, press } from './kit.ts';

const EARLIEST = 2;
/** A look every so many seconds, for as long as he stares at one price. */
const STARE = 6000;

interface Draft { country: Country | null; from: number; days: number; extras: Set<ExtraId>; points: boolean; seat: Wish['seat']; box: ExtraId | null; staring: number }
const draft: Draft = { country: null, from: 0, days: 4, extras: new Set(), points: false, seat: 'window', box: null, staring: 0 };

const wishOf = (country: Country): Wish => ({ ...draft, country, extras: [...draft.extras] });

/** Boxes that he has not asked for tick themselves whenever the page has a reason to change. */
function helpful(): void {
  const pushy = EXTRA_IDS.filter(id => 'pushy' in EXTRAS[id] && !draft.extras.has(id));
  const id = pushy[(draft.from + draft.days) % Math.max(1, pushy.length)];
  if (!id) return;
  draft.extras.add(id);
  draft.box = id;
}

/** The first morning on which nobody at work would miss him, or else one in a week. */
function firstDay(state: SimState): number {
  for (let day = state.day + EARLIEST; day < state.day + FURTHEST; day++) if (!uncovered(state, day, draft.days).length) return day;
  return state.day + 8;
}

function choose(country: Country, { state, run, refresh }: AppContext): void {
  Object.assign(draft, { country, from: firstDay(state), extras: new Set<ExtraId>(['insurance', 'meal']), points: false, box: 'insurance' });
  run('fly:look');
  refresh();
}

// --- Where ---

function offer({ state, run }: AppContext): HTMLElement | null {
  const trip = companyTrip(state);
  if (!trip) return null;
  return el('section', 'fly-offer', el('h3', '', 'From work'),
    el('p', '', `Somebody has to go to ${PLACES[trip.country].town} from ${longDay(trip.from)}, for ${trip.days} days. Ticket, leave and ${rupees(ALLOWANCE)} a day are paid. There are slides.`),
    visaStatus(state, trip.country) !== 'granted' && el('p', '', 'The visa is your own affair.'),
    el('div', 'fly-pair', press('accept', { label: 'I will go', main: true, run: () => run('fly:accept') }), press('refuse', { label: 'Somebody else', run: () => run('fly:refuse') })));
}

export function where(context: AppContext): HTMLElement {
  const { state } = context;
  const sale = saleOn(state.day);
  return el('div', '', offer(context),
    el('p', `fly-sale ${sale ? 'is-on' : ''}`, sale ? 'Mad Wednesday: 30% off, a week or more ahead. The suitcase costs extra.' : `Next Mad Wednesday is day ${nextSale(state.day)}. 30% off.`),
    el('h3', '', 'Delhi to'),
    ...COUNTRIES.map(id => {
      const from = state.day + 14;
      const { price } = fareFor(state, id, from);
      const visa = visaStatus(state, id) === 'granted';
      const button = plain(`to:${id}`, '', () => choose(id, context), 'fly-to');
      button.append(poster(id, 1), el('span', 'fly-town', PLACES[id].town), el('small', '', visa ? 'Visa in the passport' : 'No visa yet'), el('b', '', `from ${rupees(price)}`));
      return button;
    }),
    flightsOf(state).points > 0 && el('p', 'fly-small', `${rupees(flightsOf(state).points)} in points. They pay for half a ticket at most.`));
}

// --- When ---

/** Four weeks as bars, so that one can see where it is cheap and where he is allowed to be away. */
function calendar(country: Country, { state, run, refresh }: AppContext): HTMLElement {
  const days = Array.from({ length: FURTHEST - EARLIEST }, (_, i) => state.day + EARLIEST + i);
  const fares = days.map(day => fareFor(state, country, day).price);
  const [low, high] = [Math.min(...fares), Math.max(...fares)];
  const list = el('div', 'fly-days', ...days.map((day, i) => {
    const free = !uncovered(state, day, draft.days).length;
    const button = plain(`day:${day}`, '', () => {
      draft.from = day;
      helpful();
      run('fly:look');
      refresh();
    }, `fly-day ${free ? 'is-free' : ''}`);
    button.style.setProperty('--tall', `${Math.round(22 + 40 * (fares[i] - low) / Math.max(1, high - low))}px`);
    button.setAttribute('aria-pressed', String(day === draft.from));
    button.setAttribute('aria-label', `${longDay(day)}, ${rupees(fares[i])}${free ? ', leave approved' : ''}`);
    button.title = rupees(fares[i]);
    button.append(el('i', ''), el('span', '', dayName(day)), el('b', '', String(day)));
    return button;
  }));
  // The strip keeps its place when the page is built again.
  queueMicrotask(() => { list.scrollLeft = Math.max(0, (list.querySelector<HTMLElement>('[aria-pressed=true]')?.offsetLeft ?? 0) - 120); });
  return list;
}

const lengths = ({ refresh }: AppContext): HTMLElement => el('div', 'fly-pair', ...LENGTHS.map(count => {
  const button = plain(`days:${count}`, `${count} days`, () => { draft.days = count; refresh(); }, 'fly-chip');
  button.setAttribute('aria-pressed', String(count === draft.days));
  return button;
}));

// --- Boxes ---

function box(id: ExtraId, free: boolean, { refresh }: AppContext): HTMLElement {
  const { label, text, price } = EXTRAS[id];
  const input = keyed(`box:${id}`, el('input', ''));
  input.type = 'checkbox';
  input.checked = free || draft.extras.has(id);
  input.disabled = free;
  input.addEventListener('change', () => {
    if (input.checked) draft.extras.add(id);
    else draft.extras.delete(id);
    if (draft.box === id) draft.box = null;
    refresh();
  });
  return el('label', `fly-box ${draft.box === id ? 'is-ticked-itself' : ''}`, input,
    el('span', '', el('strong', '', label), el('small', '', draft.box === id ? 'This box has ticked itself. It means well.' : text)), el('b', '', free ? 'Included' : rupees(price)));
}

function seats({ refresh }: AppContext): HTMLElement | null {
  if (!draft.extras.has('seat')) return null;
  return el('div', 'fly-pair', ...(['window', 'middle', 'aisle'] as const).map(id => {
    const button = plain(`seat:${id}`, { window: 'Window', middle: 'Middle', aisle: 'Aisle' }[id], () => { draft.seat = id; refresh(); }, 'fly-chip');
    button.setAttribute('aria-pressed', String(id === draft.seat));
    return button;
  }));
}

// --- How much ---

export const checks = (state: SimState, country: Country, from: number, days: number): HTMLElement => el('ul', 'fly-checks', ...checksFor(state, country, from, days).map(({ label, good, note }) =>
  el('li', good ? 'is-good' : 'is-bad', el('b', '', good ? '✓' : '!'), el('strong', '', label), el('span', '', note))));

function total({ fare, points, extras, total: sum }: Bill, state: SimState): HTMLElement {
  return el('div', 'fly-total',
    el('dl', '', el('dt', '', 'There and back'), el('dd', '', rupees(fare.price)), el('dt', '', 'Boxes'), el('dd', '', priceTag(extras)), ...(points ? [el('dt', '', 'Points'), el('dd', '', `−${rupees(points)}`)] : [])),
    el('p', 'fly-sum', rupees(sum)),
    el('p', 'fly-small', `${fare.reasons.join('. ')}${fare.reasons.length ? '.' : ''}`),
    watched(state) > 1 && el('p', 'fly-eye', icon('papers-eye', 'size-5'), 'The price can feel that you are looking at it.'));
}

/** The longer he looks, the surer they are. */
function stare(root: HTMLElement, { run }: AppContext): void {
  clearTimeout(draft.staring);
  draft.staring = window.setTimeout(() => { if (root.isConnected) run('fly:look'); }, STARE);
}

export function booking(country: Country, context: AppContext): HTMLElement {
  const { state, run, refresh } = context;
  if (draft.from <= state.day || draft.from >= state.day + FURTHEST) draft.from = firstDay(state);
  const wish = wishOf(country);
  const bill = billFor(state, wish);
  const problem = buyProblem(state, wish);
  const free = included(bill.fare);
  const { points } = flightsOf(state);
  const root = el('div', '',
    plain('back', '‹ All places', () => { draft.country = null; refresh(); }, 'fly-back'),
    el('div', 'fly-head', poster(country, 2), el('div', '', el('span', 'fly-code', `DEL–${PLACES[country].code}`), el('strong', '', PLACES[country].town), el('small', '', `Day ${draft.from} to ${draft.from + draft.days - 1}`))),
    el('h3', '', 'When'), calendar(country, context), el('p', 'fly-small', 'Tall bars are dear. Green days are approved leave.'), lengths(context),
    checks(state, country, draft.from, draft.days),
    uncovered(state, draft.from, draft.days).length > 0 && el('p', 'fly-small', 'You can ask for leave in the Work app.'),
    el('h3', '', 'Boxes'), ...EXTRA_IDS.map(id => box(id, free.includes(id), context)), seats(context),
    points > 0 && press('points', { label: draft.points ? 'Keep the points' : 'Pay with points', note: `${rupees(points)} collected`, run: () => { draft.points = !draft.points; refresh(); } }),
    total(bill, state),
    press('buy', { label: problem ?? `Buy it for ${rupees(bill.total)}`, main: true, disabled: !!problem, run: () => run('fly:buy', orderOf(wish)) }),
    watched(state) > 0 && press('forget', { label: 'Look from Kavya’s phone', note: 'There you are somebody who has never been interested', run: () => run('fly:forget') }));
  stare(root, context);
  return root;
}

export const search = (context: AppContext): HTMLElement => draft.country && FARES[draft.country] ? booking(draft.country, context) : where(context);
