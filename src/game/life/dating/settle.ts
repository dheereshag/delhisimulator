import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { hygienePenalty } from '../../hygiene.ts';
import { applyEffects } from '../effects.ts';
import { dressedUp } from '../enclave/wardrobe.ts';
import { takeTime } from '../../simulation.ts';
import { track } from '../stats.ts';
import { awayFor } from './clock.ts';
import { feel, type Feel } from './feelings.ts';
import { kindOf, type KindId } from './kinds.ts';
import { womanOf } from './people.ts';
import { engage } from './wedding.ts';
import { isAsk, type Ask, type Script } from './script.ts';
import { isSpecial, SPECIALS } from './specials.ts';
import { bondOf, datingOf, mark, patchDating, setBond, WOMAN_IDS, write, type Plan, type WomanId } from './state.ts';

/** What comes back from the scene: which reply he gave to each question, how the playing went, and whether he let the silence be. */
export type Outcome = Readonly<Record<string, number>>;

const asksOf = ({ parts }: Script): Ask[] => parts.flatMap(part => 'talk' in part ? part.talk.filter(isAsk) : []);

/** Three quiet days after a no, and a week after an ending. */
const QUIET = { no: 3, end: 7 } as const;
const LIE_LASTS = 5;

/** What they were stays in the diary, except for the key and for whatever they had still planned. */
export function part(state: SimState, id: WomanId, quiet: number): SimState {
  const { marks } = bondOf(state, id);
  const { plan, wedding, answers } = datingOf(state);
  const free = patchDating(state, {
    plan: plan?.who === id ? null : plan, wedding: wedding?.who === id ? null : wedding,
    answers: answers.filter(({ who }) => who !== id), sinks: { his: 0, hers: 0, day: 0 },
  });
  return setBond(free, id, { stage: 'past', quarrel: null, waiting: 0, quietUntil: state.day + quiet, marks: marks.filter(mark => mark !== 'home') });
}

/** Whoever else he has been seeing hears it from him, and on the same evening. */
function tellTheOthers(state: SimState, id: WomanId): SimState {
  return WOMAN_IDS.filter(other => other !== id && bondOf(state, other).stage === 'seeing').reduce((next, other) => {
    const said = write(next, other, 'There is somebody I am with now. I wanted you to hear it from me.', true);
    return feel(part(write(said, other, womanOf(other).says.ended), other, QUIET.end), other, { trust: 5 });
  }, state);
}

/** What a reply does beyond a feeling. */
function heed(state: SimState, id: WomanId, flag: string): SimState {
  const bond = bondOf(state, id);
  const [what, rest = ''] = flag.split(':');
  switch (what) {
    case 'used': return setBond(state, id, { used: [...bond.used, rest] });
    case 'truth': return setBond(state, id, { truths: [...bond.truths, rest] });
    case 'lie': return setBond(state, id, { lies: { ...bond.lies, [rest]: state.day + LIE_LASTS + Math.floor(dayRoll(state.day, 5301) * 6) } });
    case 'ring': return mark(applyEffects(state, { cash: -Math.min(Number(rest), Math.max(0, state.balanceInr)) }), id, flag);
    case 'mended': return setBond(state, id, { quarrel: null });
    case 'slow': return mark(state, id, 'slow:' + state.day);
    case 'notyet': return mark(state, id, 'notyet:' + bond.dates);
    case 'home': return setBond(mark(state, id, 'home'), id, { stage: 'home' });
    case 'friends': return part(state, id, QUIET.no);
    case 'end': return part(state, id, QUIET.end);
    case 'yes': return tellTheOthers(setBond(state, id, { stage: 'together' }), id);
    case 'engaged': return engage(setBond(state, id, { stage: 'engaged' }), id);
    default: return state;
  }
}

/** Kindness to people who are working counts for some of them more than for others. */
function weighed(change: Feel, flag: string | undefined, kind: number): Feel {
  if (flag !== 'kind' && flag !== 'unkind') return change;
  const by = 0.5 + 0.5 * kind;
  return Object.fromEntries(Object.entries(change).map(([key, value]) => [key, Math.round(value * by)]));
}

/** Everything that was said, one question after the other. */
export function hear(state: SimState, id: WomanId, script: Script, outcome: Outcome): SimState {
  return asksOf(script).reduce((next, { id: name, replies }) => {
    const given = outcome['ask:' + name];
    if (given === undefined) return next;
    const { feel: change, flag } = replies[given];
    const bond = bondOf(next, id);
    next = setBond(next, id, { asked: { ...bond.asked, [name]: given } });
    if (name.startsWith('talk:')) next = mark(next, id, name);
    if (name.startsWith('mishap:')) next = patchDating(next, { mishaps: [...datingOf(next).mishaps, name.slice(7)].slice(-4) });
    next = feel(next, id, weighed(change, flag, womanOf(id).cares.kind));
    return flag ? heed(next, id, flag) : next;
  }, state);
}

/** What she told him this evening, unless he left before she got to it. */
export function told(state: SimState, id: WomanId, script: Script): SimState {
  const bond = bondOf(state, id);
  const spoken = new Set(script.parts.flatMap(part => 'talk' in part ? part.talk.map(beat => 'text' in beat ? beat.text : '') : []));
  const fact = womanOf(id).facts.find(({ id: name, tells }) => !bond.told.includes(name) && spoken.has(tells[0].replace(/^\(\w+\) /, '')));
  return fact ? setBond(state, id, { told: [...bond.told, fact.id] }) : state;
}

/** Skill is pleasant, and a disaster is funny. Nobody has ever left somebody over a pancake. */
export const played = (quality: number): Feel => quality >= 0.7 ? { interest: 5, comfort: 4 } : quality >= 0.4 ? { interest: 3, comfort: 3 } : { interest: 2, comfort: 5 };

function taste(state: SimState, id: WomanId, kind: KindId): Feel {
  const { loves, dreads } = womanOf(id);
  const often = bondOf(state, id).kinds[kind] ?? 0;
  if (dreads.includes(kind)) return { interest: 0, comfort: 1, trust: 1 };
  if (loves.includes(kind)) return { interest: 4, comfort: 3, trust: 1 };
  return often >= 3 ? { interest: 0, comfort: 2 } : { interest: 2, comfort: 2, trust: 1 };
}

/** Being late costs trust, and saying so beforehand gives most of it back. */
export function lateness(late: number, warned: boolean, cares: number): Feel {
  if (late < 6) return { trust: 2 };
  const by = late < 25 ? 1 : 2.5;
  return { trust: -Math.round(by * (1 + cares) * (warned ? 0.3 : 1)), comfort: warned ? 0 : -Math.round(by) };
}

const spend = (state: SimState, minutes: number, cash: number, more: { hp?: number; fun?: number; xp?: ReturnType<typeof kindOf>['xp'] } = {}): SimState =>
  takeTime(state, minutes, { ...more, cash: -Math.min(-cash, Math.max(0, state.balanceInr)) });

/** Soap and an ironed shirt, to somebody who minds. Whoever does not mind only makes a joke about it. */
export function neatness(state: SimState, cares: number): Feel {
  const smells = hygienePenalty(state);
  return smells > 1 ? { interest: -2 * cares, comfort: -cares } : { interest: Number(dressedUp(state)), comfort: Number(!smells) };
}

function afterwards(state: SimState, id: WomanId, quality: number): SimState {
  const { says } = womanOf(id);
  return write(state, id, quality < 0.4 ? says.poor : says.good[bondOf(state, id).dates % says.good.length]);
}

/** An evening is over. Returns the world the morning after, more or less. */
export function settle(state: SimState, plan: Plan, script: Script, outcome: Outcome, late: number): SimState {
  const { who, kind } = plan;
  const id = who;
  const quality = outcome.act ?? 0.6;
  let next = hear(told(state, id, script), id, script, outcome);
  if (isSpecial(kind)) return occasion(next, id, kind, quality);
  const { minutes, cash, hp, fun, xp, away } = kindOf(kind);
  const { cares } = womanOf(id);
  for (const change of [taste(next, id, kind as KindId), lateness(late, plan.late, cares.late), neatness(state, cares.clean), ...(outcome.act === undefined ? [] : [played(quality)]), ...(outcome.quiet ? [{ comfort: 4 }] : [])]) next = feel(next, id, change);
  const bond = bondOf(next, id);
  // Only an ending on this very evening asks for quiet days.
  const over = bond.stage === 'past' && bond.quietUntil > state.day;
  next = setBond(next, id, {
    stage: !over && ['met', 'past'].includes(bond.stage) ? 'seeing' : bond.stage,
    dates: bond.dates + 1, datedOn: next.day, kinds: { ...bond.kinds, [kind]: (bond.kinds[kind] ?? 0) + 1 }, waiting: 0,
  });
  if ('quiet' in outcome) next = mark(next, id, 'hand');
  const later = away ? spend(awayFor(next, minutes), 0, cash, { hp, fun, xp }) : spend(next, minutes, cash, { hp, fun, xp });
  return track(over ? later : afterwards(later, id, quality), 'dates');
}

function occasion(state: SimState, id: WomanId, kind: Plan['kind'], quality: number): SimState {
  const { minutes, cash } = SPECIALS[kind as keyof typeof SPECIALS];
  let next = spend(state, minutes, cash, { fun: 8 });
  if (['friend', 'parents', 'mum', 'families'].includes(kind)) next = mark(next, id, kind);
  if (kind === 'families') next = feel(next, id, { ...played(quality), trust: 5 });
  const bond = bondOf(next, id);
  return setBond(next, id, { datedOn: next.day, waiting: 0, quarrel: bond.stage === 'past' ? null : bond.quarrel });
}

/** An evening on his own does him exactly as much good. */
export function settleAlone(state: SimState, kind: KindId): SimState {
  const { minutes, cash, hp, fun, xp } = kindOf(kind);
  const { alone } = datingOf(state);
  return patchDating(spend(state, minutes, Math.round(cash / 2), { hp, fun, xp }), { alone: alone + 1, aloneOn: state.day });
}
