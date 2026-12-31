import { PRICES, SUPPLIES, type SupplyId } from '../../../game/life/stall/gear.ts';
import { forecast, forecastProfit, priceOn, stallOf } from '../../../game/life/stall/trade.ts';
import type { SimState } from '../../../game/types.ts';
import { weatherOn } from '../../../game/weather.ts';
import { el, icon, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { note, stepper, title } from './parts.ts';

const LABELLED = 4;

/** How many people would drink at each price, in chalk. */
function demand(state: SimState, day: number, price: number): HTMLElement {
  const steps = Array.from({ length: PRICES.to - PRICES.from + 1 }, (_, i) => PRICES.from + i);
  const cups = steps.map(step => forecast(state, day, step));
  const most = Math.max(1, ...cups);
  const chart = el('div', 'flex items-end gap-0.5', ...steps.map((step, i) => {
    const mark = el('div', `rounded-t-sm ${step === price ? 'bg-bulb' : 'bg-chalk/40'}`);
    mark.style.height = Math.max(2, Math.round(cups[i] / most * 40)) + 'px';
    return el('div', 'flex-1', mark, el('div', 'grid h-4 place-items-center text-[10px] text-chalk/90', i % LABELLED === 0 && String(step)));
  }));
  chart.setAttribute('role', 'img');
  chart.setAttribute('aria-label', 'Cups by price: ' + steps.map((step, i) => `₹${step}, ${cups[i]}`).join('; '));
  return chart;
}

function slate({ state, run }: AppContext): HTMLElement {
  const stall = stallOf(state);
  const day = state.day + 1;
  const profit = forecastProfit(state, day, stall.price);
  const promised = priceOn(stall, state.day);
  const { label, high } = weatherOn(day);
  return el('section', 'grid gap-2.5 rounded-lg border-4 border-[#8d6244] bg-slate p-2.5 text-chalk',
    el('div', 'flex items-center justify-between', el('span', 'text-sm font-bold', 'A cup of chai'),
      stepper('price', `₹${stall.price}`, stall.price, [PRICES.from, PRICES.to], price => run('stall:price', String(price)), 'text-bulb')),
    demand(state, day, stall.price),
    el('p', 'text-[11px] leading-snug', el('b', 'text-[13px]', `About ${forecast(state, day, stall.price)} cups tomorrow, ${profit < 0 ? '−' : ''}${rupees(Math.abs(profit))} clear.`), ` ${label}, up to ${Math.round(high)}°C. The bars show how many would drink at each price.`),
    promised < stall.price && el('p', 'text-[11px] text-bulb', `Until the price war is over, a cup costs ${rupees(promised)}.`));
}

function supply(id: SupplyId, { state, run }: AppContext): HTMLElement {
  const { name, unit, units, price, cups, most } = SUPPLIES[id];
  const stall = stallOf(state);
  const amount = stall.order[id];
  const left = Math.floor(stall[id]);
  const packs = `${amount} ${amount === 1 ? unit : units}`;
  const detail = id === 'milk' ? `${packs} every morning, ${rupees(price)} each. Good for one day` : `${packs} to keep, ${rupees(price)} each. Left for ${left} cups`;
  return el('div', 'flex items-center gap-2 rounded-xl bg-white/60 px-2 py-1.5', icon('stall-' + id, 'size-7'),
    el('div', 'min-w-0 flex-1 leading-tight', el('div', 'text-xs font-bold', `${name} for ${amount * cups} cups`), el('div', 'text-[11px]', detail)),
    stepper(id, String(amount), amount, [0, most], count => run('stall:order', `${id}:${count}`)));
}

/** Whether the order fits what tomorrow will probably bring. */
function advice(state: SimState): string {
  const { order } = stallOf(state);
  const cups = forecast(state, state.day + 1);
  const milk = order.milk * SUPPLIES.milk.cups;
  if (milk < cups * 0.95) return `That is milk for ${milk} cups, and about ${cups} people will come.`;
  if (milk > cups * 1.5 + SUPPLIES.milk.cups) return `About ${milk - cups} cups of milk will go down the drain at closing time.`;
  return 'That should be about right for tomorrow.';
}

export function shopTab(context: AppContext): HTMLElement[] {
  return [slate(context), title('What comes in the morning'), ...(['milk', 'tea', 'ginger'] as const).map(id => supply(id, context)), note(advice(context.state))];
}
