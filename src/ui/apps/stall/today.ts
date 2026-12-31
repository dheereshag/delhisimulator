import { eventNow } from '../../../game/life/stall/events.ts';
import { helperOf, pitchOf } from '../../../game/life/stall/gear.ts';
import { forecast, inTheTin, lastWeek, staffed, stallOf } from '../../../game/life/stall/trade.ts';
import type { Stall } from '../../../game/life/stall.ts';
import { formatClock } from '../../../game/simulation.ts';
import type { SimState } from '../../../game/types.ts';
import { button, el, icon, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { note, title } from './parts.ts';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const TALL = 46;

/** Who is behind the counter at this moment. */
export function status(state: SimState): string {
  const stall = stallOf(state);
  const { from, to } = pitchOf(stall);
  const hour = Math.floor(state.minuteOfDay / 60);
  if (hour < from || hour >= to || stall.till.day > state.day) return `Closed. Opens at ${formatClock(from * 60)}`;
  const helper = helperOf(stall);
  if (helper && staffed(stall, state.day, hour)) return stall.milk < 1 ? `${helper.name} is there, without milk` : `Open. ${helper.name} is pouring`;
  return helper ? `${helper.name} is not there now` : 'No helper at the counter';
}

function soFar(state: SimState): HTMLElement {
  const stall = stallOf(state);
  const figure = (value: string, label: string): HTMLElement => el('div', 'leading-tight', el('div', 'font-hud text-2xl', value), el('div', 'text-[11px]', label));
  const expected = stall.staff ? `About ${forecast(state, state.day)} cups on a day like this` : 'It sells while you stand there. A helper would sell all day';
  return el('section', 'grid gap-1.5 rounded-xl bg-white/60 p-2.5',
    el('div', 'grid grid-cols-3 gap-2', figure(String(Math.round(stall.till.cups)), 'cups today'), figure(rupees(inTheTin(stall)), 'in the tin'), figure(String(Math.floor(stall.milk)), 'cups of milk left')),
    note(stall.till.missed > 4 ? `${Math.round(stall.till.missed)} people left without chai today.` : expected + '.', '!px-0'));
}

function news(context: AppContext): HTMLElement | null {
  const now = eventNow(context.state);
  if (!now) return null;
  return el('section', 'flex items-center gap-2 rounded-xl border-2 border-ink bg-[#ffe9c4] p-2', icon('stall-cart', 'size-7'),
    el('p', 'flex-1 text-xs leading-tight font-bold', now.event.news, el('span', 'block text-[11px] font-normal', 'Go there before it closes.')),
    button('Show me', () => {
      context.run('stall:find');
      context.close();
    }, { primary: true }));
}

function column({ day, profit, cups }: Stall['ledger'][number], most: number): HTMLElement {
  const height = Math.max(2, Math.round(Math.abs(profit) / most * TALL));
  const block = el('div', `mx-auto w-5 ${profit < 0 ? 'rounded-b bg-[#c0392b]' : 'rounded-t bg-cart'}`);
  block.style.height = height + 'px';
  const top = el('div', 'flex flex-col justify-end text-center text-[10px] tabular-nums', profit >= 0 && String(Math.round(profit)), profit >= 0 && block);
  top.style.height = TALL + 14 + 'px';
  const element = el('div', '', top, el('div', 'border-t border-ink/60'), profit < 0 && el('div', 'text-center text-[10px] tabular-nums', block, `−${Math.round(-profit)}`), el('div', 'text-center text-[10px]', DAYS[day % 7]));
  element.title = `${cups} cups`;
  return element;
}

function week(stall: Stall): HTMLElement[] {
  const lines = lastWeek(stall);
  if (!lines.length) return [];
  const most = Math.max(200, ...lines.map(({ profit }) => Math.abs(profit)));
  const sum = Math.round(lines.reduce((total, { profit }) => total + profit, 0));
  const chart = el('div', 'grid grid-cols-7 rounded-xl bg-white/60 p-2', ...lines.map(line => column(line, most)));
  chart.setAttribute('role', 'img');
  chart.setAttribute('aria-label', 'Profit by day: ' + lines.map(({ day, profit }) => `${DAYS[day % 7]} ${Math.round(profit)}`).join(', '));
  return [title(lines.length === 1 ? 'Yesterday, in rupees' : `Last ${lines.length} days, ${sum < 0 ? '−' : ''}${rupees(Math.abs(sum))} clear`), chart];
}

function talk({ reviews, reputation, boost }: Stall, day: number): HTMLElement[] {
  const known = reputation > 75 ? 'People give directions by your stall.' : reputation > 50 ? 'People cross the road for it.' : reputation > 30 ? 'The regulars have started to nod.' : 'Not many people know about it yet.';
  return [
    title('What people say'),
    note(boost && boost.until >= day ? `${known} ${boost.why} ${boost.factor >= 1 ? 'brings more of them' : 'keeps some away'} for now.` : known),
    ...reviews.slice(0, 4).map(({ who, stars, text }) => el('blockquote', 'rounded-xl bg-white/60 px-2.5 py-1.5 text-[11px] leading-snug',
      el('div', 'flex justify-between font-bold', who, el('span', 'text-[#8a4b00]', '★'.repeat(stars) + '☆'.repeat(5 - stars))), text)),
  ];
}

export function todayTab(context: AppContext): (HTMLElement | null)[] {
  const stall = stallOf(context.state);
  return [news(context), soFar(context.state), ...week(stall), ...talk(stall, context.state.day)];
}
