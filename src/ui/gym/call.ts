import { answer, quoteClause, ring, tacticOf, type Call } from '../../game/life/gym/leaving.ts';
import { hasRead } from '../../game/life/gym/membership.ts';
import { el } from '../dom.ts';
import { press } from './plans.ts';
import type { Sheet, SheetContext } from './sheet.ts';

/** Where the form is, by how many answers it still needs. */
const FORM_IS = ['in your hand', 'on her desk', 'in the drawer', 'in a cupboard, behind a plant'];

/** Member Happiness. A boxing match in good manners. */
export function call(ctx: SheetContext): Sheet {
  let now: Call = ring(Math.random);
  const settle = (next: Call): void => {
    now = next;
    ctx.refresh();
  };

  const talking = (): HTMLElement[] => {
    const { says, replies } = tacticOf(now);
    const known = hasRead(ctx.state(), 'leaving');
    return [
      el('p', 'call-says', says),
      el('div', 'gym-acts call-replies', ...replies.map(({ text }, i) => press({ key: `reply:${i}`, label: text, run: () => settle(answer(now, i)) })),
        known && press({ key: 'clause', label: 'Read clause 18 to her', note: 'It is in your phone', run: () => settle(quoteClause(now)) }, 'is-main')),
    ];
  };
  const ended = (): HTMLElement[] => now.state === 'won'
    ? [el('p', 'call-says', 'The form is in your hand. It needs a number, and the number needs you, in person.'), el('div', 'gym-acts', press({ key: 'number', label: 'Write the number down', run: () => {
      ctx.run('gym:number');
      ctx.close();
    } }, 'is-main'))]
    : [el('p', 'call-says', 'Somehow you are still a member. She has thanked you for staying.'), el('div', 'gym-acts', press({ key: 'hangup', label: 'Put the phone down · try again tomorrow', run: ctx.close }, 'is-main'))];

  return {
    label: 'Calling Member Happiness', look: `call`,
    // Hanging up halfway is a call as well.
    closed: () => { if (!ctx.state().life.gym.leaving) ctx.run('gym:hangup'); },
    render: () => [
      el('header', '', el('span', 'call-line', 'Member Happiness'), el('span', 'call-notes', `Hold music: ${['none', 'one more verse', 'faint', 'far away'][Math.max(0, now.patience)]}`)),
      el('p', 'call-said', now.said),
      ...(now.state === 'talking' ? talking() : ended()),
      el('footer', '', `The form is ${FORM_IS[Math.max(0, now.resolve)]}.`),
    ],
  };
}
