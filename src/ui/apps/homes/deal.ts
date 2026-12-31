import {
  billOf, clausesOf, dealIs, HELPERS, helpful, HOMES, listingOf, moveInCost, offers, propertyOf, SHARE, TOKEN, willing, witnesses, WITNESS_PRICE, type Deal,
} from '../../../game/life/property.ts';
import { weeklyPay } from '../../../game/life/loans.ts';
import { FRIENDS, type FriendId } from '../../../game/life/social.ts';
import { el, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { line, press, said } from './kit.ts';

const STEPS: ReadonlyArray<[Deal['step'], string]> = [['token', 'Deposit'], ['money', 'Money'], ['papers', 'Papers'], ['registry', 'Registry'], ['wait', 'Wait'], ['keys', 'Keys']];
/** Pays more of it himself today, if he would rather owe less. */
let more = false;

function progress({ step, how, listing }: Deal): HTMLElement {
  const steps = STEPS.filter(([id]) => how === 'rent' ? id === 'money' || id === 'keys' : id !== 'wait' || !!listingOf(listing)?.promise);
  const now = steps.findIndex(([id]) => id === step);
  return el('ol', 'homes-steps', ...steps.map(([, name], i) => {
    const item = el('li', i < now ? 'is-done' : '', name);
    if (i === now) item.setAttribute('aria-current', 'step');
    return item;
  }));
}

function token({ state, run }: AppContext): HTMLElement[] {
  const poor = state.balanceInr < TOKEN;
  return [
    said(`${rupees(TOKEN)}, and the pilot is told that it is gone.`, 'Bittu'),
    press('receipt', `Pay ${rupees(TOKEN)}, with a dated receipt`, () => run('homes:token', 'receipt'), { detail: '25 minutes, and three pens', disabled: poor, strong: true }),
    press('brothers', `Pay ${rupees(TOKEN)}, between brothers`, () => run('homes:token', 'brothers'), { detail: 'Quicker. There is nothing on paper', disabled: poor }),
  ];
}

function help({ state, run }: AppContext): HTMLElement | false {
  const people = HELPERS.filter(helper => helpful(state, helper));
  return people.length > 0 && el('section', '', el('h3', '', 'People who would help'), ...people.map(({ who, amount, says, string }) =>
    el('div', 'homes-help', said(says, FRIENDS[who]), press('help-' + who, `Take ${rupees(amount)} from ${FRIENDS[who]}`, () => run('homes:help', who), { detail: string }))));
}

function money(context: AppContext, deal: Deal): (HTMLElement | false)[] {
  const { state, run, refresh } = context;
  const share = more ? SHARE.more : SHARE.own;
  const bill = billOf(deal, share);
  const whole = billOf(deal, 1);
  const quotes = offers(state, deal, share);
  const swap = press('more', more ? `Pay ${SHARE.own * 100}% yourself instead` : `Pay ${SHARE.more * 100}% yourself instead`, () => { more = !more; refresh(); });
  return [
    el('div', 'homes-bill', line('Your share of the price', rupees(bill.own)), line(deal.joint ? 'Stamp duty, with Mum’s name on it' : 'Stamp duty', rupees(bill.duty)), line('Bittu', rupees(bill.agent)), line('Holding deposit, already paid', `−${rupees(bill.token)}`), line('To pay today', rupees(bill.now), 'is-total'), line('You have', rupees(state.balanceInr), state.balanceInr < bill.now ? 'is-short' : '')),
    swap,
    el('h3', '', `Yamuna Bank lends ${rupees(bill.loan)}`),
    el('p', 'homes-rule', `A week may not take more than half of what you earn. You earn ${rupees(weeklyPay(state))}. After six unpaid weeks the home goes back to the bank. Paying early costs nothing.`),
    ...quotes.map(({ weeks, emi, refusal, rate }) => press('loan-' + weeks, `${rupees(emi)} a week for ${weeks} weeks`, () => run('homes:loan', `${weeks}${more ? ':more' : ''}`), {
      detail: state.balanceInr < bill.now ? `${rupees(bill.now - state.balanceInr)} short today` : refusal ?? `${rate}%, and ${rupees(bill.now)} today`, disabled: !!refusal || state.balanceInr < bill.now, strong: true,
    })),
    press('cash', `All of it now, ${rupees(whole.now)}`, () => run('homes:loan', '0'), { disabled: state.balanceInr < whole.now }),
    help(context),
    press('off', 'Call it off', () => run('homes:off'), { detail: `The ${rupees(deal.token)} deposit stays with the seller, and what friends lent you for it goes back` }),
  ];
}

function rental({ state, run }: AppContext, deal: Deal): HTMLElement[] {
  const { deposit, first, agent, now } = moveInCost(deal);
  return [
    el('div', 'homes-bill', line('Deposit, comes back', rupees(deposit)), line('First 30 days', rupees(first)), line('Bittu’s scooter', rupees(agent)), line('To pay today', rupees(now), 'is-total'), line('You have', rupees(state.balanceInr), state.balanceInr < now ? 'is-short' : '')),
    press('rental', `Pay ${rupees(now)} and get the keys`, () => run('homes:rental'), { disabled: state.balanceInr < now, strong: true }),
    press('off', 'Say no after all', () => run('homes:off'), { detail: 'Costs nothing but Bittu’s face' }),
  ];
}

/** Five lines, typed by the seller’s cousin. One tap crosses one out, and there is only one pen. */
function agreement({ run }: AppContext, { listing }: Deal): HTMLElement {
  return el('section', 'homes-deed', el('h3', '', 'Agreement to sell'), el('p', '', 'Read it. Cross out the one line that does not belong, then it is signed.'),
    el('ol', '', ...clausesOf(listing).map(({ id, text }) => el('li', '', press('clause-' + id, text, () => run('homes:agreement', id))))));
}

function papers(context: AppContext, deal: Deal): (HTMLElement | false)[] {
  const { state, run } = context;
  const chosen = witnesses(deal);
  const free = willing(state).filter(id => !chosen.includes(id)).slice(0, 4);
  const hired = ['hired:1', 'hired:2'].find(id => !chosen.includes(id))!;
  return [
    deal.papers.includes('agreement') ? el('p', 'homes-rule', 'The agreement is signed on every page, and once on the table.') : agreement(context, deal),
    el('h3', '', `Two witnesses, ${chosen.length} found`),
    chosen.length > 0 && el('p', 'homes-pencil', chosen.map(id => FRIENDS[id as FriendId] ?? 'a professional').join(' and ')),
    ...(chosen.length < 2 ? [
      ...free.map(id => press('witness-' + id, `Ask ${FRIENDS[id]}`, () => run('homes:witness', id), { detail: 'Free. They wanted to see the lion on the paper' })),
      press('witness-hired', `Hire one for ${rupees(WITNESS_PRICE)}`, () => run('homes:witness', hired), { detail: 'He has known you all your life, from ten to five', disabled: state.balanceInr < WITNESS_PRICE }),
    ] : []),
  ];
}

const ELSEWHERE: Partial<Record<Deal['step'], string>> = {
  registry: 'Go to the Permit House between 10 and 5, not on a Sunday, and not between 1 and 2, when the government eats. Stamp paper first, then photographs, thumbs, and the window called Records.',
  wait: 'The tower is being built. That is what the board says. The site office stands beside Yamuna Apartments, and the biscuit is real.',
  keys: 'Bittu is standing at the front door with seven keys. The lock is shy, so watch how he does it.',
};

const STOPPED = 'The bank has stopped this deal. Pay everything overdue in the Bank app before the auction, and it goes on where it was.';

export function dealPage(context: AppContext): HTMLElement {
  const { deal } = propertyOf(context.state);
  if (!deal) return el('p', 'homes-rule', 'No handshakes yet. Look at a home first; sitting down with the seller comes after that.');
  const { step, how, home, price, listing, promised } = deal;
  const body = dealIs(context.state, 'seized') ? [el('p', 'homes-rule', STOPPED)] : step === 'token' ? token(context) : step === 'money' ? how === 'rent' ? rental(context, deal) : money(context, deal) : step === 'papers' ? papers(context, deal)
    : [el('p', 'homes-rule', ELSEWHERE[step]!), step === 'wait' && line('Promised for', `day ${promised}`)];
  return el('div', 'homes-deal', el('h2', '', HOMES[home].name), el('p', 'homes-where', `${listingOf(listing)?.address}, ${how === 'rent' ? `${rupees(price)} for 30 days` : `agreed at ${rupees(price)}`}`), progress(deal), ...body);
}
