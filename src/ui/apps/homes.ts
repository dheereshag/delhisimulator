import './homes/homes.css';
import { khannaLoan, propertyOf, trouble, type HomeId } from '../../game/life/property.ts';
import type { SimState } from '../../game/types.ts';
import { el, keepFocus } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';
import { dealPage } from './homes/deal.ts';
import { press } from './homes/kit.ts';
import { ladderPage } from './homes/ladder.ts';
import { marketPage } from './homes/market.ts';
import { minePage } from './homes/mine.ts';

type PageId = 'ladder' | 'market' | 'deal' | 'mine';
const NAMES: Record<PageId, string> = { ladder: 'Ladder', market: 'To let, to buy', deal: 'Handshake', mine: 'My home' };

let shown: PageId = 'ladder';
let kind: HomeId | null = null;

const PAGES: Record<PageId, (context: AppContext) => HTMLElement> = {
  ladder: context => ladderPage(context, id => { kind = id; shown = 'market'; }),
  market: context => marketPage(context, kind, id => { kind = id; }),
  deal: dealPage, mine: minePage,
};

function tabs({ state, refresh }: AppContext): HTMLElement {
  const pages = (Object.keys(NAMES) as PageId[]).filter(id => id !== 'deal' || propertyOf(state).deal);
  const list = el('div', 'homes-tabs', ...pages.map(id => {
    const tab = press('tab:' + id, NAMES[id], () => { shown = id; refresh(); });
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', String(id === shown));
    return tab;
  }));
  list.setAttribute('role', 'tablist');
  return list;
}

/** Things at home that will not get better by themselves. */
const waiting = (state: SimState): number => Number(['token', 'money', 'papers'].includes(propertyOf(state).deal?.step ?? '')) + Number((khannaLoan(state)?.late ?? 0) > 0);

export const homesApp: PhoneApp = {
  id: 'homes', name: 'Homes', icon: 'homes', color: '#f4d03f', badge: waiting, news: state => trouble(state).length > 0,
  render: context => {
    if (shown === 'deal' && !propertyOf(context.state).deal) shown = 'mine';
    const root = el('div', 'homes', tabs(context), PAGES[shown](context));
    keepFocus(root);
    return root;
  },
};
