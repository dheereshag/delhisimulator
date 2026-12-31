import type { SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';
import { complained, reportable as payment } from '../rate.ts';
import { FILE_NUMBER, papersOf, patchPapers, remember, type Complaint } from '../papers.ts';
import { dayRoll } from '../../weather.ts';
import { OFFICES, OFFICE_IDS, type OfficeId } from './offices.ts';

/** The form asks for four things. All of them were on a nameplate, over a window, on the wall and on his slip. */
export const FACTS = ['name', 'counter', 'time', 'file'] as const;
export type Fact = typeof FACTS[number];
export const FACT_LABELS: Record<Fact, string> = { name: 'Who was it?', counter: 'Where?', time: 'When?', file: 'Your file number' };

/** Right answers needed before anybody has to read the rest. */
export const STRONG = 3;
/** Days between the steps that take care of themselves. */
export const WAITS = { filed: 1, asked: 2, moved: 1 } as const;
export const QUESTION_PRICE = 10;
/** A week in which one can still complain. */
const FRESH = 7;

const HALF_DAYS = ['Before eleven', '11 to 1', '1 to 3', 'After three'] as const;
const halfDay = (minute: number): string => HALF_DAYS[minute < 660 ? 0 : minute < 780 ? 1 : minute < 900 ? 2 : 3];

export const complaintFor = (state: SimState, office: string): Complaint | undefined => papersOf(state).complaints.find(one => one.office === office);
export const running = (state: SimState): Complaint[] => papersOf(state).complaints.filter(({ step }) => step !== 'heard' && step !== 'returned');

/** Whoever mentioned money within the last week, and has not heard about it yet. */
export function reportable(state: SimState): OfficeId[] {
  const { heard } = papersOf(state);
  return OFFICE_IDS.filter(id => {
    const known = complaintFor(state, id);
    return heard[id] && state.day - heard[id].day <= FRESH && (!known || known.step === 'returned');
  });
}

export function answersTo(state: SimState, office: OfficeId): Record<Fact, string> {
  const { name, counter } = OFFICES[office];
  return { name, counter, time: halfDay(papersOf(state).heard[office]?.minute ?? 0), file: FILE_NUMBER };
}

const shuffled = <T>(list: readonly T[], seed: number): T[] => list.map((one, i) => ({ one, order: dayRoll(seed, 800 + i) })).sort((a, b) => a.order - b.order).map(({ one }) => one);

/** The right one among some that sound like it. */
export function choicesFor(office: OfficeId, fact: Fact): readonly string[] {
  if (fact === 'time') return HALF_DAYS;
  if (fact === 'file') return ['DL-26-4417', FILE_NUMBER, 'DL-62-4471'];
  const right = OFFICES[office][fact];
  const others = OFFICE_IDS.filter(id => id !== office).map(id => OFFICES[id][fact]);
  return shuffled([right, ...shuffled(others, OFFICE_IDS.indexOf(office)).slice(0, 2)], office.length + OFFICE_IDS.indexOf(office));
}

function put(state: SimState, one: Complaint): SimState {
  return patchPapers(state, { complaints: [...papersOf(state).complaints.filter(({ office }) => office !== one.office), one] });
}

export function complain(state: SimState, office: OfficeId, given: Partial<Record<Fact, string>>): SimState {
  if (!reportable(state).includes(office)) return state;
  const truth = answersTo(state, office);
  const right = FACTS.filter(fact => given[fact] === truth[fact]).length;
  return put(state, { office, right, step: 'filed', day: state.day, paid: payment(state, office) });
}

const step = (state: SimState, office: string, from: Complaint['step'], to: Complaint['step']): SimState => {
  const known = complaintFor(state, office);
  return known?.step === from ? put(state, { ...known, step: to, day: state.day }) : state;
};

export const reopen = (state: SimState, office: string): SimState => step(state, office, 'resolved', 'reopened');

/** Three ways to ask the same thing. The office is only afraid of the short one. */
export const QUESTIONS = [
  { id: 'long', text: 'With reference to the above, and without prejudice to the below, kindly explain everything.', works: false, reply: 'Your question has been forwarded to Everything.' },
  { id: 'angry', text: 'What is wrong with you people?', works: false, reply: 'The information requested is not held in a single place.' },
  { id: 'short', text: 'Who has my file, and since when?', works: true, reply: 'Received. A chair was heard moving.' },
] as const;
export type QuestionId = typeof QUESTIONS[number]['id'];

/** Ten rupees and one sentence. A question that asks for nothing gets exactly that. */
export function askInWriting(state: SimState, office: string, id: QuestionId): SimState {
  if (complaintFor(state, office)?.step !== 'reopened' || state.balanceInr < QUESTION_PRICE) return state;
  const paid = applyEffects(state, { cash: -QUESTION_PRICE });
  return QUESTIONS.find(one => one.id === id)!.works ? step(paid, office, 'reopened', 'asked') : paid;
}

/** What the night does to all of them. */
export function nextMorning(state: SimState): { state: SimState; news: { office: OfficeId; step: Complaint['step'] }[] } {
  const news: { office: OfficeId; step: Complaint['step'] }[] = [];
  const move = (one: Complaint, to: Complaint['step']): Complaint => {
    news.push({ office: one.office as OfficeId, step: to });
    return { ...one, step: to, day: state.day };
  };
  const complaints = papersOf(state).complaints.map(one => {
    const age = state.day - one.day;
    if (one.step === 'filed' && age >= WAITS.filed) return move(one, one.right >= STRONG ? 'resolved' : 'returned');
    if (one.step === 'asked' && age >= WAITS.asked) return move(one, 'moved');
    return one;
  });
  return { state: news.length ? patchPapers(state, { complaints }) : state, news };
}

/** Where they ask him to come. A constable does not get a room for it, so he borrows the hut. */
export const meetingAt = (office: OfficeId): string => OFFICES[office === 'police:visit' ? 'police:records' : office].counter;
export const summoned = (state: SimState, office: OfficeId): boolean => complaintFor(state, office)?.step === 'moved';

/** The end of it, face to face. Where it happened stays changed. */
export function settle(state: SimState, office: OfficeId): SimState {
  const next = step(state, office, 'moved', 'heard');
  return next === state ? state : applyEffects(remember(complained(next, office, complaintFor(state, office)!.paid), `heard:${office}`), { fun: 20, xp: { charm: 25 } });
}

/** The fan turns, the camera looks, and the board is painted on the wall. */
export const reformed = (state: SimState): boolean => complaintFor(state, 'permit:b')?.step === 'heard' || papersOf(state).once.includes('heard:permit:b');
