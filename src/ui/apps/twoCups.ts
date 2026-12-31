import { callOff, mayWarn, planSpot, planTitle, whenText } from '../../game/life/dating/diary.ts';
import { SOLO } from '../../game/life/dating/evening.ts';
import { kindOf } from '../../game/life/dating/kinds.ts';
import { womanOf } from '../../game/life/dating/people.ts';
import { mayGoAlone } from '../../game/life/dating/single.ts';
import { bondOf, committed, datingOf, unreadNotes, WOMAN_IDS, type WomanId } from '../../game/life/dating/state.ts';
import { rupees } from '../../game/format.ts';
import { friendOf, hearts } from '../../game/life/social.ts';
import type { SimState } from '../../game/types.ts';
import { el, keepFocus } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';
import { choice, face, press, stageText, type Context, type Page } from './twoCups/parts.ts';
import { askPage, personPage, thread, whenPage } from './twoCups/person.ts';
import { lookPage } from './twoCups/look.ts';
import { weddingPage } from './twoCups/wedding.ts';

let page: Page = { at: 'people' };

const known = (state: SimState): WomanId[] => WOMAN_IDS.filter(id => bondOf(state, id).stage !== 'stranger')
  .sort((a, b) => Number(committed(bondOf(state, b).stage)) - Number(committed(bondOf(state, a).stage)) || bondOf(state, b).dates - bondOf(state, a).dates);

function tabs({ state, go }: Context): HTMLElement {
  const { wedding, married } = datingOf(state);
  const all: [Page, string][] = [[{ at: 'people' }, 'People'], [{ at: 'look' }, 'Look around'], [{ at: 'alone' }, 'By yourself'], ...(wedding || married ? [[{ at: 'wedding' }, 'Wedding'] as [Page, string]] : [])];
  return el('nav', 'cups-tabs', ...all.map(([to, label]) => {
    const tab = press('', () => go(to), [label]);
    if (to.at === page.at) tab.setAttribute('aria-current', 'page');
    return tab;
  }));
}

function plans({ state, run }: Context): HTMLElement[] {
  const { plan } = datingOf(state);
  if (!plan) return [];
  return [el('div', 'cups-plan', el('b', '', planTitle(plan)), el('p', '', `${whenText(state.day, plan)}, ${planSpot(state, plan).name}`.replace(/^./, first => first.toUpperCase())),
    el('div', 'cups-row', press('cups-pick', () => run('dating:late'), [plan.late ? 'She knows' : 'I am running late'], !mayWarn(state)), press('cups-pick', () => run('dating:calloff'), ['Call it off'], callOff(state) === state)))];
}

function person(context: Context, id: WomanId): HTMLElement {
  const { state, go, run } = context;
  const fresh = unreadNotes(state, id);
  return press('cups-person', () => {
    go({ at: 'person', id });
    if (fresh) run('dating:read', id);
  }, [face(state, id), el('span', '', el('b', '', womanOf(id).name), `${womanOf(id).job}. ${stageText(state, id)}`), fresh > 0 && el('span', 'cups-new', String(fresh))]);
}

/** Neha is a friend. She would like to keep it that way, and says it better than he would have asked. */
function neha({ state, run }: Context): HTMLElement[] {
  if (!friendOf(state, 'neha').met || hearts(state, 'neha') < 3) return [];
  return datingOf(state).liked.includes('neha') ? [el('h3', '', 'Neha'), thread(state, 'neha')] : [press('cups-pick', () => run('dating:neha'), ['Ask Neha for a tea, as more than friends'])];
}

function peoplePage(context: Context): HTMLElement[] {
  const all = known(context.state);
  return [
    ...plans(context), ...all.map(id => person(context, id)),
    ...(all.length ? [] : [el('h2', '', 'Two cups, one of them empty'), el('p', '', 'There is nobody in here yet, and there is no hurry. People are mostly met by doing something else: at the station, in the park, on a road with a hole in it, at a village fair.')]),
    ...neha(context),
  ];
}

function alonePage({ state, run, close }: Context): HTMLElement[] {
  return [
    el('h2', '', 'One cup is also a good size'), el('p', '', 'All of this does you as much good by yourself. Nobody will ask who else is coming. Well. One waiter will.'),
    ...SOLO.map(id => {
      const { icon, name, cash, fun, minutes } = kindOf(id);
      const why = mayGoAlone(state, id);
      return choice(icon, name, why ?? `${rupees(-cash / 2)} · ${minutes} min · +${fun} fun`, () => { close(); run('dating:alone', id); }, !!why);
    }),
  ];
}

function screen(context: Context): HTMLElement[] {
  switch (page.at) {
    case 'person': return personPage(context, page.id);
    case 'ask': return askPage(context, page.id);
    case 'when': return whenPage(context, page.id, page.kind);
    case 'look': return [tabs(context), ...lookPage(context)];
    case 'alone': return [tabs(context), ...alonePage(context)];
    case 'wedding': return [tabs(context), ...weddingPage(context)];
    case 'people': return [tabs(context), ...peoplePage(context)];
  }
}

/** Another page begins at its top. */
function open(next: Page, { refresh }: AppContext): void {
  page = next;
  refresh();
  document.querySelector('.cups')?.closest('.phone-screen')?.scrollTo(0, 0);
}

export const twoCupsApp: PhoneApp = {
  id: 'cups', name: 'Two Cups', icon: 'dt-cups', color: '#cfdde2',
  news: state => unreadNotes(state) > 0,
  render: (context: AppContext) => {
    const root = el('div', 'cups', ...screen({ ...context, go: next => open(next, context) }));
    keepFocus(root);
    return root;
  },
};
