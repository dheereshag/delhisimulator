import './work/work.css';
import { active, stageOf } from '../../game/career.ts';
import { answered } from '../../game/life/office/leave.ts';
import type { SimState } from '../../game/types.ts';
import { el } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';
import { filePage } from './work/file.ts';
import { jobsPage } from './work/jobs.ts';
import { leavePage } from './work/leave.ts';

const PAGES = { file: { label: 'File', page: filePage }, leave: { label: 'Leave', page: leavePage }, jobs: { label: 'Jobs', page: jobsPage } } as const;
type PageId = keyof typeof PAGES;
let open: PageId = 'file';
/** Without a job the adverts come first, until he looks elsewhere himself. */
let lookedFor: string | null = null;

/** Letters that want an answer: offers, silences and a refusal nobody has argued with. */
function waiting(state: SimState): number {
  const letters = active(state).filter((one) => ['offer', 'silence', 'now'].includes(stageOf(state, one))).length;
  return letters + state.life.office.requests.filter((one) => one.answer !== 'approved' && !one.anyway && !one.moves.length && one.from > state.day && answered(state, one)).length;
}

function tab(id: PageId, context: AppContext): HTMLElement {
  const button = el('button', `file-tab ${id === open ? 'is-open' : ''}`, PAGES[id].label);
  button.type = 'button';
  button.setAttribute('aria-pressed', String(id === open));
  button.addEventListener('click', () => {
    open = id;
    context.refresh();
  });
  return button;
}

export const workApp: PhoneApp = {
  id: 'work',
  name: 'Work',
  icon: 'job',
  color: '#b98d5b',
  badge: waiting,
  render: (context) => {
    const { company } = context.state.career;
    if (company !== lookedFor) open = company ? 'file' : 'jobs';
    lookedFor = company;
    const ids = (Object.keys(PAGES) as PageId[]).filter((id) => id !== 'leave' || context.state.career.company);
    return el('div', 'file-folder', el('nav', 'file-tabs', ...ids.map((id) => tab(id, context))), el('div', 'file-sheet', el('i', 'file-clip'), ...PAGES[open].page(context)));
  },
};
