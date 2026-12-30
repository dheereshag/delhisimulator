import {
  active, applyChance, counterOffer, hourly, hoursOf, LESSONS, NOTICE_DAYS, offers, openingProblem, openings, referrer, roleName, ROUTES, shiftsShort, stageOf, stageWords, type Offer, type Opening, type Route,
} from '../../../game/career.ts';
import { TOP_RANK, type Application } from '../../../game/careerState.ts';
import { addressOf, companyFor, COMPANIES, type CompanyId } from '../../../game/companies.ts';
import { nameOf } from '../../../game/life/office/people.ts';
import type { SimState } from '../../../game/types.ts';
import { el, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { ink, press, section, typed } from './parts.ts';

/** The advert he has unfolded, and the contract he is about to sign. */
let unfolded: CompanyId | null = null;
let signing: CompanyId | null = null;

function ladder(state: SimState): Node[] {
  const { rank, path, lessons, next } = state.career;
  const short = shiftsShort(state);
  return [
    el('header', 'file-name', el('b', '', roleName(rank, path)), rank === TOP_RANK ? 'There is no further up. There is a window.' : `Next: ${roleName(rank + 1, path).toLowerCase()}`),
    ...(rank === TOP_RANK ? [] : [
      typed('Lessons, at the laptop or the library', `${lessons} of ${LESSONS}`), typed('Experience', short ? `${short} more ${short === 1 ? 'shift' : 'shifts'}` : 'Enough'),
    ]),
    ...(next && state.day < next.startDay ? [ink(`${COMPANIES[next.company].name}, from day ${next.startDay}. ${addressOf(next.company)}.`)] : []),
  ];
}

// --- Offers ---

function signature({ state, run, refresh }: AppContext, { company }: Offer): HTMLElement {
  const extra = counterOffer(state, company);
  const done = (action: string, arg: string) => (): void => {
    signing = null;
    run(action, arg);
  };
  const { company: present } = state.career;
  return el('div', 'file-buttons',
    press(present ? 'Sign, and give notice' : 'Sign', present ? `Starts in ${NOTICE_DAYS} days. Everybody stays friends` : 'Starts tomorrow', done('office:sign', `${company} notice`), { main: true }),
    present && press('Sign, and leave tonight', 'Starts tomorrow. The next firm will hear about it', done('office:sign', `${company} now`)),
    ...(extra ? [press(`Stay at ${companyFor(state).name}`, `They have found ${extra}% more`, done('office:stay', company))] : []),
    press('Think about it', null, () => { signing = null; refresh(); }));
}

function offer(context: AppContext, one: Offer): HTMLElement {
  const { name, smallPrint, perk } = COMPANIES[one.company];
  return el('article', 'file-advert is-offer',
    el('b', '', name), el('span', '', `${roleName(one.rank, context.state.career.path)}, ${rupees(one.perHour)} an hour`),
    el('small', '', `${hoursOf(one.company)}. ${one.address}. ${perk}.`), el('small', 'file-fine', `Page eleven: ${smallPrint}`),
    signing === one.company ? signature(context, one) : press('Read and sign', `Until day ${one.lastDay}`, () => {
      signing = one.company;
      context.refresh();
    }, { main: true }));
}

// --- Applications and adverts ---

function letter({ state, run }: AppContext, one: Application): HTMLElement {
  return el('article', 'file-request', typed(COMPANIES[one.company].name, ''), ink(stageWords(state, one) + '.'),
    stageOf(state, one) === 'silence' && press('Write once more', '5 min', () => run('office:followup', one.company)));
}

function routes({ state, run }: AppContext, { company }: Opening): HTMLElement {
  const friend = referrer(state, company);
  const line = (route: Route, label: string, disabled = false): HTMLElement =>
    press(label, disabled ? 'Nobody there knows you yet' : `${ROUTES[route].minutes} min. ${Math.round(applyChance(state, route, company) * 10)} in 10 get an interview`, () => {
      unfolded = null;
      run('office:apply', `${company} ${route}`);
    }, { disabled });
  return el('div', 'file-buttons', line('portal', ROUTES.portal.label), line('letter', ROUTES.letter.label), line('referral', friend ? `Ask ${nameOf(friend)}` : ROUTES.referral.label, !friend));
}

function advert(context: AppContext, one: Opening): HTMLElement {
  const { state, refresh } = context;
  const { name, duty, culture, perk, ranks } = COMPANIES[one.company];
  const problem = openingProblem(state, one);
  const open = unfolded === one.company;
  const top = el('button', 'file-advert-top', el('b', '', name), el('span', '', rupees(hourly(one.company, one.rank)) + ' an hour'), el('small', '', `${roleName(one.rank, state.career.path)}${one.rank > state.career.rank ? ', one up' : ''}. ${problem ?? hoursOf(one.company)}`));
  top.type = 'button';
  top.setAttribute('aria-expanded', String(open));
  top.addEventListener('click', () => {
    unfolded = open ? null : one.company;
    refresh();
  });
  return el('article', 'file-advert', top, open && el('div', 'file-advert-more',
    el('p', '', `${duty}. ${culture}`), el('p', '', `${perk}. ${addressOf(one.company)}. Room to grow: up to ${roleName(ranks[1], state.career.path).toLowerCase()}.`), !problem && routes(context, one)));
}

export function jobsPage(context: AppContext): Node[] {
  const { state } = context;
  const contracts = offers(state);
  const letters = active(state).filter(({ result }) => result !== 'offer');
  const list = openings(state).filter(({ company }) => !active(state).some((one) => one.company === company));
  const blank = !contracts.length && !letters.length && !state.career.company;
  return [
    ...ladder(state),
    ...(contracts.length ? [section('On the table'), ...contracts.map((one) => offer(context, one))] : []),
    ...(letters.length ? [section('Letters'), ...letters.map((one) => letter(context, one))] : []),
    ...(blank ? [ink('Three letters today. Then a walk. In that order. Mum')] : []),
    section('Wanted this week'), ...list.map((one) => advert(context, one)),
  ];
}
