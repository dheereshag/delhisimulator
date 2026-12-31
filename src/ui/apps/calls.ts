import { offersOf } from '../../game/life/missions.ts';
import { pressing, trouble } from '../../game/life/pressure.ts';
import { button, el } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';
import { cityPage } from './calls/city.ts';
import { filePage } from './calls/file.ts';
import { callsPage } from './calls/list.ts';

const PAGES = { calls: callsPage, file: filePage, city: cityPage } as const;
type PageId = keyof typeof PAGES;

let page: PageId = 'calls';

function tabs({ state, refresh }: AppContext): HTMLElement {
  const slips = trouble(state);
  const labels: Record<PageId, string> = { calls: 'Calls', file: slips ? `Your file · ${slips}` : 'Your file', city: 'The city' };
  return el('div', 'grid grid-cols-3 gap-1.5', ...(Object.keys(PAGES) as PageId[]).map(id => {
    const tab = button(labels[id], () => {
      page = id;
      refresh();
    }, { primary: page === id, className: 'text-center!' });
    tab.ariaPressed = String(page === id);
    return tab;
  }));
}

/** Who has rung, who would like a word, and what the city makes of it. */
export const callsApp: PhoneApp = {
  id: 'calls',
  name: 'Calls',
  icon: 'calls',
  color: '#bfe0bd',
  badge: state => offersOf(state).length + pressing(state).length,
  render: context => el('div', 'grid grid-cols-[minmax(0,1fr)] gap-1.5 p-2.5', tabs(context), ...PAGES[page](context)),
};
