import { papersOf, patchPapers, type Stage } from '../papers.ts';
import type { SimState } from '../../types.ts';
import { advanceMinutes, isSunday } from '../../simulation.ts';
import { dayRoll } from '../../weather.ts';
import { applyEffects } from '../effects.ts';

/** One page of the form asks one thing, and a paper lies next to it. */
export interface Field {
  ask: string;
  /** What the paper beside it says. */
  beside: readonly [paper: string, words: string];
  options: readonly string[];
  right: number;
  /** What the form thinks of any other answer. */
  wrong: string;
}

const DATES = [
  { ask: 'Date of birth, day first', options: ['14-03-1999', '03-14-1999', '1999-03-14', '14-03-99'], right: 0 },
  { ask: 'Date of birth, month first', options: ['14-03-1999', '03-14-1999', '1999-03-14', '03-14-99'], right: 1 },
  { ask: 'Date of birth, year first, as always', options: ['14-03-1999', '03-14-1999', '1999-03-14', '99-03-14'], right: 2 },
] as const;

const MARKS = [
  { ask: 'Visible mark. “None” is not a mark', options: ['None', 'Scar, left knee', 'I am unmarked', 'See above'], right: 1 },
  { ask: 'Visible mark, visible with trousers on', options: ['Scar, left knee', 'Mole, right hand', 'None', 'Charm'], right: 1 },
] as const;

const BOX = [
  { ask: 'Tick NO if you do not want no text messages for ₹50', options: ['Yes', 'No'], right: 0, wrong: 'You have ordered 400 text messages. Please go back and un-order them.' },
  { ask: 'Do you object to not receiving messages for ₹50?', options: ['Yes', 'No'], right: 1, wrong: 'You have ordered 400 text messages. Please go back and un-order them.' },
] as const;

/** The same form is never the same form twice. */
export function fieldsFor(attempt: number, name: string): Field[] {
  const date = DATES[attempt % DATES.length];
  const mark = MARKS[attempt % MARKS.length];
  const box = BOX[attempt % BOX.length];
  return [
    { ask: 'Name, exactly as on the card', beside: ['Identity card', `Name: ${name}`], options: [`Mr. ${name}`, name, `${name} (me)`], right: 1, wrong: 'The system could not find a Mr. Please leave him out.' },
    { ...date, beside: ['Identity card', 'Born: 14 March 1999'], wrong: 'This date has not happened, or not in that order.' },
    { ask: 'Do you live where you live?', beside: ['Room 11, Lane No. 9', 'Here since last year'], options: ['Yes, since last year', 'Yes', 'No'], right: 0, wrong: 'Since when? The question was clear.' },
    { ...mark, beside: ['In the mirror', 'Knee: cricket, 2011. Right hand: a mole'], wrong: 'This mark is not marked.' },
    { ask: 'Have you ever been somebody else?', beside: ['Nobody', 'It has not come up'], options: ['Yes', 'No', 'Not yet'], right: 1, wrong: 'Then he has to fill in a form of his own.' },
    { ...box, beside: ['Small print', 'The box is ticked already. It means the opposite'] },
  ];
}

export const PATIENCE = 26;
/** Seconds that one press on “I am still here” buys. */
export const MORE = 14;
export const FEE = 2500;

export const canApply = ({ balanceInr }: SimState): boolean => balanceInr >= FEE;

/** It fell asleep, and took everything he had typed with it. That costs a little patience and no money. */
export const thrownOut = (state: SimState): SimState => applyEffects(patchPapers(advanceMinutes(state, 5), { thrown: papersOf(state).thrown + 1 }), { fun: -1 });

export function sendForm(state: SimState): SimState {
  if (papersOf(state).stage !== 'none' || !canApply(state)) return state;
  return applyEffects(patchPapers(state, { stage: 'paid' }), { cash: -FEE, xp: { smarts: 10 } });
}

// --- Appointments ---

/** What the board offers whenever it is not six in the evening. None of them is near anything. */
export const FAR_OFF = [
  { town: 'Lower Dhumri', km: 1140, note: '19 hours by train, then ask for Prakash' },
  { town: 'Kothipur Island', km: 2310, note: 'The ferry goes on Tuesdays, unless it is Tuesday' },
  { town: 'Naya Purana', km: 860, note: 'The office has moved. Nobody knows where' },
  { town: 'Tin Chimney', km: 1475, note: 'Bring your own chair' },
  { town: 'Upper Lower Bheem', km: 990, note: 'Open when the bus is' },
] as const;

export const farOff = (day: number): typeof FAR_OFF[number][] => FAR_OFF.filter((_, i) => (i + day) % 5 < 3);

/** Delhi’s own appointments fall out of the machine once a day. */
export const WINDOW = { from: 1080, to: 1140, minutes: 10 } as const;
export const windowOpen = (minute: number): boolean => minute >= WINDOW.from && minute < WINDOW.to;

export interface Opening { day: number; minute: number; /** Seconds after the window opens at which it turns green, and how long it stays so. */ at: number; stays: number }

/** A handful of green squares, each of them for a moment. Nobody works on a Sunday, and that is in writing. */
export function openings(state: SimState, count = 7): Opening[] {
  const { day, minuteOfDay } = state;
  const days = [day + 1, day + 2, day + 3, day + 4].filter(one => !isSunday(one));
  return Array.from({ length: count }, (_, i) => {
    const roll = (salt: number): number => dayRoll(day * 60 + Math.floor(minuteOfDay / WINDOW.minutes), 500 + i * 7 + salt);
    return { day: days[Math.floor(roll(0) * days.length)], minute: 570 + 30 * Math.floor(roll(1) * 13), at: 0.4 + i * 0.75 + roll(2) * 0.5, stays: 0.95 + roll(3) * 0.8 };
  });
}

const BOOKABLE: readonly Stage[] = ['paid', 'booked'];

/** A visit cut short by closing time is not forgotten, so a new appointment goes on with it. */
export function book(state: SimState, day: number, minute: number): SimState {
  const { stage } = papersOf(state);
  return BOOKABLE.includes(stage) && day > state.day ? patchPapers(state, { stage: 'booked', slot: { day, minute } }) : state;
}
