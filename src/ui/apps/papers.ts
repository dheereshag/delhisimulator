import './papers/papers.css';
import { issued, papersOf } from '../../game/life/papers.ts';
import { running } from '../../game/life/papers/complaints.ts';
import { windowOpen } from '../../game/life/papers/form.ts';
import type { SimState } from '../../game/types.ts';
import { el, keepFocus } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';
import { booklet } from './papers/booklet.ts';
import { complaintTab } from './papers/complaintTab.ts';
import { fileTab } from './papers/fileTab.ts';
import { folderTab } from './papers/folderTab.ts';
import { plain } from './papers/kit.ts';
import { leaveForm } from './papers/portal.ts';
import { stopWatching } from './papers/slots.ts';
import { visaTab } from './papers/visaTab.ts';

interface Tab { name: string; render: (context: AppContext) => HTMLElement; waiting?: (state: SimState) => number }

/** Something in the complaints wants an answer from him. */
const answers = (state: SimState): number => running(state).filter(({ step }) => step === 'resolved' || step === 'reopened').length;
const slots = (state: SimState): number => Number(papersOf(state).stage === 'paid' && windowOpen(state.minuteOfDay));

const TABS = {
  passport: { name: 'Passport', render: booklet },
  file: { name: 'File', render: fileTab, waiting: slots },
  folder: { name: 'Folder', render: folderTab },
  visas: { name: 'Visas', render: visaTab },
  complaints: { name: 'Complaints', render: complaintTab, waiting: answers },
} satisfies Record<string, Tab>;
type TabId = keyof typeof TABS;

let shown: TabId | null = null;

function tabs(ids: readonly TabId[], now: TabId, { state, refresh }: AppContext): HTMLElement {
  const list = el('div', 'papers-tabs', ...ids.map(id => {
    const { name, waiting }: Tab = TABS[id];
    const tab = plain(`tab:${id}`, name, () => {
      shown = id;
      leaveForm();
      stopWatching();
      refresh();
    }, 'papers-tab');
    const count = waiting?.(state) ?? 0;
    if (count) tab.append(el('b', '', String(count)));
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', String(id === now));
    return tab;
  }));
  list.setAttribute('role', 'tablist');
  return list;
}

export const papersApp: PhoneApp = {
  id: 'papers',
  name: 'Papers',
  icon: 'papers-passport',
  color: '#d3b27a',
  badge: state => answers(state) + slots(state),
  render: context => {
    const has = issued(context.state);
    const ids = (Object.keys(TABS) as TabId[]).filter(id => has ? true : id !== 'passport');
    const now = shown && ids.includes(shown) ? shown : has ? 'passport' : 'file';
    const page = TABS[now].render(context);
    page.classList.add('papers-page');
    const root = el('div', 'papers', tabs(ids, now, context), el('div', 'papers-sheet', page));
    keepFocus(root);
    return root;
  },
};
