import { PLAN_IDS, type PlanId } from '../../game/life/gym.ts';
import { OFFERS, PLANS, type Offer } from '../../game/life/gym/houses.ts';
import { hasRead } from '../../game/life/gym/membership.ts';
import { el, rupees } from '../dom.ts';
import { loanActs, memberActs, payAct, planKeys, press, priceOf, receipt, standingLine } from './plans.ts';
import type { Sheet, SheetContext } from './sheet.ts';

const TURNS = [-7, 5, -3];
const COLORS = ['#c92368', '#b4520b', '#7a2fa0'];

/** FitTown: three laminated promises, and what is under them. */
export function offers(ctx: SheetContext): Sheet {
  let plan: PlanId = 'month';
  const choose = (next: PlanId): void => {
    plan = next;
    ctx.refresh();
  };
  const star = ({ id, big, small, truth }: Offer, i: number): HTMLElement => {
    if (hasRead(ctx.state(), id)) return el('div', 'offer is-peeled', el('p', 'offer-truth', truth));
    const burst = press({ key: `peel:${id}`, label: big, note: small, run: () => ctx.run('gym:peel', id) }, 'offer-star');
    burst.style.setProperty('--turn', `${TURNS[i]}deg`);
    burst.style.setProperty('--burst', COLORS[i]);
    burst.setAttribute('aria-label', `${big} ${small}. Peel it off`);
    return el('div', 'offer', burst);
  };
  const price = (id: PlanId): HTMLElement => {
    const { label, days } = PLANS[id];
    const now = priceOf(ctx.state(), ctx.house, id);
    const row = el('button', 'offer-price', el('b', '', label), el('span', '', days === 1 ? '1 day' : `${days} days`), el('s', '', rupees(now * 2)), el('strong', '', rupees(now)));
    row.type = 'button';
    row.dataset.key = id;
    row.setAttribute('aria-pressed', String(id === plan));
    row.addEventListener('click', () => choose(id));
    return row;
  };
  const rows = (): HTMLElement[] => receipt(ctx.state(), ctx.house, plan).slice(1).map(([label, amount]) => el('p', 'offer-off', `${label} · ${rupees(amount)}`));
  return {
    label: 'Membership at FitTown', look: 'offers', key: planKeys(() => plan, choose),
    render: () => [
      el('header', '', el('h2', '', 'FITTOWN'), el('p', '', standingLine(ctx.state(), ctx.house) ?? 'Your best self, upstairs')),
      el('div', 'offer-stars', ...OFFERS.map(star)),
      el('div', 'offer-prices', ...PLAN_IDS.map(price), ...rows()),
      el('div', 'gym-acts', press(payAct(ctx, plan), 'is-main'), ...loanActs(ctx, plan).map(act => press(act)), ...memberActs(ctx).map(act => press(act))),
    ],
  };
}
