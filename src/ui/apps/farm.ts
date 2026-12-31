import './farm/farm.css';
import { stripOf, workable } from '../../game/life/farm.ts';
import { deedStep, FIELD_IDS } from '../../game/life/farm/acres.ts';
import { phaseOf } from '../../game/life/farm/crops.ts';
import { powerOf } from '../../game/life/farm/power.ts';
import { feel, thirsty } from '../../game/life/farm/soil.ts';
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
import { waterPage } from './farm/water.ts';

const PAGES = {
  field: { name: 'Field', render: fieldPage }, water: { name: 'Water', render: waterPage }, papers: { name: 'Papers', render: deedsPage }, road: { name: 'Road', render: registerPage }, house: { name: 'House', render: housePage }, people: { name: 'People', render: peoplePage },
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

/** Strips that want him today, papers that want reading, and a bill. */
const waiting = (state: SimState): number => Number(plotStep(state) === 'papers') + FIELD_IDS.filter(id => deedStep(state, id) === 'papers').length + Number(!!powerOf(state).bill) +
  workable(state).filter(i => thirsty(state, i) || feel(state, i) === 'soaked' || ['ripe', 'over'].includes(phaseOf(stripOf(state, i), state.day))).length;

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
