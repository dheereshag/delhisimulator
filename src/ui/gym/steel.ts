import { PLAN_IDS, type PlanId } from '../../game/life/gym.ts';
import { PLANS } from '../../game/life/gym/houses.ts';
import { el, rupees } from '../dom.ts';
import { hand } from './hand.ts';
import { loanActs, memberActs, payAct, planKeys, press, priceOf, receipt, standingLine } from './plans.ts';
import type { Sheet, SheetContext } from './sheet.ts';

const CHALK = '#efe9da';
const DUST = '#a8a49a';

/** Popular: chalk on a plate that used to be part of a water tank. */
export function steel(ctx: SheetContext): Sheet {
  let plan: PlanId = 'month';
  const choose = (next: PlanId): void => {
    plan = next;
    ctx.refresh();
  };
  const rate = (id: PlanId): HTMLElement => {
    const { label, days } = PLANS[id];
    const row = el('button', 'steel-rate', hand(label, { color: CHALK, size: 4 }), hand(days === 1 ? 'one day' : `${days} days`, { color: DUST }), hand(rupees(priceOf(ctx.state(), ctx.house, id)), { color: CHALK, size: 4 }));
    row.type = 'button';
    row.dataset.key = id;
    row.setAttribute('aria-pressed', String(id === plan));
    row.addEventListener('click', () => choose(id));
    return row;
  };
  const off = (): HTMLElement | false => {
    const cut = receipt(ctx.state(), ctx.house, plan).find(([, amount]) => amount < 0);
    return !!cut && hand(`${cut[0]}: ${rupees(-cut[1])} off`, { color: DUST });
  };
  return {
    label: 'Rates at Popular Welding Works', look: 'steel', key: planKeys(() => plan, choose),
    render: () => [
      el('header', '', hand('Rates', { color: CHALK, size: 6 }), standingLine(ctx.state(), ctx.house) ? hand(standingLine(ctx.state(), ctx.house)!, { color: '#ffce7a', size: 4 }) : null),
      el('div', 'steel-rates', ...PLAN_IDS.map(rate)),
      off(),
      el('div', 'gym-acts', press(payAct(ctx, plan), 'is-main'), ...loanActs(ctx, plan).map(act => press(act)), ...memberActs(ctx).map(act => press(act))),
      el('footer', '', hand('Nobody signs anything. Hari remembers.', { color: DUST })),
    ],
  };
}
