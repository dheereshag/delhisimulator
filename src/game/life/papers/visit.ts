import { patchPapers, papersOf, type Face, type Step, type Visit } from '../papers.ts';
import type { SimState } from '../../types.ts';
import { advanceMinutes, isSunday } from '../../simulation.ts';
import { dayRoll } from '../../weather.ts';
import { applyEffects } from '../effects.ts';
import { clash, missing, NEEDS, outdatedCopies } from './folder.ts';

export const HOURS = { from: 540, to: 1020 } as const;
/** How early he may join the line, and how late he may still pretend that the traffic was at fault. */
const EARLY = 60;
const LATE = 90;

/** The first day from then on that is not a Sunday. */
export const workday = (day: number): number => isSunday(day) ? day + 1 : day;
export const officeOpen = (state: SimState): boolean => !isSunday(state.day) && state.minuteOfDay >= HOURS.from && state.minuteOfDay < HOURS.to;

export type Welcome = 'yes' | 'closed' | 'noslot' | 'otherday' | 'early' | 'late' | 'back';

/** The day is right and the hour is long over. */
export const slotGone = ({ day, minuteOfDay, life: { papers: { slot } } }: SimState): boolean => slot?.day === day && minuteOfDay > slot.minute + LATE;

/** What the guard says to him today. */
export function welcome(state: SimState): Welcome {
  const { slot, visit } = papersOf(state);
  if (!officeOpen(state)) return 'closed';
  if (visit?.day === state.day) return 'back';
  if (!slot) return 'noslot';
  if (slot.day !== state.day) return 'otherday';
  return state.minuteOfDay < slot.minute - EARLY ? 'early' : slotGone(state) ? 'late' : 'yes';
}

/** Game minutes from one number to the next, which are seconds for whoever is holding the token. */
const WAITS: Record<Step, readonly [least: number, more: number]> = { A: [8, 8], B: [16, 10], C: [9, 8] };
/** He has this long to get to the counter. */
export const CALL = 20;
export const MISSED = 10;
export const LUNCH = 18;

const waitFor = (state: SimState, step: Step): number => {
  const [least, more] = WAITS[step];
  return least + Math.floor(dayRoll(state.day, 700 + step.charCodeAt(0)) * more);
};

/** Through the gate, after so many minutes in the sun. */
export function enter(state: SimState, minutes: number): SimState {
  const next = advanceMinutes(state, minutes);
  const { visit } = papersOf(next);
  // Whoever was sent home at closing time goes on where he stopped.
  const step = visit?.step ?? 'A';
  return patchPapers(next, { visit: { day: next.day, step, callAt: next.minuteOfDay + waitFor(next, step), lunch: visit?.lunch ?? false, checked: visit?.checked ?? false, stopped: visit?.stopped ?? false } });
}

const patchVisit = (state: SimState, change: Partial<Visit>): SimState => {
  const { visit } = papersOf(state);
  return visit ? patchPapers(state, { visit: { ...visit, ...change } }) : state;
};

export type Call = 'waiting' | 'called' | 'missed' | 'lunch';

/** Counter B eats when his number is next. It is not personal. It only happens every time. */
export function call(state: SimState): Call {
  const { visit } = papersOf(state);
  if (!visit) return 'waiting';
  const late = state.minuteOfDay - visit.callAt;
  if (late < 0) return visit.step === 'B' && visit.lunch && late >= -LUNCH ? 'lunch' : 'waiting';
  return late <= CALL ? 'called' : 'missed';
}

/** Somebody hangs a small sign on the window, just as he stands up. */
export const lunchBreak = (state: SimState): SimState => patchVisit(state, { lunch: true, callAt: state.minuteOfDay + LUNCH });
export const lunchDue = (state: SimState): boolean => {
  const { visit } = papersOf(state);
  return visit?.step === 'B' && !visit.lunch && !visit.checked && state.minuteOfDay >= visit.callAt;
};
/** The number went by. It comes round again, like everything here. */
export const callAgain = (state: SimState): SimState => patchVisit(state, { callAt: state.minuteOfDay + MISSED });
export const seeFolder = (state: SimState): SimState => patchVisit(state, { checked: true });
export const stopped = (state: SimState): SimState => patchVisit(state, { stopped: true });

export const FORWARD: Record<Step, Step | null> = { A: 'B', B: 'C', C: null };

/** Done at one counter, and a new number for the next. */
export function forward(state: SimState): SimState {
  const { visit } = papersOf(state);
  const step = visit && FORWARD[visit.step];
  return step ? patchVisit(state, { step, callAt: state.minuteOfDay + waitFor(state, step), checked: false }) : state;
}

/** The photograph is taken once, by a machine without mercy, and is good for ten years. */
export const photographed = (state: SimState, face: Face): SimState => forward(patchPapers(advanceMinutes(state, 6), { face }));

/** What is wrong with the folder, in the words of the slip. */
export function complaintsOf(state: SimState): string[] {
  const gaps: string[] = missing(state).map(need => NEEDS.find(({ id }) => id === need)!.label);
  if (clash(state)) gaps.push('Two papers with the same name on them');
  if (!gaps.length && outdatedCopies(state)) gaps.push('Photocopies of the new paper as well');
  return gaps;
}

/** Outside again, with a list. The fee stays paid. */
export function sendHome(state: SimState): SimState {
  const { failed } = papersOf(state);
  return patchPapers(advanceMinutes(state, 5), { stage: 'paid', slot: null, visit: null, slip: complaintsOf(state), failed: failed + 1 });
}

/** The appointment went by without him. The fee stays paid. */
export const forgetSlot = (state: SimState): SimState => patchPapers(state, { slot: null, stage: papersOf(state).stage === 'booked' ? 'paid' : papersOf(state).stage });

/** Mrs. Sahay has stamped every page. */
export function granted(state: SimState): SimState {
  const next = advanceMinutes(state, 12);
  return applyEffects(patchPapers(next, { stage: 'granted', slot: null, visit: null, slip: [], due: workday(next.day + 1), absent: 0 }), { fun: 12, xp: { smarts: 20, charm: 10 } });
}

/** Grover Uncle has seen enough of these slips from the bench opposite. */
export const HELP_AFTER = 2;
export const helpArrives = (state: SimState): boolean => papersOf(state).failed >= HELP_AFTER;
