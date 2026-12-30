import { HOLES } from '../../../game/art/country/plan.ts';
import { COUNCIL, caseOf, mended, roadPast, VOTES } from '../../../game/life/farm/road.ts';
import { agendaOf } from '../../../game/systems/country/agenda.ts';
import { villager } from '../../../game/systems/country/cast.ts';
import type { SimState } from '../../../game/types.ts';
import { el } from '../../dom.ts';
import { note, title } from './kit.ts';

/** Munni measures in rulers. After three rulers she writes something else. */
const DEPTHS: Record<string, string> = {
  gate: '14 cm', twins: '16 cm, twice', minister: 'deeper than science', duck: '3 ducks', exam: '19 cm, feels like 40', grandma: 'she knows', monday: '15 cm, comes back', milk: '1 litre a day',
};
const BOOK = { paid: 'opened with ₹ and tea', asked: 'answered in writing, with a stamp', witness: 'opened by a girl with a ruler' } as const;

function holes(state: SimState): HTMLElement {
  const { photos } = caseOf(state);
  return el('ol', 'farm-holes', ...HOLES.map(({ id, name }) => el('li', photos.includes(id) ? 'is-seen' : '', el('b', '', name), el('span', '', DEPTHS[id]), el('i', '', mended(state) ? 'gone' : photos.includes(id) ? 'photographed' : 'no picture yet'))));
}

function signatures(state: SimState): HTMLElement[] {
  const { signed, book } = caseOf(state);
  if (!roadPast(state, 'petition')) return [];
  return [
    title(`Petition, ${signed.length} of ${VOTES}`),
    el('p', 'farm-signed', ...COUNCIL.map(who => el('span', signed.includes(who) ? 'is-signed' : '', signed.includes(who) ? villager(who).name : 'not yet'))),
    ...(book ? [note(`Measurement book, page forty: ${BOOK[book]}. Built three times, on paper.`)] : []),
  ];
}

/** Volume one. There will not be a volume two. */
export function registerPage({ state }: { state: SimState }): HTMLElement {
  const { road } = agendaOf(state);
  if (!roadPast(state, 'holes')) return el('div', '', el('h2', '', 'Road'), note('From the lane to Yellowfield there are more holes than road. After school a girl sits next to them with a notebook, and counts.'));
  return el('div', '',
    el('h2', '', 'Register of holes', el('small', '', 'Kept by Munni, class five')), holes(state),
    road && note(`${road.title}. ${road.detail}.`), ...signatures(state), mended(state) && note('Closed. There is nothing to write. It looks very nice.'));
}
