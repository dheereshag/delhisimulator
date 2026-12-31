import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { applyEffects } from '../effects.ts';
import { did, fieldsOf, since } from '../farm.ts';
import { askingPrice, payRate, refuseRate } from '../rate.ts';
import { level } from '../skills.ts';
import { gearOf } from './gear.ts';
import { owe, patchPower, POWER_OFFICE, powerOf, TARIFF } from './power.ts';
import type { Visit } from './state.ts';

// A wire with a bend in it. Free on Monday, and by the end of the month the dearest electricity in the district.

/** What the neighbour's favour can cost. */
export const FINE = { base: 500, times: 3, again: 400, wrong: 1.25, untidy: 200 } as const;
const BRIBE = { hook: 650, nothing: 100 } as const;
/** A favour that costs more than the receipt is no favour, however well he knows him by now. */
const FAVOUR = 0.8;
/** What he would like for not having found it, or for not having made it up. */
export function teaMoney(state: SimState): number {
  const base = found(state) ? BRIBE.hook : BRIBE.nothing;
  const asked = askingPrice(state, POWER_OFFICE, base) ?? base;
  return base * Math.min(1, penalty(state) * FAVOUR / asked);
}
/** Days that everybody sits in the dark, and that they talk about it. */
export const BURNT = { days: 3, talk: 21, share: 600 } as const;
const [OPENS, SPAN] = [10 * 60, 5.5 * 60] as const;
/** Nobody inspects the same pole twice in a week. */
const REST = 5;
const NOTICE_DAYS = 7;

export const hooked = (state: SimState): boolean => powerOf(state).hookedOn > 0;
/** There is a hook, or a notice that says there was one. */
const found = (state: SimState): boolean => hooked(state) || !!visitor(state)?.notice;
const nights = (state: SimState): number => state.day - powerOf(state).hookedOn;
export const blamed = (state: SimState): boolean => state.day < powerOf(state).blamedUntil;

export const learnHook = (state: SimState): SimState => patchPower(state, { shown: true });
export const hang = (state: SimState): SimState => hooked(state) || !powerOf(state).shown ? state : patchPower(state, { hookedOn: state.day });
export const takeDown = (state: SimState): SimState => patchPower(state, { hookedOn: 0 });

/** One hook too many on a transformer that was built for eleven bulbs. */
const burnChance = (state: SimState): number => Math.min(0.12, 0.015 + 0.007 * nights(state));
export function burnOvernight(state: SimState): SimState {
  if (!hooked(state) || dayRoll(state.day, 780) >= burnChance(state)) return state;
  return patchPower(state, { darkUntil: state.day + BURNT.days, blamedUntil: state.day + BURNT.talk, burns: powerOf(state).burns + 1, hookedOn: 0 });
}
/** Owning up, with money. The village is quicker to forgive than to repair. */
export const owned = (state: SimState): SimState =>
  !blamed(state) || state.balanceInr < BURNT.share ? state : patchPower(applyEffects(state, { cash: -BURNT.share }), { blamedUntil: 0, darkUntil: Math.min(powerOf(state).darkUntil, state.day + 1) });

// --- The man with the clipboard ---

const electric = (state: SimState): boolean => fieldsOf(state).some(id => gearOf(state, id).pump === 'electric');
/** Chance that today is the day. It grows with every night on the hook, and is never quite nothing. */
export function visitChance(state: SimState): number {
  if (hooked(state)) return Math.min(0.35, 0.05 + 0.018 * nights(state)) * (blamed(state) ? 1.4 : 1);
  return electric(state) ? 0.022 : 0;
}
/** Everything he could ask for, in one plastic folder. */
export function papersInOrder(state: SimState): boolean {
  const { joinedOn, cut, bill } = powerOf(state);
  return joinedOn > 0 && !cut && !bill?.late;
}
export function penalty(state: SimState): number {
  const { stolen, caught, visit } = powerOf(state);
  if (visit?.notice) return visit.penalty;
  if (!hooked(state)) return FINE.untidy;
  return Math.round((FINE.base + stolen * TARIFF.unit * FINE.times + caught * FINE.again) / 50) * 50;
}

/** He is due today and has not been dealt with. */
export const visitor = (state: SimState): Visit | null => powerOf(state).visit;
export const expected = (state: SimState): boolean => !!visitor(state) && !visitor(state)!.notice && visitor(state)!.day === state.day;
/** Whatever was found is settled. The hook goes with him, as evidence or as a souvenir. */
const settled = (state: SimState, guilty: boolean): SimState =>
  did(patchPower(state, { visit: null, stolen: 0, hookedOn: 0, caught: powerOf(state).caught + Number(guilty) }), 'visit');

/** Nobody was there. A hook gets a notice; a tidy meter gets a tick, and he goes home puzzled. */
export function missed(state: SimState): SimState {
  const visit = visitor(state)!;
  if (hooked(state)) return patchPower(state, { visit: { ...visit, notice: true, penalty: penalty(state) } });
  return did(patchPower(state, { visit: null }), 'visit');
}
export function visitOvernight(state: SimState): SimState {
  const visit = visitor(state);
  if (visit?.notice) return state.day > visit.day + NOTICE_DAYS ? settled(owe(state, visit.penalty), true) : state;
  if (visit) return visit.day < state.day ? missed(state) : state;
  if (since(state, 'visit') < REST || dayRoll(state.day, 790) >= visitChance(state)) return state;
  return patchPower(state, { visit: { day: state.day, minute: Math.round(OPENS + SPAN * dayRoll(state.day, 791)), notice: false, penalty: 0 } });
}

export const payPenalty = (state: SimState, times = 1): SimState => {
  const amount = Math.round(penalty(state) * times);
  return state.balanceInr < amount ? settled(owe(state, amount), found(state)) : settled(applyEffects(state, { cash: -amount }), found(state));
};
/** `share` is what bargaining has left of his first idea. */
export function payOfficer(state: SimState, share = 1): SimState {
  const paid = payRate(state, POWER_OFFICE, teaMoney(state) * share);
  return paid === state ? state : settled(paid, found(state));
}
/** Papers on the table. He has nothing to find, and asks for less the next time. */
export const showPapers = (state: SimState): SimState => papersInOrder(state) && !hooked(state) ? settled(refuseRate(state, POWER_OFFICE), false) : state;
/** The hook came down before he was out of the jeep. A wire still swings; that is not evidence. */
export const nothingFound = (state: SimState): SimState => settled(state, false);

const charm = (state: SimState): number => level(state, 'charm');
export const talksHimOut = (state: SimState, seed: number): boolean => dayRoll(state.day * 7 + seed, 792) < 0.18 + 0.05 * charm(state);
export const bargains = (state: SimState, seed: number): boolean => dayRoll(state.day * 7 + seed, 793) < 0.45 + 0.05 * charm(state);
