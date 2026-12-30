import './farm/farm.css';
import { farmOf, leased } from '../../game/life/farm.ts';
import { phaseOf, thirsty } from '../../game/life/farm/crops.ts';
import { plotStep } from '../../game/life/farm/plot.ts';
import type { SimState } from '../../game/types.ts';
import { el, keepFocus } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';
import { deedsPage } from './farm/deeds.ts';
import { fieldPage } from './farm/field.ts';
import { housePage } from './farm/house.ts';
import { press } from './farm/kit.ts';
import { peoplePage } from './farm/people.ts';
import { registerPage } from './farm/register.ts';

const PAGES = {
  field: { name: 'Field', render: fieldPage }, papers: { name: 'Papers', render: deedsPage }, road: { name: 'Road', render: registerPage }, house: { name: 'House', render: housePage }, people: { name: 'People', render: peoplePage },
} satisfies Record<string, { name: string; render: (context: AppContext) => HTMLElement }>;
type PageId = keyof typeof PAGES;

let shown: PageId = 'field';

function tabs({ refresh }: AppContext): HTMLElement {
  const list = el('div', 'farm-tabs', ...(Object.keys(PAGES) as PageId[]).map(id => {
    const tab = press('tab:' + id, PAGES[id].name, () => {
      shown = id;
      refresh();
    });
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', String(id === shown));
    return tab;
  }));
  list.setAttribute('role', 'tablist');
  return list;
}

/** Strips that want him today, and three papers that want reading. */
const waiting = (state: SimState): number => Number(plotStep(state) === 'papers') +
  (leased(state) ? farmOf(state).strips.filter(strip => thirsty(strip, state.day) || ['ripe', 'over'].includes(phaseOf(strip, state.day))).length : 0);

export const farmApp: PhoneApp = {
  id: 'farm',
  name: 'Farm',
  icon: 'farm',
  color: '#5f8a4c',
  badge: waiting,
  render: context => {
    const root = el('div', 'farm', tabs(context), PAGES[shown].render(context));
    keepFocus(root);
    return root;
  },
};
