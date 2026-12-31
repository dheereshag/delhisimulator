import { marksAt, type Mark } from '../../game/life/gym/marks.ts';
import { HOUSES } from '../../game/life/gym/houses.ts';
import type { HouseId } from '../../game/life/gym.ts';
import { el } from '../dom.ts';
import { hand } from './hand.ts';
import { press } from './plans.ts';
import type { Sheet, SheetContext } from './sheet.ts';

const INK: Record<HouseId, { look: string; ink: string; faint: string; mine: string }> = {
  popular: { look: 'steel is-board', ink: '#efe9da', faint: '#a8a49a', mine: '#ffce7a' },
  fittown: { look: 'offers is-board', ink: '#2b2233', faint: '#6d4a69', mine: '#b31d5c' },
  twentyfour: { look: 'glass is-board', ink: '#e8fbff', faint: '#a3c5d3', mine: '#8ff0c0' },
};

/** Everybody's best, in everybody's own opinion of their handwriting. */
export function board(ctx: SheetContext): Sheet {
  const { look, ink, faint, mine } = INK[ctx.house];
  const row = ({ name, who, theirs, mine: his, beaten }: Mark): HTMLElement => el('tr', '',
    el('th', '', hand(name, { color: ink })), el('td', '', hand(`${who} ${theirs}`, { color: faint })), el('td', '', hand(his, { color: beaten ? mine : ink }), beaten && el('span', 'sr-only', 'beaten')));
  return {
    label: `Records at ${HOUSES[ctx.house].name}`, look,
    render: () => {
      const table = el('table', 'gym-board', el('thead', '', el('tr', '', el('th', ''), el('th', '', hand('to beat', { color: faint })), el('th', '', hand('you', { color: mine })))), el('tbody', '', ...marksAt(ctx.state(), ctx.house).map(row)));
      for (const head of table.querySelectorAll('tbody th')) head.setAttribute('scope', 'row');
      return [
        el('header', '', hand(ctx.house === 'fittown' ? 'Members' : 'Best of the house', { color: ink, size: 5 })), table,
        el('footer', '', hand('Only straight ones count.', { color: faint })),
        el('div', 'gym-acts', press({ key: 'close', label: 'Back to the floor', run: ctx.close }, 'is-main')),
      ];
    },
  };
}
