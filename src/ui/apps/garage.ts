import {
  certificatePrice, currentOwned, dealerOffer, garageOf, maySpare, missingPaper, needsCertificate, premium, repairBill, serviceBill, weeklyCost, worthOf, type Owned,
} from '../../game/life/garage.ts';
import { isElectric, modelOf, paintOf } from '../../game/life/garage/catalogue.ts';
import { faultOf } from '../../game/life/garage/faults.ts';
import { isYardDay, nextYardDay } from '../../game/life/garage/yard.ts';
import { holding, owedOn, type Loan } from '../../game/life/loans.ts';
import type { SimState } from '../../game/types.ts';
import { bar, button, el, heading, rupees } from '../dom.ts';
import type { AppContext, PhoneApp } from './app.ts';

function pair(left: string, right: string, look = ''): HTMLElement {
  return el('div', 'flex justify-between gap-2 text-[11px] font-normal ' + look, el('span', '', left), el('span', 'shrink-0 tabular-nums', right));
}

/** The one he uses keeps its tank and its wear in the state itself. */
function condition(state: SimState, one: Owned): { fuel: number; wear: number } {
  return one === currentOwned(state) && !state.life.garage.trial ? { fuel: state.petrolL, wear: state.wear } : one;
}

function gauge(label: string, share: number, text: string, low: boolean): HTMLElement {
  return el('div', 'flex items-center gap-2 text-[11px] font-normal', el('span', 'w-14', label), bar(share, low ? '#d4524a' : '#4f9a6c', 'h-1.5 bg-black/15'), el('span', 'w-20 text-right tabular-nums', text));
}

function where(state: SimState, one: Owned): string {
  if (one.lent) return `With ${one.lent.to} until ${one.lent.back - state.day === 1 ? 'tomorrow' : `day ${one.lent.back}`}`;
  if (holding(state, one.key) === 'seized') return 'At the auction yard. Pay in the Bank app, or at the yard';
  if (one.charging) return 'Charging';
  return one === currentOwned(state) ? 'The one you are using' : 'Where you left it. Walk up and press E';
}

function papers(state: SimState, one: Owned): HTMLElement[] {
  const until = (day: number): string => day < state.day ? 'run out' : day === state.day ? 'last day' : `${day - state.day} ${day - state.day === 1 ? 'day' : 'days'} left`;
  return [
    ...(premium(one) ? [pair('Insurance', until(one.insured), one.insured < state.day ? 'text-[#a3281c]' : '')] : []),
    ...(certificatePrice(one) ? [pair('Pollution certificate', until(one.clean), needsCertificate(state, one) ? 'text-[#a3281c]' : '')] : []),
    pair('An honest week with it', rupees(weeklyCost(one.model))),
    pair('Would fetch about', rupees(worthOf(state, one))),
  ];
}

function upkeep(one: Owned, { state, run }: AppContext): HTMLElement[] {
  const { cost } = serviceBill(one);
  const mend = repairBill(state, one);
  const order = (action: string, label: string, price: number, needed = true): HTMLElement | false =>
    needed && button(`${label}, ${rupees(price)}`, () => run('garage:' + action, one.key), { disabled: state.balanceInr < price });
  return [
    order('service', 'Service', cost, condition(state, one).wear > 5),
    order('repair', one.flat ? 'Mend the tyre and the rest' : 'Repair', mend, mend > 0),
    order('insure', 'Insure', premium(one), one.insured - state.day < 14 && premium(one) > 0),
    order('certify', 'Certificate', certificatePrice(one), certificatePrice(one) > 0 && one.clean - state.day < 7),
  ].filter(part => part !== false);
}

function partings(one: Owned, { state, run }: AppContext): HTMLElement[] {
  if (!maySpare(state, one.key)) return [];
  const offer = dealerOffer(state, one);
  const owed = owedOn(state, one.key);
  const short = state.balanceInr + offer < owed;
  return [
    button(short ? `Sell: ${rupees(owed)} still owed on it` : `Sell for ${rupees(offer)}${owed ? `, ${rupees(owed)} of it to the bank` : ''}`, () => run('garage:sell', one.key), { disabled: short || state.riding }),
    button('Lend to Rohit', () => run('garage:lend', one.key), { disabled: state.riding || one.flat }),
  ];
}

function trouble(loan: Loan, { run }: AppContext): HTMLElement[] {
  if (!loan.late || loan.auctionDay !== null) return [];
  return [
    button(loan.paused ? 'The bank has already waited once' : 'Ask the bank for a week', () => run('garage:defer', String(loan.id)), { disabled: loan.paused }),
    button('Drive it to the yard yourself', () => run('garage:hand', String(loan.id))),
  ];
}

function vehicle(one: Owned, context: AppContext): HTMLElement {
  const { state } = context;
  const { name, tank, per100, paints } = modelOf(one.model);
  const { fuel, wear } = condition(state, one);
  const his = holding(state, one.key) === 'his' && !one.lent;
  const swatch = el('i', 'h-9 w-2 shrink-0 rounded-sm');
  swatch.style.background = paintOf(one.model, one.paint).color;
  const known = [...one.faults.map(id => faultOf(id).name), one.flat && 'Flat tyre', one.scratches > 0 && `${one.scratches} ${one.scratches === 1 ? 'scratch' : 'scratches'}`].filter(Boolean).join(', ');
  const loan = state.life.loans.active.find(({ asset }) => asset === one.key);
  const level = isElectric(one.model) ? `${Math.round(fuel / tank * 100)}%, ${Math.round(fuel / per100 * 78)} km` : `${fuel.toFixed(1)} of ${tank} L`;
  return el('section', 'grid gap-1 rounded-xl bg-white/60 p-2',
    el('div', 'flex items-center gap-2', swatch, el('div', 'min-w-0 leading-tight', el('div', 'text-[13px] font-bold', name), el('div', 'text-[11px] font-normal text-ink/75', paints.length > 1 ? `${paintOf(one.model, one.paint).name}. ${where(state, one)}` : where(state, one)))),
    his && gauge(isElectric(one.model) ? 'Battery' : 'Tank', fuel / tank, level, fuel / tank < 0.2),
    his && gauge('Wear', wear / 100, `${Math.round(wear)}%`, wear >= 75),
    known && el('div', 'text-[11px] font-normal text-[#a3281c]', known),
    ...papers(state, one),
    his && el('div', 'mt-1 flex flex-wrap gap-1.5', ...upkeep(one, context), ...partings(one, context), ...(loan ? trouble(loan, context) : [])));
}

function yard({ day }: SimState): HTMLElement {
  const next = nextYardDay(day);
  return el('p', 'px-1 text-[11px] font-normal', isYardDay(day) ? 'Auction today from ten, hammer at eleven, south-east of the ring road.' : `Next public auction ${next - day === 1 ? 'tomorrow' : `in ${next - day} days`}. Ten to look, eleven to bid.`);
}

const attention = (state: SimState): boolean => garageOf(state).some(one => one.flat || missingPaper(state, one));

export const garageApp: PhoneApp = {
  id: 'garage',
  name: 'Garage',
  icon: 'garage',
  color: '#8a3f36',
  news: attention,
  render: (context) => {
    const { state } = context;
    return el('div', 'grid gap-1.5 p-2.5', ...garageOf(state).map(one => vehicle(one, context)), heading('Auction yard'), yard(state));
  },
};
