import { paintPaper } from '../../../game/art/passport/documents.ts';
import { figureOf } from '../../../game/life/body.ts';
import { expected, linesOf, missing, NEEDS, outdatedCopies, PAPER, PRICES, answerFor, type NeedId } from '../../../game/life/papers/folder.ts';
import { holds, paperOf, papersOf, type PaperId } from '../../../game/life/papers.ts';
import type { SimState } from '../../../game/types.ts';
import { el, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { act, note, picture, plain, title } from './kit.ts';

let open: PaperId | null = null;

const DAMP = ['', 'A little damp', 'Wet at the edges', 'Soaked'] as const;

function sleeve({ state, run, refresh }: AppContext): HTMLElement {
  const { order, damp } = papersOf(state);
  if (!order.length) return el('div', 'sleeve', el('p', '', 'Empty. It smells new, and of nothing.'));
  const at = Math.max(0, order.indexOf(open ?? order[0]));
  const id = order[at];
  const go = (by: number) => (): void => {
    open = order[(at + by + order.length) % order.length];
    refresh();
  };
  const move = (by: number, label: string): HTMLButtonElement => {
    const button = plain(`move:${by}`, label, () => {
      open = id;
      run('papers:move', `${id}|${by}`);
    });
    button.disabled = by < 0 ? at === 0 : at === order.length - 1;
    return button;
  };
  const lines = linesOf(state, id);
  const paper = paintPaper(id, lines, figureOf(state), { damp, stain: paperOf(state, id)!.flaw === 'stain' });
  return el('div', 'sleeve',
    picture(paper, 2, `${PAPER[id].name}: ${lines.join('. ')}`),
    el('strong', '', PAPER[id].name), el('p', '', PAPER[id].note), damp > 0 && el('p', '', DAMP[damp]),
    order.length > 1 && el('nav', '', plain('sleeve:back', 'Back', go(-1)), el('span', '', `${at + 1} of ${order.length}`), plain('sleeve:on', 'Next', go(1))),
    order.length > 1 && el('nav', '', move(-1, 'Move forward'), move(1, 'Move back')));
}

/** Where each thing comes from, for whoever has not asked yet. */
const SOURCES: Record<NeedId, string> = {
  identity: 'In the trunk under the bed, at home.',
  born: 'The school certificate is with Mum. The records window at the Permit House has the birth certificate.',
  address: 'Sushma aunty can sign a rent agreement, though she does not like paper. The bank can print a passbook.',
  photos: `Always Right, the kiosk at the Permit House, ${rupees(PRICES.photos)}.`,
  copies: 'Always Right as well. Copy last: a paper that comes later needs its own.',
};

function needs(state: SimState): HTMLElement {
  const open = missing(state);
  return el('ul', 'needs', ...NEEDS.map(({ id, label }) => {
    const met = !open.includes(id);
    const by = answerFor(state, id);
    const text = by ? id === 'copies' && outdatedCopies(state) ? 'Older than one of the papers. Copy again' : PAPER[by].name : SOURCES[id];
    return el('li', met ? 'is-met' : 'is-open', el('b', '', met ? '✓' : '!'), el('div', '', el('strong', '', label), el('div', 'papers-note', text)));
  }));
}

const arriving = (state: SimState, id: PaperId): string | undefined => {
  const day = expected(state, id);
  return day === null ? undefined : `Comes on day ${day}`;
};

function requests({ state, run }: AppContext): HTMLElement | null {
  if (state.brokenPhone) return note('The phone cannot call anybody at the moment.');
  const maa = arriving(state, 'certificate');
  const bank = arriving(state, 'passbook');
  const wrong = paperOf(state, 'passbook')?.flaw === 'name';
  return el('section', '', title('Ask somebody'),
    !holds(state, 'certificate') && act({ key: 'maa', label: 'Ask Mum for the school certificate', note: maa ?? `Post ${rupees(PRICES.post)}, two days. There will be sweets in it`, disabled: !!maa || state.balanceInr < PRICES.post, run: () => run('papers:maa') }),
    (!holds(state, 'passbook') || wrong) && act({ key: 'bank', label: wrong ? 'Tell the bank how your name is spelt' : 'Ask the bank for a stamped passbook', note: bank ?? 'Free, tomorrow', disabled: !!bank, run: () => run('papers:bank') }));
}

export function folderTab(context: AppContext): HTMLElement {
  const { state } = context;
  const { stage, folder } = papersOf(state);
  const asking = stage === 'paid' || stage === 'booked';
  return el('div', '', title('In the folder'), sleeve(context), !folder && papersOf(state).order.length > 0 && note(`It is a paper folder. Rain goes through it. A plastic one costs ${rupees(30)} at the kiosk.`),
    asking && title('What Counter B asks for'), asking && needs(state), asking && requests(context),
    stage === 'none' && note('Counter B will ask for five things. The list comes with the file.'));
}
