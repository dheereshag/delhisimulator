import {
  addressOf, applicants, deedOf, FAULTS, guestList, halfOf, heldOf, HOMES, isForSale, LIKED, lodgerRent, LODGERS, mayHost, mayLet, owedByPhone, owedFor, partyPrice, propertyOf, roomForTwo, salePrice, saluted, tenancy, TEMPO, trouble, type Held,
} from '../../../game/life/property.ts';
import { RENT } from '../../../game/config.ts';
import { womanOf } from '../../../game/life/dating/people.ts';
import { livesWith } from '../../../game/life/dating/state.ts';
import { BANK, holding, outstanding, redeemBy } from '../../../game/life/loans.ts';
import { FRIENDS, type FriendId } from '../../../game/life/social.ts';
import { paidAhead, rentOwed } from '../../../game/simulation.ts';
import type { SimState } from '../../../game/types.ts';
import { el, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { cutaway, entry, line, press } from './kit.ts';

const EXTRA = 5000;

const inDays = (n: number): string => n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`;

function loanPart({ state, run }: AppContext, { home, since }: Held): HTMLElement | false {
  const loan = state.life.loans.active.find(({ asset }) => asset === deedOf(home, since));
  if (!loan) return false;
  const late = loan.late > 0;
  const words = loan.auctionDay !== null ? `Locked until you pay, or sold after ${redeemBy(loan)}` : late ? `${loan.late} of 6 weeks behind. After six the bank takes it` : `${loan.remaining} ${loan.remaining === 1 ? 'week' : 'weeks'} left`;
  return el('section', late ? 'homes-late' : '', el('h3', '', BANK), line(words, `${rupees(loan.emi)} a week`), line('Still to pay', rupees(outstanding(loan))),
    !late && press('prepay', `Pay ${rupees(EXTRA)} extra`, () => run('homes:prepay', `${loan.id}:${EXTRA}`), { detail: 'Fewer weeks, same instalment, no penalty', disabled: state.balanceInr < EXTRA }),
    late && el('p', 'homes-rule', loan.auctionDay !== null ? 'Pay everything overdue in the Bank app by that day, and the lock comes off.' : 'Pay what is overdue in the Bank app. Mr. Khanna can also give three weeks, or a longer loan, and a lodger can pay a part of it.'));
}

function tenantPart({ state, run }: AppContext, held: Held): HTMLElement | false {
  const { home, lodger } = held;
  const lives = propertyOf(state).home === home;
  if (lodger) return el('section', '', el('h3', '', lives ? 'The small room' : 'Your tenant'), line(LODGERS[lodger.who].name, `${rupees(lodger.rent)} a week`), lodger.behind > 0 && el('p', 'homes-rule', `${lodger.behind} ${lodger.behind === 1 ? 'week' : 'weeks'} behind. After two of them it usually all comes at once.`),
    lodger.behind > 0 && press('half-' + home, `Take ${rupees(halfOf(lodger))} now, and forget the rest`, () => run('homes:half', home)),
    press('notice-' + home, 'Ask for the room back', () => run('homes:notice', home)));
  return mayLet(state, held) && el('section', '', el('h3', '', lives ? 'Let the small room' : 'Let it while you live elsewhere'), ...applicants(state).map(who =>
    press(`let-${home}-${who}`, `${LODGERS[who].name}, ${rupees(lodgerRent(state, home, who))} a week`, () => run('homes:let', `${home}:${who}`), { detail: `“${LODGERS[who].says}”` })));
}

function salePart({ state, run }: AppContext, { home, how, lodger }: Held): HTMLElement | false {
  if (how !== 'own' || lodger || propertyOf(state).home === home) return false;
  const owed = owedFor(state, home);
  return el('section', '', el('h3', '', 'Sell it'), press('sell-' + home, `Sell for ${rupees(salePrice(state, home))}`, () => run('homes:sell', home), { detail: owed ? `${rupees(owed)} of it goes to the bank` : 'All of it is yours', disabled: salePrice(state, home) + state.balanceInr < owed }));
}

function property(context: AppContext, held: Held): HTMLElement {
  const { state } = context;
  const his = held.how === 'rent' || holding(state, deedOf(held.home, held.since)) === 'his';
  const lives = propertyOf(state).home === held.home;
  return el('section', 'homes-mine', cutaway(held.home, 96), el('h2', '', addressOf(state, held.home)),
    el('p', 'homes-where', !his ? 'The bank has changed the lock' : lives ? `Since day ${propertyOf(state).movedOn}` : held.lodger ? 'Somebody else’s slippers are at the door' : 'Empty. Pack where you live now, and move'),
    loanPart(context, held), his && tenantPart(context, held), his && salePart(context, held));
}

function rent({ state, run }: AppContext): HTMLElement {
  const { how, payTo, word } = tenancy(state);
  const owed = rentOwed(state);
  const days = state.rentDueDay - state.day;
  const room = propertyOf(state).home === 'room';
  return el('section', '', el('h3', '', how === 'own' ? 'What a home eats' : 'Rent'), line(`${word}, ${days < 0 ? `${-days} ${days === -1 ? 'day' : 'days'} late` : inDays(days)}`, rupees(owed)),
    room && el('p', 'homes-rule', 'Sushma aunty takes it in person, at the gate. She counts it, and then she counts it.'),
    paidAhead(state) ? el('p', 'homes-rule', `Paid until day ${state.rentDueDay}. The next one can be paid from day ${state.rentDueDay - RENT.earlyDays}.`) : press('pay', room ? `Send it by phone · ${rupees(owedByPhone(state))}` : `Pay ${payTo}`, () => run('homes:pay'), { detail: room ? `${rupees(RENT.byPhoneInr)} of it is for the bank. For months when you are not at the gate` : 'For 30 days', disabled: state.balanceInr < owedByPhone(state) }));
}

function people({ state, run, close }: AppContext): HTMLElement | false {
  const guests = guestList(state);
  if (propertyOf(state).home === 'room') return false;
  return el('section', '', el('h3', '', 'Have people over'), press('party', guests.length ? `Ask ${guests.length === 1 ? FRIENDS[guests[0]] : `${guests.length} friends`} for the evening` : 'Nobody to ask yet', () => { close(); run('homes:party'); }, {
    detail: guests.length ? `${rupees(partyPrice(state))} for snacks. From five in the evening, once a week, with the boxes open` : 'Friends come once they like you a little more', disabled: !mayHost(state), strong: true }));
}

function debts({ state, run }: AppContext): HTMLElement | false {
  const owes = Object.entries(propertyOf(state).owes);
  return owes.length > 0 && el('section', '', el('h3', '', 'You also owe'), ...owes.map(([who, { amount, due }]) =>
    press('repay-' + who, `Give ${FRIENDS[who as FriendId]} back ${rupees(amount)}`, () => run('homes:repay', who), { detail: due ? `By day ${due}` : 'She has not mentioned it. She has mentioned that she has not mentioned it', disabled: state.balanceInr < amount })));
}

function beds(state: SimState): HTMLElement {
  const who = livesWith(state);
  if (who) return entry('heart', `${womanOf(who).name} lives here as well`, 'She has the better side of the wardrobe.');
  return roomForTwo(state) ? entry('heart', 'Room for two', 'Somebody else could live here.') : entry('heart', 'Room for one', 'Somebody else could visit.');
}

function now(state: SimState): HTMLElement {
  const { home, society: { standing } } = propertyOf(state);
  const { guests, cosy, name } = HOMES[home];
  return el('ul', 'homes-facts', entry('homes', name, `${cosy ? `+${cosy} fun every morning, ` : ''}${guests} ${guests === 1 ? 'guest fits' : 'guests fit'} in`), beds(state),
    ...(home === 'flat' ? [entry('stairs', standing >= LIKED ? 'The house committee likes you' : 'The house committee is still deciding', standing >= LIKED ? 'Upkeep is 15% less without the sundries.' : `${Math.max(0, standing)} of ${LIKED}. Meetings on Sundays at 11, by the hedge. Speaking counts more than nodding.`)] : []),
    ...(saluted(state) && home === 'flat' ? [entry('key', 'The guard salutes', 'It took three weeks. It was worth three weeks.')] : []),
    ...trouble(state).map(fault => entry('wrench', FAULTS[fault].name, `${FAULTS[fault].work}. −3 fun every morning until then.`)));
}

export function minePage(context: AppContext): HTMLElement {
  const { state, run, close } = context;
  const { home, held } = propertyOf(state);
  const how = isForSale(home) && heldOf(state, home)?.how;
  return el('div', '', now(state), rent(context), people(context), debts(context), ...held.map(one => property(context, one)),
    how && press('back', how === 'rent' ? 'Give the keys back, and return to Room 11' : 'Go back to Room 11 for a while', () => { close(); run('homes:back'); }, {
      detail: state.day > state.rentDueDay ? 'Not while something is overdue here' : `Van ${rupees(TEMPO.price)}${how === 'rent' ? ', and your deposit comes back' : '. You keep this one, and may let it'}`, disabled: state.day > state.rentDueDay || state.balanceInr < TEMPO.price }));
}
