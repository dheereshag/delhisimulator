import { farmhouse, HOUSE_SIZE } from '../../../game/art/country/farmhouse.ts';
import { Pix } from '../../../game/art/pix.ts';
import { farmOf, mine } from '../../../game/life/farm.ts';
import { guests, has, HOUSE_STAGES, noParty } from '../../../game/life/farm/house.ts';
import type { SimState } from '../../../game/types.ts';
import { FRIENDS } from '../../../game/life/social.ts';
import { agendaOf } from '../../../game/systems/country/agenda.ts';
import { el, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { note, picture, press, title } from './kit.ts';

function portrait(state: SimState): HTMLElement {
  const { built, look, name, work } = farmOf(state).house;
  const pix = new Pix(HOUSE_SIZE.w, HOUSE_SIZE.h);
  farmhouse({ built, rising: work ? 0.5 : 0, look, name }).draw(pix, 0);
  pix.outline();
  return el('div', 'farm-portrait', picture(pix, 'Your house as it stands today'));
}

function stages(state: SimState): HTMLElement {
  const { built, work } = farmOf(state).house;
  return el('ol', 'farm-stages', ...HOUSE_STAGES.map(({ name, price, days, brings }, i) => {
    const now = work?.stage === i + 1;
    const status = i < built ? 'done' : now ? `ready in ${Math.max(1, work.readyOn - state.day)} ${work.readyOn - state.day > 1 ? 'days' : 'day'}` : `${rupees(price)}, ${days} ${days === 1 ? 'day' : 'days'}`;
    return el('li', i < built ? 'is-done' : now ? 'is-now' : '', el('strong', '', name), el('span', '', status), el('small', '', brings + '.'));
  }));
}

/** Eighteen letters, one of which will face the wrong way. */
function naming({ state, run }: AppContext): HTMLElement {
  const input = el('input');
  Object.assign(input, { type: 'text', maxLength: 18, value: farmOf(state).house.name, placeholder: 'No Hurry' });
  input.setAttribute('aria-label', 'Name of the house');
  input.dataset.key = 'name';
  // The game listens for letters as well.
  input.addEventListener('keydown', event => { event.stopPropagation(); });
  const form = el('form', 'farm-name', input, press('paint', 'Paint it', () => form.requestSubmit()));
  form.addEventListener('submit', event => {
    event.preventDefault();
    run('farm:name', input.value);
  });
  return form;
}

function company(state: SimState): string {
  const friends = guests(state).map(id => FRIENDS[id]);
  const who = friends.length ? `${friends.join(', ')} would come by bus.` : 'Nobody in the city likes you enough yet to sit in a bus for it. The villages come anyway.';
  return `${who} ${noParty(state) ? `${noParty(state)}.` : 'Light the fire in the yard to begin.'}`;
}

/** Why there is nothing to order here today. */
function notHis(state: SimState): string {
  const { plot } = agendaOf(state);
  if (farmOf(state).plot.owned && plot) return `${plot.title}. ${plot.detail}.`;
  return 'First a field, then a fence, then a wall. People who began with the roof are still looking for it.';
}

export function housePage(context: AppContext): HTMLElement {
  const { state } = context;
  if (!mine(state)) return el('div', '', el('h2', '', 'House'), note(notHis(state)), stages(state));
  return el('div', '',
    el('h2', '', farmOf(state).house.name || 'A house, eventually', el('small', '', 'Order from Meena or Suresh. In cash, or on a loan.')),
    has(state, 'room') && portrait(state), stages(state),
    has(state, 'room') && title('Name on the board'), has(state, 'room') && naming(context), has(state, 'room') && note('Meena’s daughter paints it. She does letters very well, except for one.'),
    has(state, 'garden') && title('An evening for everybody'), has(state, 'garden') && note(company(state)));
}
