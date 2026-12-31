import { asking, CHECKS, closed, FAULTS, HOMES, isForSale, LISTINGS, meetingAt, propertyOf, rentOf, shownToday, SHOWS, type FaultId, type HomeId, type Listing } from '../../../game/life/property.ts';
import type { SimState } from '../../../game/types.ts';
import { el, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { cutaway, press } from './kit.ts';

function visited(state: SimState, { id, faults }: Listing): HTMLElement | false {
  const seen = propertyOf(state).viewed[id];
  if (!seen) return false;
  const found = seen.found.filter((fault): fault is FaultId => faults.includes(fault as FaultId)).map(fault => FAULTS[fault].name.toLowerCase());
  const unseen = Object.keys(CHECKS).length - seen.checked.length;
  return el('p', 'homes-pencil', `Your notes, day ${seen.on}: ${found.length ? found.join(', ') : 'nothing wrong that you found'}. ${unseen} ${unseen === 1 ? 'thing' : 'things'} not tried.`);
}

function advert(context: AppContext, listing: Listing): HTMLElement {
  const { state, run } = context;
  const { id, home, title, address, claims } = listing;
  const rent = rentOf(listing);
  const waiting = meetingAt(state)?.id === id;
  const no = closed(state, listing) ?? (propertyOf(state).deal ? 'You have shaken hands on this one' : null);
  const [early, late] = [state.minuteOfDay < SHOWS.from, state.minuteOfDay >= SHOWS.to];
  const again = shownToday(state, listing) && !waiting;
  return el('li', 'homes-advert', cutaway(home, 104),
    el('h3', '', title), el('p', '', claims.map(({ says }) => says).join('. ') + '.'),
    el('p', 'homes-price', el('b', '', rupees(asking(listing))), rent ? ` or ${rupees(rent)} for 30 days` : ''),
    el('p', 'homes-where', `${address}. ${HOMES[home].rooms}.`), visited(state, listing),
    press('see-' + id, waiting ? early ? 'Bittu will be at the door' : 'Bittu is at the door' : 'Ask Bittu to show it', () => run('homes:see', id), { detail: no ?? (waiting ? `${early ? 'From nine' : 'He waits'} until eight this evening` : late ? 'He shows homes until eight' : again ? 'You have seen it today. Again tomorrow' : 'Today, free, with adjectives'), disabled: waiting || late || again || !!no, strong: true }));
}

export function marketPage(context: AppContext, only: HomeId | null, choose: (id: HomeId | null) => void): HTMLElement {
  const kinds = [null, ...new Set(LISTINGS.map(({ home }) => home))];
  const filter = el('div', 'homes-filter', ...kinds.map(id => {
    const button = press('kind-' + id, id ? HOMES[id].name.replace(' in Orchid Enclave', '') : 'All', () => { choose(id); context.refresh(); });
    button.setAttribute('aria-pressed', String(id === only));
    return button;
  }));
  return el('div', '', filter, el('ul', 'homes-adverts', ...LISTINGS.filter(({ home }) => !only || home === only || !isForSale(only)).map(listing => advert(context, listing))));
}
