import '../home/home.css';
import { PAINTS } from '../../game/art/furniture/surfaces.ts';
import { paintOf } from '../../game/art/furniture.ts';
import { formatClock } from '../../game/simulation.ts';
import { benefits, bought, collected, cosiness, inUse, isItem, ITEM_IDS, itemOf, MOST_COSY, owns, perk, ROOMS, roomStage, SECTIONS, type ItemId, type SectionId } from '../../game/life/flat.ts';
import { arrival, dealOf, dealt, fits, mayBorrow, onItsWay, plans, priceOf, problem, saleOn } from '../../game/life/flat/shop.ts';
import type { SimState } from '../../game/types.ts';
import { bar, button, el, rupees } from '../dom.ts';
import { thing } from '../home/picture.ts';
import type { AppContext, PhoneApp } from './app.ts';

type Part = 'room' | 'scooter';

const SHELF = 3;
/** Shown on the wall, and everything else on the floor in front of it. */
const HUNG: ReadonlySet<ItemId> = new Set(['photos', 'almanac', 'cricketer', 'poster', 'mirror', 'curtains-indigo', 'curtains-mustard', 'shade', 'fairylights', 'geyser', 'tv']);

/** What the shop window shows: a whole aisle, or one thing with everything there is to say about it. */
const view: { part: Part; item: ItemId | null; loans: boolean; ordered: ItemId | null } = { part: 'room', item: null, loans: false, ordered: null };

const day = (today: number, then: number): string => then === today ? 'today' : then === today + 1 ? 'tomorrow' : `in ${then - today} days`;

/** When it comes, in the words of somebody who has said it before. */
function promise(state: SimState, id: ItemId): string {
  const { day: then, minute } = arrival(state, id);
  const fitted = itemOf(id).part === 'scooter';
  const when = then === state.day ? `today at about ${formatClock(minute)}` : `${day(state.day, then)}, in the morning`;
  return fitted ? `Fitted ${when}, wherever the scooter is` : `At your door ${when}`;
}

function comingText(state: SimState, id: ItemId): string {
  const order = state.life.flat.orders.find(one => one.id === id);
  return order ? `On its way, ${day(state.day, Math.max(state.day, order.day))}` : 'Outside your door';
}

// --- The aisle ---

function tag(state: SimState, id: ItemId): HTMLElement {
  if (owns(state, id)) return el('span', 'shop-tag is-yours', inUseNow(state, id) ? 'In use' : 'Yours');
  if (bought(state, id)) return el('span', 'shop-tag is-gone', 'At the bank');
  if (onItsWay(state, id)) return el('span', 'shop-tag is-coming', 'On its way');
  const { now, was } = priceOf(state, id);
  return el('span', 'shop-tag' + (now < was ? ' is-cut' : ''), now < was && el('s', '', rupees(was)), rupees(now));
}

const inUseNow = (state: SimState, id: ItemId): boolean => {
  const { slot } = itemOf(id);
  return !!slot && inUse(state, slot) === id;
};

function shown(id: ItemId, { state, refresh }: AppContext): HTMLElement {
  const box = el('button', 'shop-thing', el('span', 'shop-stand', thing(id, 78, 60)), tag(state, id), el('span', 'shop-name', itemOf(id).label));
  box.type = 'button';
  box.dataset.item = id;
  box.addEventListener('click', () => {
    view.item = id;
    refresh();
    document.querySelector('.phone-screen')?.scrollTo(0, 0);
  });
  return box;
}

function aisle(section: SectionId, context: AppContext): HTMLElement | null {
  const ids = ITEM_IDS.filter(id => itemOf(id).section === section);
  if (itemOf(ids[0]).part !== view.part) return null;
  return el('section', 'shop-aisle', el('h3', '', SECTIONS[section]), el('div', 'shop-shelf', ...ids.map(id => shown(id, context)), ...bareEnds(ids.length)));
}

/** The plank goes on to the wall even when the things on it do not. */
const bareEnds = (things: number): HTMLElement[] => Array.from({ length: (SHELF - things % SHELF) % SHELF }, () => el('span', 'shop-thing', el('span', 'shop-stand')));

function deal(context: AppContext): HTMLElement | null {
  const { state } = context;
  const id = dealOf(state);
  if (!id) return dealt(state) ? el('p', 'shop-note', 'You had today’s offer. The next one comes at midnight.') : null;
  const { now, was } = priceOf(state, id);
  const card = el('button', 'shop-deal', el('span', 'shop-stand', thing(id, 92, 76)),
    el('span', 'shop-deal-words', el('b', '', 'Only until midnight'), el('span', '', itemOf(id).label), el('span', 'shop-tag is-cut', el('s', '', rupees(was)), rupees(now))));
  card.type = 'button';
  card.addEventListener('click', () => {
    view.item = id;
    context.refresh();
  });
  return card;
}

function sale(state: SimState): HTMLElement | null {
  const now = saleOn(state.day);
  if (!now) return null;
  return el('p', 'shop-sale', el('b', '', `${now.name}: ${Math.round(now.off * 100)}% off everything`),
    el('span', '', `${now.words} ${now.ends === state.day ? 'Ends tonight.' : `Ends ${day(state.day, now.ends)}.`}`));
}

function onTheRoad(state: SimState): HTMLElement | null {
  const { orders, boxes } = state.life.flat;
  const coming = [...boxes, ...orders].map(({ id }) => id).filter(isItem);
  if (!coming.length) return null;
  return el('ul', 'shop-coming', ...coming.map(id => el('li', '', el('b', '', itemOf(id).label), el('span', '', comingText(state, id)))));
}

function parts({ state, refresh }: AppContext): HTMLElement {
  return el('div', 'shop-parts', ...(['room', 'scooter'] as const).map((part) => {
    const { have, of } = collected(state, part);
    const tab = el('button', '', part === 'room' ? 'Your room' : 'Your scooter', el('small', '', `${have} of ${of}`));
    tab.type = 'button';
    tab.setAttribute('aria-pressed', String(view.part === part));
    tab.addEventListener('click', () => {
      view.part = part;
      refresh();
    });
    return tab;
  }));
}

/** What all of it adds up to, and where the adding stops. */
function roomNow(state: SimState): HTMLElement | null {
  if (view.part !== 'room') return null;
  const stage = roomStage(state);
  const next = ROOMS[stage + 1];
  const { from, name } = ROOMS[stage];
  return el('div', 'shop-room', el('b', '', name), next ? bar((perk(state, 'cosy') - from) / (next.from - from), 'var(--color-bargain)', 'h-2') : null,
    el('span', '', `+${cosiness(state)} fun every night at home. ${MOST_COSY} is the most a room can do.`));
}

function shopWindow(context: AppContext): HTMLElement {
  const { state } = context;
  return el('div', 'shop', sale(state), deal(context), onTheRoad(state), parts(context), roomNow(state),
    ...(Object.keys(SECTIONS) as SectionId[]).map(section => aisle(section, context)));
}

// --- One thing ---

function actions(id: ItemId, { state, run, refresh }: AppContext): HTMLElement {
  const { slot } = itemOf(id);
  const reason = problem(state, id);
  if (owns(state, id)) {
    if (!slot) return el('p', 'shop-note', itemOf(id).part === 'room' ? 'It is in your room.' : fits(state, id) ? 'It is on your scooter.' : 'It went away with the old scooter.');
    return button(inUseNow(state, id) ? 'Go back to how it was' : 'Use this one', () => run('home:use', id), { primary: !inUseNow(state, id) });
  }
  if (reason === 'yours') return el('p', 'shop-note', 'The bank has it. Pay what is overdue in the bank app and it comes back.');
  if (reason === 'coming') return el('p', 'shop-note', `${comingText(state, id)}.`);
  if (reason === 'gone') return el('p', 'shop-note', 'Made for the old scooter. You gave that away.');
  const { now } = priceOf(state, id);
  return el('div', 'grid gap-1.5',
    button(reason === 'cash' ? `${rupees(now)}. You are ${rupees(now - state.balanceInr)} short` : `Buy for ${rupees(now)}`, () => {
      view.ordered = id;
      run('home:buy', id);
    }, { primary: true, disabled: !!reason, className: 'py-2 text-center! text-sm' }),
    mayBorrow(id) && (view.loans ? loans(id, state, run) : button('Pay by the week instead', () => {
      view.loans = true;
      refresh();
    }, { className: 'text-center!' })));
}

/** The bank says what it wants before anybody signs anything. */
function loans(id: ItemId, state: SimState, run: AppContext['run']): HTMLElement {
  return el('div', 'grid gap-1.5', ...plans(state, id).map(({ weeks, emi, down, total, refusal }) => button([
    el('span', 'block', `${rupees(emi)} a week for ${weeks} weeks`),
    el('span', 'block text-[11px] font-normal', refusal ?? `${rupees(down)} now, ${rupees(total)} in all. Three unpaid weeks and it goes back.`),
  ], () => {
    view.ordered = id;
    run('home:loan', `${id} ${weeks}`);
  }, { disabled: !!refusal })));
}

const stars = (count: number): HTMLElement => {
  const row = el('span', 'shop-stars', el('span', '', '★'.repeat(count)), el('i', '', '★'.repeat(5 - count)));
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', `${count} of 5 stars`);
  return row;
};

function detail(id: ItemId, context: AppContext): HTMLElement {
  const { state, refresh } = context;
  const { label, blurb, reviews } = itemOf(id);
  const { now, was, why } = priceOf(state, id);
  const back = button('Back to the shelves', () => {
    view.item = view.ordered = null;
    view.loans = false;
    refresh();
  });
  const settled = bought(state, id) || onItsWay(state, id);
  const wall = el('div', 'shop-wall' + (HUNG.has(id) ? ' is-hung' : ''), thing(id, 240, 140, 6), settled && sign(state, id));
  return el('div', 'shop is-one', back, wall,
    el('h3', 'shop-title', label), el('p', 'shop-blurb', blurb),
    el('ul', 'shop-does', ...benefits(id).map(line => el('li', '', line))),
    !settled && el('p', 'shop-price', el('strong', now < was ? 'is-cut' : '', rupees(now)), now < was && el('s', '', rupees(was)), why === 'season' && el('span', '', 'Out of season, so nobody else wants it')),
    !settled && el('p', 'shop-note', promise(state, id)),
    actions(id, context),
    el('div', 'shop-reviews', ...reviews.map(([count, who, words]) => el('p', '', stars(count), el('b', '', who), el('span', '', words)))));
}

/** Slapped on the picture the moment it is ordered. */
function sign(state: SimState, id: ItemId): HTMLElement {
  const label = tag(state, id);
  if (view.ordered === id && onItsWay(state, id)) label.classList.add('is-new');
  view.ordered = null;
  return label;
}

/** The wall behind the shelves is the colour of his own. */
function colours(state: SimState, page: HTMLElement): HTMLElement {
  const paint = paintOf(inUse(state, 'wall'));
  if (!paint) return page;
  page.style.setProperty('--shop-wall', PAINTS[paint].wash.base);
  page.style.setProperty('--shop-dado', PAINTS[paint].dado.base);
  return page;
}

export const furnitureApp: PhoneApp = {
  id: 'furniture', name: 'Furniture', icon: 'furniture', color: '#f3d9a4',
  news: ({ life: { flat } }) => flat.boxes.length > 0,
  render: context => colours(context.state, view.item ? detail(view.item, context) : shopWindow(context)),
};
