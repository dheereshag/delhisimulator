import { companyFor, jobOn } from '../../companies.ts';
import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { signFor } from './cuts.ts';
import { onLeave } from './leave.ts';
import { pick } from './lines.ts';
import { bossMood, bossOf } from './mood.ts';
import { nameOf, roommates, warmth } from './people.ts';
import { happened, todayOf } from './state.ts';

/** What a day at the office is made of, in minutes after the doors open. */
const PLAN = { meeting: 150, lunch: 240, crisis: 330, slump: 420 } as const;
const LASTS = { meeting: 60, lunch: 75, crisis: 60, slump: 60 } as const;
export type DayPart = keyof typeof PLAN;

const CRISIS_CHANCE = 0.3;
export const crisisOn = (day: number): boolean => day > 3 && dayRoll(day, 61) < CRISIS_CHANCE;
export const meetingOn = (day: number): boolean => day % 2 === 1 && day % 7 !== 0;

function planned(part: DayPart, day: number): boolean {
  if (part === 'meeting') return meetingOn(day);
  return part === 'crisis' ? crisisOn(day) : true;
}

export const startOf = (state: SimState, part: DayPart): number => companyFor(state).startMinute + PLAN[part];

/** The part of the day that is on right now and has not been dealt with. */
export function now(state: SimState): DayPart | null {
  if (onLeave(state)) return null;
  const parts = Object.keys(PLAN) as DayPart[];
  return parts.find((part) => {
    const from = startOf(state, part);
    return planned(part, state.day) && !happened(state, part) && state.minuteOfDay >= from && state.minuteOfDay < from + LASTS[part];
  }) ?? null;
}

/** Where a skip has to stop next: the next thing that wants him. */
export function nextPart(state: SimState): number | null {
  const parts = (Object.keys(PLAN) as DayPart[]).filter((part) => planned(part, state.day) && !happened(state, part)).map((part) => startOf(state, part));
  return parts.filter((minute) => minute > state.minuteOfDay).sort((a, b) => a - b)[0] ?? null;
}

// --- The printer ---

export const SPOTS = ['the left side', 'the lid', 'the paper tray', 'just above the cable'] as const;

/** It wants to be hit somewhere else every week. */
export const printerSpot = (day: number): number => Math.floor(dayRoll(Math.floor(day / 7), 33) * SPOTS.length);

// --- Birthdays ---

const YEAR = 56;

function birthday(id: string): number {
  const sum = [...id].reduce((total, letter, i) => total + letter.charCodeAt(0) * (i + 3), 0) % YEAR + 1;
  return sum % 7 === 0 ? sum + 1 : sum;
}

/** Everybody in the room, and the empty chairs left out. */
export function present(state: SimState): string[] {
  const { company } = jobOn(state);
  return company ? roommates(company).filter((id) => !state.life.office.gone.includes(id)) : [];
}

/** Somebody in the room who would take his shift. */
export const coverFor = (state: SimState): string | null => present(state).find((id) => warmth(state, id) >= 2) ?? null;

export const birthdayOn = (state: SimState, day = state.day): string | null => present(state).find((id) => birthday(id) === (day - 1) % YEAR + 1) ?? null;

function nextBirthday(state: SimState): { id: string; inDays: number } | null {
  for (let inDays = 1; inDays < YEAR; inDays++) {
    const id = birthdayOn(state, state.day + inDays);
    if (id) return { id, inDays };
  }
  return null;
}

// --- What people say ---

const MOOD_TALK = {
  sunny: 'Tomorrow is a good day to ask the boss for something. I have seen the calendar.',
  flat: 'The boss will be neither here nor there tomorrow. Mostly there.',
  sour: 'Stay low tomorrow. The boss has a dentist and an audit.',
} as const;

/** Office gossip. Unlike the memos, it is always true. */
export function gossip(state: SimState): string {
  const cut = signFor(state);
  const soon = nextBirthday(state);
  const tomorrow = { ...state, day: state.day + (state.day % 7 === 6 ? 2 : 1) };
  const talk = [
    cut?.talk,
    crisisOn(tomorrow.day) && `Something is going to break tomorrow around ${Math.floor(startOf(state, 'crisis') / 60) % 12 || 12}. Eat before.`,
    bossMood(tomorrow) !== 'flat' && MOOD_TALK[bossMood(tomorrow)],
    `The printer only listens if you hit ${SPOTS[printerSpot(state.day)]}.`,
    soon && soon.inDays < 6 && `${nameOf(soon.id)} has a birthday in ${soon.inDays === 1 ? 'one day' : `${soon.inDays} days`}. You did not hear it from the cake.`,
    `About the boss: ${bossOf(state).tip.toLowerCase()}.`,
  ].filter((line): line is string => !!line);
  return cut && dayRoll(state.day, 64) < 0.7 ? cut.talk : pick(talk, dayRoll(state.day, 65 + todayOf(state).done.length));
}

/** Little notes on the frame of the monitor. The first ones are worth reading. */
export function stickyNotes(state: SimState): string[] {
  const soon = nextBirthday(state);
  const { endMinute, startMinute } = companyFor(state);
  return [
    `PRINTER: hit ${SPOTS[printerSpot(state.day)]}`,
    soon && soon.inDays < 9 ? `${nameOf(soon.id)}: birthday in ${soon.inDays} ${soon.inDays === 1 ? 'day' : 'days'}. Cake!` : `password: password${Math.floor(state.day / 7) + 7}`,
    `Boss: ${bossOf(state).tip}`,
    endMinute - startMinute > 540 ? 'Back straight. Shoulders down' : 'Water the plant (it is plastic)',
  ];
}
