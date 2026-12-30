import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { onTrip, tripOf } from '../journey.ts';
import { hearts } from '../social.ts';
import { failing, feel, firstLook, weekOf } from './feelings.ts';
import { deliver, missed } from './diary.ts';
import { pick } from './evening.ts';
import { womanOf } from './people.ts';
import { part } from './settle.ts';
import { bondOf, committed, datingOf, livesWith, patchDating, setBond, WOMAN_IDS, write, type WomanId } from './state.ts';
import type { Trouble } from './types.ts';

/** Friends from the office are people one has already met. */
const KNOWN_AT = 2;
const COLLEAGUES = ['priya', 'kavya'] as const;

export function meet(state: SimState, id: WomanId): SimState {
  return feel(setBond(state, id, { stage: 'met', metOn: state.day, goalWeek: weekOf(state.day) }), id, firstLook(state));
}

function introduce(state: SimState): SimState {
  return COLLEAGUES.filter(id => bondOf(state, id).stage === 'stranger' && hearts(state, id) >= KNOWN_AT)
    .reduce((next, id) => feel(meet(next, id), id, { comfort: 8, trust: 6 }), state);
}

/** Nobody writes to a man who is sitting next to her on the plane. */
const besideHim = (state: SimState, id: WomanId): boolean => onTrip(state) && tripOf(state)!.companion === id;

/** Her week goes on, and she tells him about it if they are talking. */
function work(state: SimState, id: WomanId): SimState {
  const bond = bondOf(state, id);
  const { goal: { steps } } = womanOf(id);
  if (besideHim(state, id) || bond.goalWeek >= weekOf(state.day) || bond.goal >= steps.length) return state;
  const next = setBond(state, id, { goal: bond.goal + 1, goalWeek: weekOf(state.day) });
  return bond.comfort >= 35 && bond.stage !== 'past' ? write(next, id, steps[bond.goal]) : next;
}

const upset = (state: SimState, id: WomanId, about: Trouble): SimState =>
  bondOf(state, id).quarrel ? state : write(setBond(state, id, { quarrel: about, quarrelOn: state.day }), id, womanOf(id).quarrels[about].text);

/** Things that are not true come out on their own, usually at a ticket window. */
function truth(state: SimState, id: WomanId): SimState {
  const { lies, stage } = bondOf(state, id);
  const out = Object.keys(lies).filter(what => lies[what] <= state.day);
  if (!out.length) return state;
  const rest = Object.fromEntries(Object.entries(lies).filter(([what]) => !out.includes(what)));
  const next = feel(setBond(state, id, { lies: rest, truths: [...bondOf(state, id).truths, ...out] }), id, { trust: -6 - 4 * womanOf(id).cares.truth, comfort: -4 });
  return stage === 'past' ? next : upset(next, id, 'lie');
}

const LONG_DAY = 9 * 60;
const SINK_FULL = 3;

/** Quarrels about real things, and only between people who have something to lose. */
function friction(state: SimState, before: SimState, id: WomanId): SimState {
  const bond = bondOf(state, id);
  if (!committed(bond.stage)) return state;
  const { sinks } = datingOf(state);
  if (livesWith(state) === id && sinks.hers - sinks.his >= SINK_FULL) return upset(patchDating(state, { sinks: { ...sinks, his: sinks.hers } }), id, 'turn');
  if (livesWith(state) === id && !bond.truths.includes('debt') && state.life.loans.active.some(({ late }) => late > 0)) return upset(setBond(state, id, { truths: [...bond.truths, 'debt'] }), id, 'money');
  const alone = state.day - bond.datedOn;
  return before.workedToday >= LONG_DAY && alone >= 4 && dayRoll(state.day, 5500) < 0.3 * (1 + womanOf(id).cares.work) ? upset(state, id, 'work') : state;
}

/** A quarrel that is left lying about does not get better. */
function fester(state: SimState, id: WomanId): SimState {
  const { quarrel, quarrelOn, stage, datedOn } = bondOf(state, id);
  if (quarrel) return state.day - quarrelOn > 2 ? feel(state, id, { comfort: -3, trust: -2 }) : state;
  return ['seeing', 'together'].includes(stage) && state.day - datedOn > 9 ? feel(state, id, { interest: -2 }) : state;
}

function goodbye(state: SimState, id: WomanId): SimState {
  const bond = bondOf(state, id);
  if (!['seeing', 'together', 'home'].includes(bond.stage) || bond.dates < 1 || !failing(bond)) return state;
  const { plan } = datingOf(state);
  return part(write(plan?.who === id ? patchDating(state, { plan: null }) : state, id, womanOf(id).says.over), id, 7);
}

function morning(state: SimState, id: WomanId): SimState {
  const { interest, quarrel, stage } = bondOf(state, id);
  const often = livesWith(state) === id ? 0 : interest > 70 ? 0.45 : interest > 50 ? 0.25 : 0;
  if (quarrel || besideHim(state, id) || !['met', 'seeing', 'together', 'engaged'].includes(stage) || dayRoll(state.day, 5600 + WOMAN_IDS.indexOf(id)) >= often) return state;
  return write(state, id, pick(womanOf(id).says.morning, dayRoll(state.day, 5700)));
}

/** She has washed up when it was her turn. She always has. While he is abroad it is nobody’s turn. */
function sink(state: SimState): SimState {
  const { sinks } = datingOf(state);
  return livesWith(state) && !onTrip(state) && state.day % 2 === 0 ? patchDating(state, { sinks: { ...sinks, hers: sinks.hers + 1, day: state.day } }) : state;
}

const known = (state: SimState): WomanId[] => WOMAN_IDS.filter(id => bondOf(state, id).stage !== 'stranger');

function newDay(state: SimState, before: SimState): SimState {
  const steps = [work, truth, (next: SimState, id: WomanId) => friction(next, before, id), fester, goodbye, morning];
  return known(state).reduce((next, id) => steps.reduce((one, step) => step(one, id), next), patchDating(sink(state), { day: state.day }));
}

/** Runs after any amount of time has gone by. */
export function pass(state: SimState, before: SimState): SimState {
  const next = missed(deliver(introduce(state)));
  return datingOf(next).day >= next.day ? next : newDay(next, before);
}

