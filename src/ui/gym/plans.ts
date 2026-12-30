import { PLAN_IDS, type HouseId, type PlanId } from '../../game/life/gym.ts';
import { NOTICE, bill, daysLeft, discounts, freezeProblem, memberOf, objectProblem, standing, yearQuotes } from '../../game/life/gym/membership.ts';
import { HOUSES } from '../../game/life/gym/houses.ts';
import { affords } from '../../game/life/effects.ts';
import type { SimState } from '../../game/types.ts';
import { el, rupees } from '../dom.ts';
import type { SheetContext } from './sheet.ts';

export interface Act { key: string; label: string; note?: string; disabled?: boolean; run: () => void }

/** A button that remembers who it is, so that the focus can find it again. */
export function press({ key, label, note, disabled = false, run }: Act, className = ''): HTMLButtonElement {
  const button = el('button', `gym-act ${className}`, el('span', '', label), note && el('small', '', note));
  button.type = 'button';
  button.dataset.key = key;
  button.disabled = disabled;
  button.addEventListener('click', run);
  return button;
}

export const priceOf = (state: SimState, house: HouseId, plan: PlanId): number => bill(state, house, plan).total;

/** What it comes to, line by line. */
export function receipt(state: SimState, house: HouseId, plan: PlanId): [string, number][] {
  const { plan: price, joining, card, off } = bill(state, house, plan);
  const rows: [string, number][] = [['Membership', price]];
  if (joining) rows.push(['Joining fee', joining]);
  if (card) rows.push(['Door card', card]);
  if (off) rows.push([discounts(state, house).map(({ label }) => label).join(', '), -off]);
  return rows;
}

export function payAct({ house, state, run }: SheetContext, plan: PlanId): Act {
  const total = priceOf(state(), house, plan);
  const running = standing(state(), house) !== 'none' && memberOf(state(), house);
  return {
    key: 'pay', label: `${running ? 'Add it' : 'Pay'} · ${rupees(total)}`, disabled: !affords(state(), { cash: -total }),
    note: affords(state(), { cash: -total }) ? undefined : `You have ${rupees(state().balanceInr)}`, run: () => run('gym:join', `${house}:${plan}`),
  };
}

/** A year can be paid for after it is over. */
export function loanActs({ house, state, run }: SheetContext, plan: PlanId): Act[] {
  if (plan !== 'year' || memberOf(state(), house)?.loan) return [];
  return yearQuotes(state(), house).map(({ weeks, emi, down, refusal }) => ({
    key: `loan:${weeks}`, label: `${rupees(emi)} a week for ${weeks} weeks`, disabled: !!refusal,
    note: refusal ?? `${down ? `${rupees(down)} now. ` : ''}The year is eight weeks long.`, run: () => run('gym:loan', `${house}:${weeks}`),
  }));
}

/** What a member can do about being one. */
export function memberActs({ house, state, run, open }: SheetContext): Act[] {
  const now = state();
  const how = standing(now, house);
  if (how === 'none') return [];
  if (how === 'frozen') return [{ key: 'thaw', label: 'Thaw it', note: 'Give the spare days back and come in', run: () => run('gym:thaw', house) }];
  const { price, days } = HOUSES[house].freeze;
  const [cold, objection] = [freezeProblem(now, house), objectProblem(now, house)];
  const { leaving } = now.life.gym;
  const acts: Act[] = [];
  if (house === 'twentyfour' && leaving && !leaving.refundOn) acts.push({ key: 'form', label: 'Fill in the form for leaving', note: leaving.ref, run: () => open('form') });
  if (memberOf(now, house)!.plan !== 'day') acts.push({ key: 'freeze', label: `Freeze ${days} days · ${price ? rupees(price) : 'free'}`, note: cold ?? 'The days move to the end', disabled: !!cold, run: () => run('gym:freeze', house) });
  if (memberOf(now, house)!.renews) acts.push({ key: 'object', label: 'Object to the renewal', note: objection ?? `${NOTICE} days or more before the end`, disabled: !!objection, run: () => run('gym:object', house) });
  return acts;
}

export function standingLine(state: SimState, house: HouseId): string | null {
  const left = daysLeft(state, house);
  switch (standing(state, house)) {
    case 'member': return left === 1 ? 'Today is the last day' : `${left} days left`;
    case 'frozen': return 'Frozen. The door is not talking to you';
    case 'blocked': return 'Blocked. An instalment is late';
    default: return null;
  }
}

/** Arrow keys walk the list of plans, whatever it looks like. */
export function planKeys(current: () => PlanId, choose: (plan: PlanId) => void): (event: KeyboardEvent) => boolean {
  return ({ key }) => {
    const step = Number(key === 'ArrowDown') - Number(key === 'ArrowUp');
    if (!step) return false;
    choose(PLAN_IDS[(PLAN_IDS.indexOf(current()) + step + PLAN_IDS.length) % PLAN_IDS.length]);
    return true;
  };
}
