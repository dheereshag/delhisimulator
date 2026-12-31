import { mine as farmland } from '../../../game/life/farm.ts';
import { has } from '../../../game/life/farm/house.ts';
import { heldOf, HOME_IDS, HOMES, isForSale, propertyOf, type HomeId } from '../../../game/life/property.ts';
import type { SimState } from '../../../game/types.ts';
import { el, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { cutaway } from './kit.ts';

function standing(state: SimState, id: HomeId): string {
  if (propertyOf(state).home === id) return 'You live here';
  if (id === 'farmhouse') return has(state, 'room') ? 'Built. The bed there is yours' : farmland(state) ? 'The land is yours. Build it in the Farm app' : 'Needs land first, in the Farm app';
  const held = heldOf(state, id);
  if (held) return held.how === 'own' ? held.lodger ? 'Yours, with a tenant in it' : 'Yours, and empty' : 'You have the keys';
  const { rent, price } = HOMES[id];
  if (!price) return `${rupees(rent)} for 30 days`;
  return rent ? `${rupees(price)}, or ${rupees(rent)} for 30 days` : `About ${rupees(price)}`;
}

/** The whole ladder as one tall building with its front off. His own floor has the light on. */
export function ladderPage({ state, refresh }: AppContext, open: (id: HomeId) => void): HTMLElement {
  const floors = [...HOME_IDS].reverse().map(id => {
    const { name, about } = HOMES[id];
    const button = el('button', '', isForSale(id) ? cutaway(id, 46) : el('span', `homes-painted is-${id}`),
      el('span', 'homes-floor-text', el('strong', '', name), el('span', '', about), el('em', '', standing(state, id))));
    button.type = 'button';
    button.dataset.key = 'floor-' + id;
    button.disabled = !isForSale(id);
    button.addEventListener('click', () => { open(id); refresh(); });
    const item = el('li', propertyOf(state).home === id ? 'is-lit' : '', button);
    return item;
  });
  return el('div', '', el('ol', 'homes-tower', ...floors), el('p', 'homes-pavement', 'Uttam Nagar. The rent is due and so is the monsoon.'));
}
