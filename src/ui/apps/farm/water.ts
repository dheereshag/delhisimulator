import { ACRE_IDS, type AcreId } from '../../../game/art/country/acres.ts';
import type { IconId } from '../../../game/art/icons.ts';
import { holds, works } from '../../../game/life/farm.ts';
import { fieldName } from '../../../game/life/farm/acres.ts';
import { canalTurn, gearOf, GOAL_WORDS, GOALS, nextTurn, priceOf, pumpOf, round, wares, type Pump } from '../../../game/life/farm/gear.ts';
import { blamed, hooked, papersInOrder, penalty, visitor } from '../../../game/life/farm/hook.ts';
import { billNow, canJoin, dark, feederHours, LINE, live, owing, powerOf, supplyOf, TARIFF, unbilled } from '../../../game/life/farm/power.ts';
import { GOODS } from '../../../game/systems/country/goods.ts';
import type { SimState } from '../../../game/types.ts';
import { el, icon, inOneLine, rupees } from '../../dom.ts';
import type { AppContext } from '../app.ts';
import { note, press, title } from './kit.ts';

/** One line: a picture, what it is, and at most one thing to do about it. */
const line = (id: IconId, name: string, detail: string, button?: HTMLElement): HTMLElement => el('li', 'farm-line', icon(id, 'size-5'), inOneLine(name, detail, 'farm-words'), button);

/** A press that is told to the countryside and then shown. */
function order({ run, refresh }: AppContext, key: string, label: string, command: string, arg = '', off = false): HTMLButtonElement {
  const button = press(`${command}:${arg}:${key}`, label, () => {
    run(command, arg);
    refresh();
  }, 'farm-do');
  button.disabled = off;
  return button;
}

// --- The meter ---

function supply(context: AppContext): HTMLElement {
  const { state } = context;
  const { joinedOn, cut } = powerOf(state);
  if (dark(state)) return line('power', 'No power in the village', `transformer dead until day ${powerOf(state).darkUntil}`);
  if (hooked(state)) return line('farm-hook', 'On the hook', `${state.day - powerOf(state).hookedOn} nights, and nobody is counting. Yet`);
  if (canJoin(state)) return line('farm-meter', 'No farm line', `${LINE.days} days after you ask`, order(context, 'join', `Apply · ${rupees(LINE.fee)}`, 'farm:join', '', state.balanceInr < LINE.fee));
  if (cut) return line('farm-meter', 'The line is cut', `an old bill, and ${rupees(TARIFF.reconnect)} to tie it on again`);
  if (state.day < joinedOn) return line('farm-meter', 'The lineman comes', `on day ${joinedOn}, he says`);
  return line('power', live(state) ? 'Power now' : 'No power now', feederHours(state.day));
}

function meter(context: AppContext): HTMLElement[] {
  const { state } = context;
  const { bill, billedOn, paid } = powerOf(state);
  const lines = [supply(context)];
  if (visitor(state)?.notice) lines.push(line('farm-jeep', 'A notice', `about a wire, within 7 days`, order(context, 'penalty', `Pay ${rupees(penalty(state))}`, 'farm:penalty', '', state.balanceInr < penalty(state))));
  if (bill) lines.push(line('cash', `Bill, ${Math.round(bill.units)} units`, bill.late ? `late since day ${bill.dueOn + 1}` : `due on day ${bill.dueOn}`, order(context, 'bill', `Pay ${rupees(owing(state))}`, 'farm:bill', '', state.balanceInr < owing(state))));
  if (supplyOf(state) === 'meter') lines.push(line('farm-meter', `${unbilled(state).toFixed(1)} units since`, `${rupees(billNow(state))} so far, billed on day ${billedOn + TARIFF.every}`));
  if (paid) lines.push(line('petition', `${paid} ${paid === 1 ? 'bill' : 'bills'} paid in time`, papersInOrder(state) ? 'enough to show an inspector' : 'but there is one lying about'));
  if (blamed(state)) lines.push(line('farm-hook', 'The village remembers', `until day ${powerOf(state).blamedUntil}`));
  return lines;
}

// --- Field by field ---

const PUMPS: Record<Pump, readonly [icon: IconId, name: string]> = { none: ['buckets', 'By hand'], solar: ['farm-canal', 'Solar pump'], diesel: ['farm-diesel', 'Diesel pump'], electric: ['farm-electric', 'Electric pump'] };
const SPREADS = { furrow: 'ditches', sprinkler: 'sprinklers', drip: 'drip lines' } as const;

function canal(state: SimState, id: AcreId): string {
  const wait = nextTurn(state.day, id);
  return canalTurn(state.day, id) ? 'canal today' : `canal ${wait === 1 ? 'tomorrow' : `in ${wait} days`}`;
}

function dial(context: AppContext, id: AcreId): HTMLElement {
  const { goal } = gearOf(context.state, id);
  const steps = GOALS.map(each => {
    const button = order(context, 'dial', each ? String(each) : 'Off', 'farm:dial', `${id}:${each}`);
    button.setAttribute('aria-pressed', String(each === goal));
    button.title = GOAL_WORDS[each];
    return button;
  });
  return el('li', 'farm-line', icon('farm-timer', 'size-5'), el('span', 'farm-words', el('strong', '', GOAL_WORDS[goal as typeof GOALS[number]])), el('div', 'farm-dial', ...steps));
}

function field(context: AppContext, id: AcreId): HTMLElement {
  const { state } = context;
  const { spread, timer, burnt, tonight } = gearOf(state, id);
  const pump = pumpOf(state, id);
  const [picture, name] = PUMPS[pump];
  const wants = Math.round(round(state, id).drawn);
  const switchable = pump === 'electric' && !burnt && supplyOf(state) !== 'none' && !(timer && gearOf(state, id).goal);
  const lines = [
    line(picture, burnt ? 'Burnt motor' : name, burnt ? 'have it wound again at the pump' : `${pump === 'none' ? '' : `${SPREADS[spread]}, `}${canal(state, id)}${wants ? `, wants ${wants} l` : ''}`,
      switchable ? order(context, 'tonight', tonight ? 'On tonight' : 'Run tonight', 'farm:tonight', `${id}:${tonight ? 'off' : 'on'}`) : undefined),
    timer ? dial(context, id) : null,
    ...wares(state, id).map(what => line(GOODS[what].icon, GOODS[what].name, GOODS[what].about, order(context, 'buy', rupees(priceOf(id, what)), 'farm:gear', `${id}:${what}`, state.balanceInr < priceOf(id, what)))),
  ];
  return el('section', '', title(fieldName(id)), el('ul', '', ...lines));
}

/** Everything that brings water to the land, and what it owes the power department for it. */
export function waterPage(context: AppContext): HTMLElement {
  const { state } = context;
  const fields = ACRE_IDS.filter(id => works(state, id));
  if (!fields.length) return el('div', '', el('h2', '', 'Water'), note('Water is something that other people’s fields want. Rent a strip or two, and it will be your problem as well.'));
  return el('div', '',
    el('h2', '', 'Water'), el('ul', '', ...meter(context)),
    ...fields.map(id => field(context, id)),
    !fields.some(id => holds(state, id)) && note('Pumps are for owners. A tenant has the canal, a spade, and two buckets.'));
}
