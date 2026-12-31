import { papersOf } from '../../../game/life/papers.ts';
import { canApply, FEE, fieldsFor, MORE, PATIENCE, type Field } from '../../../game/life/papers/form.ts';
import { el, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { keyed, plain, whileShown } from './kit.ts';

/** What the button says each time somebody has to press it. Then the website stops believing him. */
const STAYING = ['I am still here', 'Still here', 'Yes. Here'] as const;
const LATE = 9;
const FINE = 4;

interface Session { page: number; left: number; stayed: number; error: string }

/** The sitting he is in the middle of. */
let session: Session | null = null;

export const inPortal = (): boolean => session !== null;
export const startForm = (): void => { session = { page: 0, left: PATIENCE, stayed: 0, error: '' }; };
export const leaveForm = (): void => { session = null; };

function header(leave: () => void): HTMLElement {
  const close = plain('portal:close', 'Close', leave);
  close.style.float = 'right';
  return el('header', '', close, el('strong', '', 'Passport Online'), 'Best viewed at 800 by 600');
}

function question(field: Field, now: Session, { refresh }: AppContext): HTMLElement {
  const pick = (i: number): void => {
    if (i === field.right) Object.assign(now, { page: now.page + 1, error: '' });
    else Object.assign(now, { left: now.left - FINE, error: field.wrong });
    refresh();
  };
  return el('div', 'portal-page',
    el('p', 'portal-ask', field.ask),
    el('div', 'portal-beside', el('small', '', field.beside[0]), field.beside[1]),
    el('div', 'portal-options', ...field.options.map((words, i) => plain(`portal:${i}`, words, () => pick(i)))),
    keyed('error', el('p', 'portal-error', now.error)));
}

function payment({ state, run }: AppContext): HTMLElement {
  const enough = canApply(state);
  const pay = plain('portal:pay', enough ? `Pay ${rupees(FEE)} and send` : `${rupees(FEE)} are needed, you have ${rupees(state.balanceInr)}`, () => {
    session = null;
    run('papers:form');
  }, 'portal-pay');
  pay.disabled = !enough;
  return el('div', 'portal-page', el('p', 'portal-ask', 'All six answers were accepted. Nobody has seen this page before.'), el('div', 'portal-beside', el('small', '', 'Fee'), 'Paid once. Whatever happens afterwards, it stays paid.'), pay);
}

/** Bars and seconds change by themselves, without building the page again under somebody's finger. */
function clock(now: Session, thrownOut: () => void): { bar: HTMLElement; stay: HTMLButtonElement } {
  const words = el('span', '');
  const rest = el('i', '');
  const bar = el('div', 'portal-clock', words, rest);
  const stay = plain('portal:stay', STAYING[now.stayed] ?? 'You have been here too long', () => {
    now.left += MORE;
    now.stayed++;
    stay.textContent = STAYING[now.stayed] ?? 'You have been here too long';
    show();
  }, 'portal-stay');
  const show = (): void => {
    words.textContent = `Your session ends in ${Math.max(0, Math.ceil(now.left))} s`;
    rest.style.setProperty('--left', `${Math.min(100, now.left / PATIENCE * 100)}%`);
    bar.classList.toggle('is-late', now.left < LATE);
    stay.style.visibility = now.left < LATE + 5 ? 'visible' : 'hidden';
    stay.disabled = now.stayed >= STAYING.length;
  };
  show();
  whileShown(bar, dt => {
    now.left -= dt;
    show();
    if (now.left <= 0 && session === now) thrownOut();
  });
  return { bar, stay };
}

export function portal(context: AppContext): HTMLElement {
  const now = session!;
  const field = fieldsFor(papersOf(context.state).thrown, context.state.life.body.name)[now.page];
  const leave = (): void => {
    session = null;
    context.refresh();
  };
  if (!field) return el('div', 'portal', header(leave), payment(context));
  const { bar, stay } = clock(now, () => {
    session = null;
    context.run('papers:expired');
    context.refresh();
  });
  const count = `Page ${now.page + 1} of 6`;
  return el('div', 'portal', header(leave), bar, el('p', 'px-2.5 pt-2', count), question(field, now, context), stay);
}

/** The door to it, with a memory of last time. */
export const beforeForm = (thrown: number): string => thrown ? `It has thrown you out ${['once', 'twice'][thrown - 1] ?? `${thrown} times`}. Everything you had typed is gone, and the questions have changed.` : 'Six pages, half a minute, one chance to look up what things are called. When it falls asleep, it forgets everything.';
