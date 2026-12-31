import { FORM, refundOf, wrongBoxes } from '../../game/life/gym/leaving.ts';
import { deskOpen } from '../../game/life/gym/houses.ts';
import { hasRead } from '../../game/life/gym/membership.ts';
import { el, rupees } from '../dom.ts';
import { hand } from './hand.ts';
import { press } from './plans.ts';
import type { Sheet, SheetContext } from './sheet.ts';

/** Form 18. Every box says something, and three of them mean it. */
export function form(ctx: SheetContext): Sheet {
  const ticked = new Set<string>();
  let stamp = '';
  const tick = (id: string): void => {
    if (!ticked.delete(id)) ticked.add(id);
    stamp = '';
    ctx.refresh();
  };
  const handIn = (): void => {
    const wrong = wrongBoxes(ticked).length;
    if (!wrong) {
      ctx.run('gym:handin');
      return ctx.close();
    }
    stamp = wrong === 1 ? 'One box is wrong. We may not say which' : `${wrong} boxes are wrong. We may not say which`;
    ctx.refresh();
  };
  const box = ({ id, text }: typeof FORM[number]): HTMLElement => {
    const input = el('input', '');
    input.type = 'checkbox';
    input.checked = ticked.has(id);
    input.dataset.key = id;
    input.addEventListener('change', () => tick(id));
    return el('label', 'form-box', input, el('span', '', text));
  };
  return {
    label: 'The form for leaving', look: 'form',
    render: () => {
      const state = ctx.state();
      const { leaving } = state.life.gym;
      const open = deskOpen(state.day, state.minuteOfDay);
      const share = hasRead(state, 'refund') ? 'seventy percent of the unused days. You showed them clause 19' : 'forty percent of the unused days, as a gesture';
      return [
        el('header', '', el('h2', '', 'Form 18 · Request to be missed'), el('p', '', 'Reference ', leaving && hand(leaving.ref, { color: '#26549a' }))),
        el('div', 'form-boxes', ...FORM.map(box)),
        el('p', 'form-money', `You will receive ${rupees(refundOf(state, ctx.house))}: ${share}.`),
        el('p', 'form-sign', 'Signed ', hand('Aman', { color: '#26549a', size: 4 })),
        el('p', 'form-stamp', stamp),
        el('div', 'gym-acts', press({ key: 'handin', label: 'Hand it in', note: open ? undefined : 'Forms are taken 11 to 4, Monday to Friday', disabled: !open, run: handIn }, 'is-main'), press({ key: 'close', label: 'Take it home and think', run: ctx.close })),
      ];
    },
  };
}
