import { stallPicture } from '../../game/art/stall.ts';
import { eventNow } from '../../game/life/stall/events.ts';
import { OPENING, pitchOf, PRACTICE } from '../../game/life/stall/gear.ts';
import { stallOf } from '../../game/life/stall/trade.ts';
import { stat } from '../../game/life/stats.ts';
import type { SimState } from '../../game/types.ts';
import { bar, button, el, icon, rupees } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';
import { growTab } from './stall/grow.ts';
import { drawing, keep, note, refocus } from './stall/parts.ts';
import { shopTab } from './stall/shop.ts';
import { teamTab } from './stall/team.ts';
import { status, todayTab } from './stall/today.ts';

const TABS = {
  today: { name: 'Today', page: todayTab }, shop: { name: 'Price', page: shopTab }, team: { name: 'Helper', page: teamTab }, grow: { name: 'Grow', page: growTab },
} as const;
type Tab = keyof typeof TABS;
let tab: Tab = 'today';

/** The stall itself, as it stands in the street today. */
function front(state: SimState): HTMLElement {
  const { upgrades, name } = stallOf(state);
  const image = el('img', 'mx-auto -mb-1 h-40 [image-rendering:pixelated]');
  image.src = drawing(`stall-${name}-${upgrades.join()}`, () => stallPicture(upgrades, name));
  image.alt = `${name}, your tea stall`;
  return el('header', 'rounded-xl bg-[linear-gradient(#e9c79a_72%,#c79a6d_72%)] pt-1.5 text-center text-white', image,
    el('p', 'rounded-b-xl bg-cart px-2 py-1 text-[11px] font-bold', `${pitchOf(stallOf(state)).name}. ${status(state)}`));
}

function tabs({ refresh }: AppContext): HTMLElement {
  return el('nav', 'grid grid-cols-4 gap-1', ...(Object.keys(TABS) as Tab[]).map((id) => {
    const element = keep('tab-' + id, button(TABS[id].name, () => {
      tab = id;
      refresh();
    }, { primary: tab === id, className: '!px-1 !text-center' }));
    if (tab === id) element.setAttribute('aria-current', 'page');
    return element;
  }));
}

/** Before he owns one: what is still missing. */
function dream({ state, run, close }: AppContext): HTMLElement[] {
  const poured = Math.min(PRACTICE, stat(state, 'rushes'));
  const cups = el('div', 'flex gap-1', ...Array.from({ length: PRACTICE }, (_, i) => {
    const cup = icon('tea', 'size-8');
    if (i >= poured) cup.style.filter = 'grayscale(1) opacity(0.4)';
    return cup;
  }));
  const saved = Math.max(0, Math.min(OPENING, state.balanceInr));
  const part = (name: string, detail: string, ...rest: HTMLElement[]): HTMLElement => el('section', 'grid gap-1.5 rounded-xl bg-white/60 p-2.5', el('div', 'text-xs font-bold', name), ...rest, note(detail, '!px-0'));
  return [
    el('p', 'px-1 text-sm leading-snug font-bold', 'A tea stall of your own needs two things.'),
    part(`Practice: ${poured} of ${PRACTICE} rushes`, poured < PRACTICE ? 'Help Raghu at the tea stall in the market, between 8 AM and 9 PM. The first rush of each day is paid.' : 'Raghu says you pour like somebody with time. He means it well.', cups),
    part(`Money: ${rupees(saved)} of ${rupees(OPENING)}`, 'For the empty pitch by the bus stop, with cart, stove and kettle.', bar(saved / OPENING, '#2f7d88', 'h-2 bg-black/15')),
    button(poured < PRACTICE ? 'Show me where Raghu is' : 'Show me the pitch', () => {
      run('stall:find');
      close();
    }, { primary: true, className: '!text-center' }),
  ];
}

export const stallApp: PhoneApp = {
  id: 'stall',
  name: 'Stall',
  icon: 'stall-cart',
  color: '#2f7d88',
  badge: state => eventNow(state) ? 1 : 0,
  render: (context) => {
    const { state } = context;
    const screen = el('div', 'grid gap-1.5 p-2.5');
    if (!stallOf(state).owned) screen.append(...dream(context));
    else screen.append(tabs(context), ...(tab === 'today' || tab === 'grow' ? [front(state)] : []), ...TABS[tab].page(context).filter(part => part !== null));
    refocus(screen);
    return screen;
  },
};
