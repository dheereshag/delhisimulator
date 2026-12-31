import { FILE_NUMBER, papersOf, type Papers, type Stage } from '../../../game/life/papers.ts';
import { asleep, SLEEPS } from '../../../game/life/papers/police.ts';
import { clash, missing, NEEDS } from '../../../game/life/papers/folder.ts';
import { formatClock } from '../../../game/simulation.ts';
import type { SimState } from '../../../game/types.ts';
import { el, icon } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { act, note, title } from './kit.ts';
import { beforeForm, inPortal, portal, startForm } from './portal.ts';
import { appointments, isWatching } from './slots.ts';

/** The desks that one file lies on, in this order. */
const STOPS: readonly { stages: readonly Stage[]; name: string; here: (papers: Papers, state: SimState) => string }[] = [
  { stages: ['none'], name: 'The online form', here: () => 'It has not been written yet' },
  { stages: ['paid', 'booked'], name: 'The Permit House', here: ({ slot }) => slot ? `Day ${slot.day} at ${formatClock(slot.minute)}. The guard lets people in from an hour before` : 'An appointment, and a folder with everything in it' },
  { stages: ['granted'], name: 'Your own gate', here: ({ due, guest }, { day }) => guest?.day === day ? 'The constable comes today, between ten and four' : `A constable comes on day ${due}. Somebody has to be at home` },
  { stages: ['reported'], name: 'The verification cell', here: ({ due }, state) => asleep(state) ? `Asleep under other files. Wake it at the hut beside the Permit House, or wait until day ${due + SLEEPS}` : 'It arrived today, and it lies down first' },
  { stages: ['printing'], name: 'The printing machine', here: ({ due }) => `Until day ${due}` },
  { stages: ['posted'], name: 'The postman', here: ({ unmet }) => unmet >= 2 ? 'He has left it with Sushma aunty' : 'Between eleven and one, at your gate, for a signature' },
  { stages: ['issued'], name: 'Your pocket', here: ({ number }) => `Number ${number}` },
];

function route(state: SimState): HTMLElement {
  const papers = papersOf(state);
  const at = STOPS.findIndex(({ stages }) => stages.includes(papers.stage));
  return el('ol', 'route', ...STOPS.map(({ name, here }, i) => {
    if (i !== at) return el('li', i < at ? 'is-past' : '', name);
    const stop = el('li', 'is-here', icon('papers-folder'), el('strong', '', name), el('p', 'papers-note', here(papers, state)));
    stop.setAttribute('aria-current', 'step');
    return stop;
  }));
}

function slip({ slip: gaps, failed }: Papers): HTMLElement | null {
  if (!gaps.length) return null;
  return el('section', '', title(failed > 1 ? `Exit slip, number ${failed}` : 'Exit slip'), el('ul', 'list-disc pl-4', ...gaps.map(gap => el('li', '', gap))));
}

function readiness(state: SimState): string {
  const gaps = missing(state);
  if (gaps.length) return `The folder has ${NEEDS.length - gaps.length} of the ${NEEDS.length} things that Counter B asks for.`;
  return clash(state) ? 'The folder is full, but one paper in it spells the name differently.' : 'The folder is complete.';
}

export function fileTab(context: AppContext): HTMLElement {
  const { state, refresh } = context;
  const papers = papersOf(state);
  if (papers.stage === 'none') {
    if (inPortal()) return portal(context);
    return el('div', '', title('No file yet'), note('A passport takes one to two weeks, one constable and one postman. It begins on a website.'), note(beforeForm(papers.thrown)),
      act({ key: 'form', label: 'Open Passport Online', note: '₹2,500 at the end', main: true, run: () => { startForm(); refresh(); } }), title('Where it will go'), route(state));
  }
  if (isWatching()) return el('div', '', appointments(context, false));
  const booking = papers.stage === 'paid' || papers.stage === 'booked';
  return el('div', '', title(`File ${FILE_NUMBER}`), route(state), slip(papers),
    booking && note(readiness(state)),
    papers.slot && note('A day off for it: Work app, leave, “passport”.'),
    booking && appointments(context, papers.slot !== null));
}
