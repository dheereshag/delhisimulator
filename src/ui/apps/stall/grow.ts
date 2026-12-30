import { canUpgrade, moveCost, paintable, welcomeAt } from '../../../game/life/stall/owner.ts';
import { has, PER_THING, PITCHES, rentOf, UPGRADES, type SpotId, type UpgradeId } from '../../../game/life/stall/gear.ts';
import { stallOf } from '../../../game/life/stall/trade.ts';
import { formatClock } from '../../../game/simulation.ts';
import { button, el, row, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { note, title } from './parts.ts';

function item(id: UpgradeId, { state, run }: AppContext): HTMLElement {
  const { name, price, does } = UPGRADES[id];
  return row('stall-' + id, name, does, has(stallOf(state), id) ? el('span', 'text-[11px] font-bold', 'Yours')
    : button(rupees(price), () => run('stall:upgrade', id), { disabled: !canUpgrade(state, id), primary: true, className: 'shrink-0' }));
}

/** The painter does capitals and digits. */
function naming({ state, run }: AppContext): HTMLElement | null {
  const stall = stallOf(state);
  if (!has(stall, 'sign')) return null;
  const input = el('input', 'min-w-0 flex-1 rounded-lg border-2 border-ink bg-white px-2 py-1 text-sm font-bold tracking-wide uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink');
  input.value = stall.name;
  input.maxLength = 12;
  input.setAttribute('aria-label', 'Name on the sign');
  const form = el('form', 'flex gap-1.5', input, button('Paint it', () => form.requestSubmit(), { primary: true }));
  // The phone closes on P, and names have a P in them.
  input.addEventListener('keydown', event => { if (event.code !== 'Escape') event.stopPropagation(); });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (paintable(input.value)) run('stall:name', input.value);
  });
  return el('section', 'grid gap-1.5 rounded-xl bg-white/60 p-2', el('div', 'text-xs font-bold', 'The name on the sign'), form, note('Up to 12 letters and numbers.', '!px-0'));
}

function pitch(id: SpotId, { state, run }: AppContext): HTMLElement {
  const stall = stallOf(state);
  const { name, blurb, from, to, known } = PITCHES[id];
  const cost = moveCost(state, id);
  const here = stall.spot === id;
  const welcome = welcomeAt(state, id);
  const end = here ? el('span', 'text-[11px] font-bold', 'Here now') : welcome && button(`Move, ${rupees(cost)}`, () => run('stall:move', id), { disabled: state.balanceInr < cost, className: 'shrink-0' });
  const rent = rentOf({ spot: id, upgrades: stall.upgrades });
  const detail = `${blurb} Open ${formatClock(from * 60)} to ${formatClock(to * 60)}. Rent ${rupees(rent)} a day.${welcome ? '' : ` They want to have heard of you first: ${Math.round(stall.reputation)} of ${known}.`}`;
  return row(null, name, detail, end);
}

export function growTab(context: AppContext): (HTMLElement | null)[] {
  const ids = Object.keys(UPGRADES) as UpgradeId[];
  const { upgrades } = stallOf(context.state);
  return [
    naming(context), ...ids.filter(id => !upgrades.includes(id)).map(id => item(id, context)),
    note(`Everything you add takes up road, and costs ${rupees(PER_THING)} a day more in rent.`),
    title('Where it stands'), ...(Object.keys(PITCHES) as SpotId[]).map(id => pitch(id, context)),
    upgrades.length ? title('Already yours') : null, ...ids.filter(id => upgrades.includes(id)).map(id => item(id, context)),
  ];
}
