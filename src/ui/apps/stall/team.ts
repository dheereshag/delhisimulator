import { canTreat, TREAT, willing } from '../../../game/life/stall/owner.ts';
import { HELPERS, helperOf, type Helper, type HelperId } from '../../../game/life/stall/gear.ts';
import { stallOf } from '../../../game/life/stall/trade.ts';
import { bar, button, el, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { face, note, title } from './parts.ts';

let leaving = false;

const feeling = (mood: number): string => mood > 75 ? 'Whistling' : mood > 50 ? 'Content' : mood > 35 ? 'Tired' : mood > 15 ? 'Fed up, slow and late' : 'About to leave';
const speed = ({ pace }: Helper): string => pace > 1.2 ? 'Fast' : pace < 0.9 ? 'Slow' : 'Steady';

function current(helper: Helper, context: AppContext): HTMLElement {
  const { state, run, refresh } = context;
  const { staff, till } = stallOf(state);
  const { mood, wage, off, since } = staff!;
  // After closing time the till, and everybody's plans, belong to tomorrow.
  const resting = off === till.day;
  const when = till.day > state.day ? 'tomorrow' : 'today';
  const days = state.day - since;
  return el('section', 'grid gap-2 rounded-xl bg-white/60 p-2.5',
    el('div', 'flex items-center gap-2', face(helper.look),
      el('div', 'min-w-0 flex-1 leading-tight', el('div', 'text-sm font-bold', helper.name), el('div', 'text-[11px]', `${rupees(wage)} a day. ${days ? `With you for ${days} ${days === 1 ? 'day' : 'days'}` : 'Started today'}`)),
      resting && el('span', 'text-[11px] font-bold', `Off ${when}`)),
    el('div', 'flex items-center gap-2 text-[11px]', el('span', '', feeling(mood)), bar(mood / 100, mood > 35 ? '#4f9a6c' : '#d4524a', 'h-1.5 bg-black/15')),
    note(helper.about, '!px-0'),
    leaving ? el('div', 'grid gap-1.5', el('p', 'text-xs font-bold', `Let ${helper.name} go? The counter stays empty until you hire somebody.`),
      el('div', 'flex gap-1.5', button('Let go', () => { leaving = false; run('stall:dismiss'); }), button('Keep', () => { leaving = false; refresh(); }, { primary: true })))
      : el('div', 'flex flex-wrap gap-1.5',
        button(`₹${TREAT} extra today`, () => run('stall:treat'), { disabled: !canTreat(state) }),
        button(when === 'today' ? 'Rest of today off' : 'Tomorrow off', () => run('stall:rest'), { disabled: resting }),
        button('Let go', () => { leaving = true; refresh(); })));
}

function candidate(id: HelperId, { state, run }: AppContext): HTMLElement {
  const helper: Helper = HELPERS[id];
  const hurt = !willing(state, id);
  return el('article', 'grid gap-1.5 rounded-xl bg-white/60 p-2',
    el('div', 'flex items-center gap-2', face(helper.look),
      el('div', 'min-w-0 flex-1 leading-tight', el('div', 'text-xs font-bold', helper.name), el('div', 'text-[11px]', `${rupees(helper.wage)} a day. ${speed(helper)}. ${helper.habit}`)),
      button('Hire', () => { leaving = false; run('stall:hire', id); }, { primary: !stallOf(state).staff, disabled: hurt })),
    note(hurt ? `${helper.name} left tired, and needs a few days before hearing your name again.` : helper.about, '!px-0'));
}

export function teamTab(context: AppContext): HTMLElement[] {
  const stall = stallOf(context.state);
  const helper = helperOf(stall);
  const others = (Object.keys(HELPERS) as HelperId[]).filter(id => id !== stall.staff?.id);
  return [
    helper ? current(helper, context) : note('A helper opens the stall every day and pours while you are at the office. The wage comes out of the tin at closing time.', '!text-xs'),
    title(helper ? 'Somebody else instead' : 'Looking for work'), ...others.map(id => candidate(id, context)),
  ];
}
