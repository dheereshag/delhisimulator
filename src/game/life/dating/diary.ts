import type { SimState } from '../../types.ts';
import { formatClock, isSunday } from '../../simulation.ts';
import { weekday } from '../../calendar.ts';
import { answersIn, feel, would } from './feelings.ts';
import { cannot, kindOf, slots, type KindId, type Slot } from './kinds.ts';
import { womanOf } from './people.ts';
import { onTrip, tripOf } from '../journey.ts';
import { isSpecial, SPECIALS } from './specials.ts';
import { bondOf, committed, datingOf, now, partnerOf, patchDating, setBond, write, type Plan, type WomanId } from './state.ts';
import { spotOf, type Spot } from '../stories/spots.ts';
import { frontOf } from '../../art/homes/plan.ts';
import { addressOf, isForSale, propertyOf } from '../property.ts';
import { pick } from './evening.ts';
import { dayRoll } from '../../weather.ts';

/** How long before the hour she is there, and the last minute at which he can still find her. */
export const EARLY = 25;
export const WAITS = 45;

const planned = (kind: string): { name: string; at: Parameters<typeof spotOf>[0]; hours: readonly number[] } => isSpecial(kind) ? SPECIALS[kind] : kindOf(kind);
export const planName = (kind: string): string => planned(kind).name;
export const planTitle = ({ kind, who }: Pick<Plan, 'kind' | 'who'>): string => planName(kind) + (isSpecial(kind) ? ' · ' : ' with ') + womanOf(who).name;
export const planAt = ({ kind }: Pick<Plan, 'kind'>) => planned(kind).at;
/** An evening at his place that is no longer behind the gate in Lane No. 9, because he has moved. */
export const atNewHome = (state: SimState, plan: Pick<Plan, 'kind'>): boolean => planAt(plan) === 'lane' && isForSale(propertyOf(state).home);
export const planSpot = (state: SimState, plan: Pick<Plan, 'kind'>): Spot =>
  atNewHome(state, plan) ? { ...frontOf(state).door, name: `your door at ${addressOf(state, propertyOf(state).home)}` } : spotOf(planAt(plan));
export const whenText = (today: number, { day, minute }: Slot): string =>
  `${day === today ? 'today' : day === today + 1 ? 'tomorrow' : weekday(day)} at ${formatClock(minute)}`;

/** What he writes when he asks. */
const inviting = (kind: string, when: string): string => isSpecial(kind) ? `${SPECIALS[kind].asks}? ${when[0].toUpperCase()}${when.slice(1)}, perhaps.` : `${planName(kind)}, ${when}? I would like that.`;

/** Her answer with the time in it, which may be how the sentence begins. */
const agreeing = (words: string, when: string): string => words.replace('{when}', when).replace(/(^|[.!?] )[a-z]/g, first => first.toUpperCase());

const atWork = (id: WomanId, { day, minute }: Slot): boolean => {
  const { busy } = womanOf(id);
  return (isSunday(day) ? busy.sunday : busy.weekday).some(([from, to]) => minute > (from - 1) * 60 && minute < to * 60);
};

export function specialSlots(state: SimState, kind: string, most = 4): Slot[] {
  const found: Slot[] = [];
  for (let day = state.day; found.length < most && day < state.day + 7; day++) {
    for (const hour of planned(kind).hours) if (found.length < most && !(day === state.day && hour * 60 < state.minuteOfDay + 40)) found.push({ day, minute: hour * 60 });
  }
  return found;
}
export const slotsFor = (state: SimState, kind: string): Slot[] => isSpecial(kind) ? specialSlots(state, kind) : slots(state, kind as KindId);

/** Why he cannot ask her at all at the moment, or null. */
export function mayNotAsk(state: SimState, id: WomanId): string | null {
  const bond = bondOf(state, id);
  const partner = partnerOf(state);
  const { plan, answers } = datingOf(state);
  if (bond.stage === 'stranger') return 'You have not met';
  if (partner && partner !== id) return `You are with ${womanOf(partner).name}`;
  if (state.day < bond.quietUntil) return 'She asked for a few quiet days. Give them to her';
  if (onTrip(state)) return 'You are in another country. Ask her when you are back';
  if (plan) return `You already have plans with ${womanOf(plan.who).name}`;
  const asked = answers.find(answer => answer.plan);
  if (asked) return asked.who === id ? 'You have asked. She is thinking' : `You have asked ${womanOf(asked.who).name}, and she is still thinking`;
  if (bond.waiting >= 2) return 'She has a phone. She has seen it';
  return null;
}

interface Verdict { text: string; yes: boolean; change?: Parameters<typeof feel>[2]; quiet?: number }

function verdict(state: SimState, id: WomanId, kind: string, slot: Slot): Verdict {
  const { says } = womanOf(id);
  const bond = bondOf(state, id);
  // Every evening and every step they take together moves her on to the next of her answers.
  const another = says.yes[(bond.dates + bond.marks.length) % says.yes.length];
  if (isSpecial(kind)) return { yes: true, text: kind === 'sorry' ? 'All right. I will be there.' : kind === 'end' ? 'You sound odd. All right.' : agreeing(another, whenText(state.day, slot)) };
  if (bond.stage === 'past' && !(bond.interest >= 45 && bond.trust >= 45)) return { yes: false, text: says.no, quiet: 7, change: { comfort: 2 } };
  if (!would.coffee(bond)) return bond.noes > 0
    ? { yes: false, text: says.no, quiet: 3, change: { comfort: 5 } }
    : { yes: false, text: says.notYet, quiet: 1, change: { comfort: 1 } };
  if (atWork(id, slot)) return { yes: false, text: says.busy };
  if (kindOf(kind).after && bond.dates < kindOf(kind).after!) return { yes: false, text: 'That sounds lovely, and rather big. Can we do something smaller first?' };
  return { yes: true, text: agreeing(another, whenText(state.day, slot)) };
}

const answer = (state: SimState, who: WomanId, text: string, plan: Plan | null = null): SimState =>
  patchDating(state, { answers: [...datingOf(state).answers, { who, text, plan, at: now(state) + answersIn(bondOf(state, who)) }] });

/** He asks. She thinks about it for as long as she thinks about him. */
export function askOut(state: SimState, id: WomanId, kind: string, slot: Slot): SimState {
  if (mayNotAsk(state, id) || (!isSpecial(kind) && (bondOf(state, id).quarrel || cannot(state, kind as KindId, slot.day, slot.minute)))) return state;
  const { yes, text, change, quiet } = verdict(state, id, kind, slot);
  const asked = write(state, id, inviting(kind, whenText(state.day, slot)), true);
  const plan = { who: id, kind, late: false, ...slot };
  const told = answer(asked, id, text, yes ? plan : null);
  const bond = bondOf(told, id);
  const next = setBond(told, id, { noes: bond.noes + Number(!yes && !!quiet), quietUntil: quiet ? state.day + quiet : bond.quietUntil });
  return change ? feel(next, id, change) : next;
}

/** Whatever she has decided by now arrives. */
export function deliver(state: SimState): SimState {
  const { answers } = datingOf(state);
  const due = answers.filter(({ at }) => at <= now(state));
  if (!due.length) return state;
  return due.reduce((next, { who, text, plan }) => {
    const { day, minute } = plan ?? { day: 0, minute: 0 };
    const possible = plan && now(next) < (day - 1) * 1440 + minute + WAITS;
    const written = setBond(write(next, who, text), who, { waiting: 0 });
    return possible ? patchDating(written, { plan }) : written;
  }, patchDating(state, { answers: answers.filter(({ at }) => at > now(state)) }));
}

/** Any earlier, and it is not a warning but a habit. */
const WARNS = 90;
export const mayWarn = (state: SimState): boolean => {
  const { plan } = datingOf(state);
  return !!plan && !plan.late && minutesLate(state, plan) > -WARNS;
};

/** “I am running late”, sent before it is true. */
export function warn(state: SimState): SimState {
  const { plan } = datingOf(state);
  if (!plan || !mayWarn(state)) return state;
  return write(patchDating(state, { plan: { ...plan, late: true } }), plan.who, 'I am running late. Order something. I am sorry.', true);
}

/** Calling it off: early is no trouble at all. */
export function callOff(state: SimState): SimState {
  const { plan } = datingOf(state);
  if (!plan) return state;
  const left = (plan.day - 1) * 1440 + plan.minute - now(state);
  const said = write(patchDating(state, { plan: null }), plan.who, 'I cannot make it after all. I am sorry. Another day?', true);
  return feel(answer(said, plan.who, left > 180 ? 'Thank you for telling me in time. Another day.' : 'I already had my shoes on. ...All right.'), plan.who, left > 180 ? {} : { trust: -3, comfort: -2 });
}

export const minutesLate = (state: SimState, { day, minute }: Slot): number => now(state) - ((day - 1) * 1440 + minute);

/** The evening somebody is standing about for. She is there a bit early, and goes when it has become silly to wait. */
export function waitingFor(state: SimState): Plan | null {
  const { plan } = datingOf(state);
  return plan && minutesLate(state, plan) >= -EARLY && minutesLate(state, plan) <= WAITS ? plan : null;
}

/** She is on the trip with him, and needs neither a message nor an evening in Delhi. */
export const besideHim = (state: SimState, id: WomanId): boolean => onTrip(state) && tripOf(state)!.companion === id;

/** She has gone home. If they were away together the evening is only forgotten, by both of them. */
export function missed(state: SimState, before = state): SimState {
  const { plan } = datingOf(state);
  if (!plan || minutesLate(state, plan) <= WAITS) return state;
  if (besideHim(state, plan.who) || besideHim(before, plan.who)) return patchDating(state, { plan: null });
  const { cares, says } = womanOf(plan.who);
  const next = write(patchDating(state, { plan: null }), plan.who, says.gone);
  const hurt = feel(next, plan.who, { trust: -7 - 3 * cares.late, comfort: -6, interest: -4 });
  return committed(bondOf(hurt, plan.who).stage) || bondOf(hurt, plan.who).stage === 'seeing' ? setBond(hurt, plan.who, { quarrel: 'late', quarrelOn: state.day }) : hurt;
}

/** What he can write to her without being asked. */
export const NOTES = {
  morning: { label: 'Say good morning', text: 'Good morning. Nothing in particular. Just that.' },
  goal: { label: 'Ask how her work is going', text: 'How did it go this week? The real version, please.' },
  joke: { label: 'Tell her something silly', text: 'A pigeon has just used the zebra crossing. It waited for the light.' },
} as const;
export type NoteKind = keyof typeof NOTES;

export function mayNotWrite(state: SimState, id: WomanId): string | null {
  const bond = bondOf(state, id);
  if (state.day < bond.quietUntil) return 'She asked for a few quiet days. Give them to her';
  if (bond.quarrel) return 'This is not one for the telephone. Ask to see her';
  if (bond.waiting >= 2) return 'She has a phone. She has seen it';
  return null;
}

export function writeTo(state: SimState, id: WomanId, kind: NoteKind): SimState {
  if (mayNotWrite(state, id)) return state;
  const woman = womanOf(id);
  const bond = bondOf(state, id);
  const again = bond.wroteOn === state.day;
  const sent = setBond(write(state, id, NOTES[kind].text, true), id, { wroteOn: state.day, waiting: bond.waiting + 1 });
  // One message a day is a pleasure. The second one waits until she has time.
  if (again) return bond.waiting ? sent : answer(sent, id, woman.says.hush);
  if (kind === 'goal') {
    const fresh = bond.cheered < bond.goal;
    const said = answer(setBond(sent, id, { cheered: bond.goal }), id, bond.goal ? woman.goal.steps[bond.goal - 1] : 'Nothing yet. Ask me again next week. I would like that.');
    return feel(said, id, fresh ? { interest: 2, comfort: 3, trust: 1 } : { comfort: 1 });
  }
  return feel(answer(sent, id, kind === 'joke' ? 'And did it get across? I have to know.' : pick(woman.says.morning, dayRoll(state.day, 5450))), id, { comfort: 1, interest: Number(kind === 'joke') });
}
