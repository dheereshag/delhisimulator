import type { SimState } from '../../types.ts';
import { advanceMinutes, isSunday } from '../../simulation.ts';
import { dayRoll } from '../../weather.ts';
import { applyEffects } from '../effects.ts';
import { holds, papersOf, patchPapers, receive, remember, type Guest, type Job } from '../papers.ts';
import { workday } from './visit.ts';

/** He comes between ten and five, which is as exact as it gets. */
const FIRST = 600;
const SPREAD = 330;
/** How long he stands at a gate before he writes “not found”. */
export const PATIENCE = 60;
export const EVENING = 1110;
/** Things put in order out of four, before the report is a pleasure to write. */
export const ENOUGH = 2;
export const REVISIT = 2;

/** On the day he is due, the hour is already decided. Only nobody says so. */
export function expect(state: SimState): SimState {
  const { stage, due, guest } = papersOf(state);
  if (stage !== 'granted' || state.day < due || guest?.day === state.day || isSunday(state.day)) return state;
  const from = FIRST + Math.floor(dayRoll(state.day, 640) * SPREAD);
  return state.minuteOfDay >= from ? patchPapers(state, { due: workday(state.day + 1) }) : patchPapers(state, { guest: { day: state.day, from, until: from + PATIENCE, rang: false, moved: false, done: [] } });
}

const patchGuest = (state: SimState, change: Partial<Guest>): SimState => {
  const { guest } = papersOf(state);
  return guest ? patchPapers(state, { guest: { ...guest, ...change } }) : state;
};

export const answered = (state: SimState): SimState => patchGuest(state, { rang: true });
/** After six he is a private person with bad knees. He comes anyway, once. */
export const comeLater = (state: SimState): SimState => patchGuest(state, { from: EVENING, until: EVENING + PATIENCE, rang: false, moved: true });

/** Once somebody has opened the door to him, he does not look at the clock. */
export const talking = (state: SimState): SimState => patchGuest(state, { until: Math.max(papersOf(state).guest?.until ?? 0, state.minuteOfDay + 90) });

export type Presence = 'none' | 'coming' | 'here' | 'gone';
export function presence(state: SimState): Presence {
  const { guest } = papersOf(state);
  if (!guest || papersOf(state).stage !== 'granted') return 'none';
  if (guest.day < state.day || state.minuteOfDay > guest.until) return 'gone';
  return state.minuteOfDay >= guest.from ? 'here' : 'coming';
}

export const did = (state: SimState, job: Job): boolean => papersOf(state).guest?.done.includes(job) ?? false;
export const doJob = (state: SimState, job: Job): SimState => did(state, job) ? state : patchGuest(state, { done: [...papersOf(state).guest?.done ?? [], job] });
export const tidy = (state: SimState): boolean => (papersOf(state).guest?.done.length ?? 0) >= ENOUGH;

/** “Applicant not found.” Two days later he looks again, in the same place, with the same knees. */
export function notFound(state: SimState): SimState {
  return patchPapers(state, { guest: null, absent: papersOf(state).absent + 1, due: workday(state.day + REVISIT) });
}

/** The landlady’s letter tells the station what the constable could not see. */
export const canShowLetter = (state: SimState): boolean => {
  const { stage, absent, guest } = papersOf(state);
  return stage === 'granted' && absent > 0 && !guest && holds(state, 'letter');
};
export const showLetter = (state: SimState): SimState => canShowLetter(state) ? reported(advanceMinutes(state, 40)) : state;

/** Signed. From now on it is a file among files. */
export function reported(state: SimState, chair = false): SimState {
  const next = patchPapers(state, { stage: 'reported', guest: null, due: state.day + 1 });
  return chair ? remember(applyEffects(next, { xp: { charm: 10 } }), 'chair') : next;
}

/** How long a file sleeps if nobody wakes it. */
export const SLEEPS = 4;
export const asleep = ({ day, life: { papers } }: SimState): boolean => papers.stage === 'reported' && day >= papers.due;

const PRINTS = 2;
/** The seal, and a machine in another part of town. */
export const released = (state: SimState): SimState => papersOf(state).stage === 'reported' ? patchPapers(state, { stage: 'printing', due: state.day + PRINTS }) : state;

// --- The postman ---

const ROUND = { from: 660, to: 780 } as const;
/** On his own time, for somebody who is never in. */
const AFTER_WORK = { from: 1110, to: 1230 } as const;
/** After so many empty gates he gives it to the landlady, who has signed for worse. */
const GIVES_UP = 2;
const tired = (state: SimState): boolean => papersOf(state).unmet >= GIVES_UP;
/** Only Room 11 comes with somebody who signs for him. */
const signedFor = (state: SimState): boolean => state.life.property.home === 'room' && tired(state);
export const postHours = (state: SimState): { from: number; to: number } => tired(state) ? AFTER_WORK : ROUND;

export const atGate = (state: SimState): boolean => {
  const { stage, due } = papersOf(state);
  const { from, to } = postHours(state);
  return stage === 'posted' && !signedFor(state) && state.day >= due && !isSunday(state.day) && state.minuteOfDay >= from && state.minuteOfDay < to;
};
export const withLandlady = (state: SimState): boolean => papersOf(state).stage === 'posted' && signedFor(state);

export function postMissed(before: SimState, state: SimState): boolean {
  const { to } = postHours(state);
  return atGate({ ...state, minuteOfDay: to - 1 }) && before.day === state.day && before.minuteOfDay < to && state.minuteOfDay >= to;
}

export const missPost = (state: SimState): SimState => patchPapers(state, { unmet: papersOf(state).unmet + 1, due: workday(state.day + 1) });

const digits = (state: SimState): string => String(1_000_000 + Math.floor(dayRoll(state.day, 660) * 8_999_999));

/** Navy blue, thirty-six pages, and his name on one of them. */
export function handOver(state: SimState): SimState {
  if (papersOf(state).stage !== 'posted') return state;
  return applyEffects(patchPapers(state, { stage: 'issued', issued: state.day, number: 'Z' + digits(state) }), { fun: 40, mood: 'happy', friends: { mom: 60 } });
}

/** What happens to a file overnight, without anybody lifting a finger. */
export function overnight(state: SimState): SimState {
  const { stage, due } = papersOf(state);
  if (stage === 'reported' && state.day >= due + SLEEPS) return released(state);
  if (stage === 'printing' && state.day >= due) return patchPapers(state, { stage: 'posted', due: workday(state.day), unmet: 0 });
  return state;
}

export const writeLetter = (state: SimState): SimState => receive(state, 'letter');
