import './abroad/abroad.css';
import { abroadIn, ARRIVES, budgetFor, BUDGETS, CASH, CONTENT, dayThere, FLUENT, inMomos, isFriend, knows, LANDS, landsOf, local, manner, MOMENTS, planFor, stayOf, tripDays, uses, wordOf, type Land } from '../../game/life/abroad.ts';
import { calledToday, delhiMinute, HABITS, hasHabit, presents, rentAway } from '../../game/life/abroad/home.ts';
import { forecast, warmthThere } from '../../game/life/abroad/sky.ts';
import { CLOCKS, HEAD_START, tripOf, visits, type Country } from '../../game/life/journey.ts';
import { tenancy } from '../../game/life/property/tenancy.ts';
import { rupees } from '../../game/format.ts';
import { formatClock } from '../../game/simulation.ts';
import type { SimState } from '../../game/types.ts';
import { el, icon, keepFocus } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';

const COUNTRIES: Readonly<Record<Country, string>> = { japan: 'Japan', switzerland: 'Switzerland', singapore: 'Singapore', emirates: 'Dubai', britain: 'London' };
const IDS = Object.keys(COUNTRIES) as Country[];
/** Plates that fit on the table before one starts to count in words. */
const PLATES = 24;

let open: Country | null = null;
/** Where the finger is on the counting strip, 0 to 100. */
let amount = 40;

const section = (heading: string, ...children: (Node | null)[]): HTMLElement => el('section', '', el('h3', '', heading), ...children);

function press(key: string, label: string, run: () => void, className = 'guide-press'): HTMLButtonElement {
  const button = el('button', className, label);
  button.type = 'button';
  button.dataset.key = key;
  button.addEventListener('click', run);
  return button;
}

// --- What does that cost in momos ---

/** From the price of a coffee to that of a good dinner, in round numbers of their money. */
function priceAt(country: Country): number {
  const most = 9000 / CASH[country].rate;
  const raw = most * (0.02 + (amount / 100) ** 2);
  const step = 10 ** Math.floor(Math.log10(raw)) / 2;
  return Math.max(step, Math.round(raw / step) * step);
}

function counting(country: Country): HTMLElement {
  const said = el('p', 'guide-sum');
  const plates = el('div', 'guide-plates');
  const slide = el('input');
  Object.assign(slide, { type: 'range', min: '0', max: '100', value: String(amount) });
  slide.dataset.key = 'amount';
  slide.setAttribute('aria-label', 'A price in their money');
  const show = (): void => {
    const price = priceAt(country);
    const own = Math.round(price * CASH[country].rate);
    const momos = inMomos(own);
    const words = `${local(country, price)} is ${rupees(own)}, or ${momos} ${momos === 1 ? 'plate' : 'plates'} of momos`;
    said.replaceChildren(el('b', '', local(country, price)), el('span', '', `${rupees(own)}, or ${momos} ${momos === 1 ? 'plate' : 'plates'} of momos`));
    slide.setAttribute('aria-valuetext', words);
    plates.replaceChildren(...Array.from({ length: Math.min(PLATES, momos) }, () => icon('ab-dumplings', 'size-5')), ...momos > PLATES ? [el('span', '', `and ${momos - PLATES} more`)] : []);
  };
  slide.addEventListener('input', () => {
    amount = Number(slide.value);
    show();
  });
  show();
  return section('What is that in momos?', said, slide, plates);
}

// --- What he has learnt ---

function words(state: SimState, country: Country): HTMLElement {
  const land = ARRIVES[country];
  const rows = MOMENTS.map((moment) => {
    const { say, means } = wordOf(land, moment);
    if (!knows(state, land, moment)) return el('li', 'is-blank', el('span', '', means), el('em', '', 'not heard yet'));
    const said = Math.min(FLUENT, uses(state, land, moment));
    return el('li', said === FLUENT ? 'is-known' : '', el('b', '', say), el('span', '', means), el('em', '', said === FLUENT ? 'comes by itself' : `said ${said} of ${FLUENT} times`));
  });
  return section('Words', el('ul', 'guide-words', ...rows));
}

const MANNERS = ['', 'got it wrong, will be asked again', 'knows it'] as const;
function manners(state: SimState, country: Country): HTMLElement {
  const all = landsOf(country).flatMap(land => CONTENT[land].manners);
  const met = all.filter(({ id }) => manner(state, id));
  return section('How it is done', met.length
    ? el('ul', 'guide-lines', ...met.map(({ id, title }) => el('li', '', el('b', '', title), MANNERS[manner(state, id)])))
    : el('p', '', `${all.length} things that everybody there knows. You find them out by getting them wrong.`));
}

function people(state: SimState, country: Country): HTMLElement {
  const all = landsOf(country).flatMap(land => CONTENT[land].people.map(who => ({ who, land })));
  return section('People', el('ul', 'guide-lines', ...all.map(({ who, land }) => {
    const heard = state.life.abroad.heard[who.id] ?? 0;
    const where = LANDS[land].name;
    if (!heard) return el('li', 'is-blank', el('b', '', who.uncle ? 'Somebody’s uncle, with a kitchen' : 'Somebody you have not met'), where);
    return el('li', '', el('b', '', who.name), isFriend(state, who) ? `A friend in ${where}. Writes.` : `${where}. ${heard} of ${who.chapters.length} parts of the story told.`);
  })));
}

// --- Over there ---

function now(state: SimState, country: Country, land: Land): HTMLElement {
  const last = state.day >= tripOf(state)!.until;
  const clock = (minute: number, whose: string): HTMLElement => el('p', '', el('b', 'tabular-nums', formatClock(minute)), whose);
  return el('header', 'guide-cover',
    el('h2', '', LANDS[land].name),
    el('p', '', `Day ${dayThere(state)} of ${Math.max(1, tripDays(state))}. ${forecast(land, state.day)}, up to ${warmthThere(land, state.day, 870)}°.`),
    el('div', 'guide-clocks', clock(state.minuteOfDay, 'here'), clock(delhiMinute(state, country), 'in Mum’s kitchen')),
    el('p', last ? 'guide-soon' : '', last ? `The plane leaves today. To the station by ${formatClock(CLOCKS[country].home - HEAD_START)}.` : `The plane home leaves on day ${tripDays(state)}, at ${formatClock(CLOCKS[country].home)}.`));
}

function budget(state: SimState, country: Country): HTMLElement {
  const { budget: promised, spentToday, spent } = stayOf(state);
  if (!promised) return section('Money', el('p', '', 'You have not promised yourself anything yet.'));
  const name = BUDGETS.find(({ share }) => budgetFor(country, share) === promised)?.name;
  const over = spentToday > promised;
  const bar = el('meter');
  Object.assign(bar, { min: 0, max: promised, value: Math.min(spentToday, promised) });
  bar.setAttribute('aria-label', 'Spent today');
  return section('Money', el('p', over ? 'guide-over' : '', el('b', '', rupees(spentToday)), ` of ${rupees(promised)} today${over ? '. Tomorrow I eat rice balls.' : ''}`), bar,
    el('p', '', `${name ? `“${name}”. ` : ''}The whole trip so far: ${rupees(spent)}.`));
}

function plan(state: SimState): HTMLElement {
  return section('The plan for today', el('ul', 'guide-plan', ...planFor(state).map(({ title, land, done }) =>
    el('li', done ? 'is-done' : '', el('b', '', title), el('span', '', done ? 'Done' : LANDS[land].name)))), el('p', '', 'Nobody checks.'));
}

function dueNote(days: number): string {
  if (days < 0) return 'It is late, and each day costs more.';
  return `Due ${days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`}, and you are not there.`;
}

/** Whatever falls due at home before he is back. */
function owing({ state, run, refresh }: AppContext): HTMLElement | null {
  const owed = rentAway(state);
  if (owed === null) return null;
  const { word, payTo } = tenancy(state);
  const send = press('rent', `Send ${rupees(owed)} to ${payTo}`, () => { run('abroad:rent'); refresh(); });
  send.disabled = state.balanceInr < owed;
  return section(`${word} at home`, el('p', '', dueNote(state.rentDueDay - state.day)), send);
}

function there(country: Country, context: AppContext): HTMLElement {
  const { state, run, close } = context;
  const land = landsOf(country).find(id => stayOf(state).done.at(-1)?.includes(`${id}:`)) ?? ARRIVES[country];
  const ring = press('call', calledToday(state) ? 'Ring home again' : 'Ring home', () => {
    close();
    run('abroad:call');
  });
  const parts = [now(state, country, land), ring, owing(context), plan(state), budget(state, country), counting(country), words(state, country), manners(state, country), people(state, country)];
  return el('div', 'guide', ...parts.filter(part => part !== null));
}

// --- At home ---

function chapter(country: Country, { state, refresh }: AppContext): HTMLElement {
  const been = visits(state, country);
  const { ahead } = CLOCKS[country];
  return el('div', 'guide', press('back', 'All countries', () => {
    open = null;
    refresh();
  }), el('header', 'guide-cover', el('h2', '', COUNTRIES[country]),
    el('p', '', been ? `Been there ${been === 1 ? 'once' : `${been} times`}.` : 'Not been there yet.'),
    el('p', '', `A careful day costs about ${rupees(CASH[country].day)}, bed included. The clocks are ${Math.abs(ahead)} hours ${ahead > 0 ? 'ahead of' : 'behind'} ours.`),
    hasHabit(state, country) ? el('p', '', `Brought home: ${HABITS[country].title.toLowerCase()}.`) : null),
  counting(country), words(state, country), manners(state, country), people(state, country));
}

function shelf({ state, run, refresh, close }: AppContext): HTMLElement {
  const bag = presents(state).length;
  return el('div', 'guide',
    el('header', 'guide-cover', el('h2', '', 'Pocket guide'), el('p', '', 'Five countries, one thumb. Tickets are in the Fly app, and the passport is a different story.')),
    bag ? press('unpack', `Unpack the suitcase, ${bag} ${bag === 1 ? 'present' : 'presents'}`, () => {
      close();
      run('abroad:unpack');
    }) : null,
    el('ul', 'guide-shelf', ...IDS.map((id) => {
      const deeds = landsOf(id).flatMap(land => CONTENT[land].people);
      const friends = deeds.filter(who => isFriend(state, who)).length;
      const row = press('open:' + id, '', () => {
        open = id;
        refresh();
      }, 'guide-row');
      row.append(el('b', '', COUNTRIES[id]), el('span', '', visits(state, id) ? friends ? `Been there. ${friends} ${friends === 1 ? 'friend' : 'friends'}` : 'Been there' : `From ${rupees(CASH[id].day)} a day`));
      return el('li', '', row);
    })));
}

/** Everything he knows about other countries, in his trouser pocket. */
export const abroadApp: PhoneApp = {
  id: 'abroad',
  name: 'Pocket guide',
  icon: 'ab-guide',
  color: '#7fc4c9',
  news: state => !abroadIn(state) && presents(state).length > 0,
  render: (context) => {
    const country = abroadIn(context.state);
    const root = country ? there(country, context) : open ? chapter(open, context) : shelf(context);
    keepFocus(root);
    return root;
  },
};
