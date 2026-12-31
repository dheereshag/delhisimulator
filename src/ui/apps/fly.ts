import './fly/fly.css';
import { companyTrip } from '../../game/life/flights/fares.ts';
import { cabTime } from '../../game/life/flights/hall.ts';
import { PLANE_IDS, PLANES } from '../../game/life/flights/sky.ts';
import { flightsOf, ticketOf } from '../../game/life/flights/state.ts';
import type { SimState } from '../../game/types.ts';
import { el, keepFocus } from '../dom.ts';
import type { PhoneApp } from './app.ts';
import { pass } from './fly/pass.ts';
import { search } from './fly/search.ts';

/** Planes over the fence at the end of the runway, by their tails. */
function notebook(state: SimState): HTMLElement {
  const { spotted } = flightsOf(state);
  return el('details', 'fly-book', el('summary', '', `Seen from the fence: ${spotted.length} of ${PLANE_IDS.length}`),
    el('ul', '', ...PLANE_IDS.map(id => el('li', spotted.includes(id) ? '' : 'is-unseen', el('strong', '', spotted.includes(id) ? PLANES[id].name : 'Not yet'), spotted.includes(id) && el('span', '', PLANES[id].line)))),
    spotted.length < PLANE_IDS.length && el('p', 'fly-small', 'The road along the forest, south-west, where the wall is low. Some only come at night, one only on Sundays.'));
}

let open = false;

export const flyApp: PhoneApp = {
  id: 'fly',
  name: 'Garuda Lite',
  icon: 'fly-tail',
  color: '#f2b33d',
  badge: state => Number(!!companyTrip(state)) + Number(cabTime(state)),
  render: context => {
    const { state } = context;
    const ticket = ticketOf(state);
    const book = notebook(state) as HTMLDetailsElement;
    book.open = open;
    book.addEventListener('toggle', () => { open = book.open; });
    const root = el('div', 'fly', el('div', 'fly-brand', el('strong', '', 'Garuda Lite'), el('span', '', 'You sit. We fly. The rest is extra.')), ticket ? pass(ticket, context) : search(context), book);
    keepFocus(root);
    return root;
  },
};
