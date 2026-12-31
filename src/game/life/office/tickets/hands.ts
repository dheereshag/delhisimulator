import type { Luck } from './luck.ts';

// Tickets against the clock.

export const CHUTES = ['left', 'up', 'right'] as const;
export type Chute = typeof CHUTES[number];

interface Rule { names: Record<Chute, string>; parcels: Record<Chute, readonly string[]> }

const RULES: readonly Rule[] = [
  { names: { left: 'West', up: 'North', right: 'East' }, parcels: { left: ['Dwarka', 'Janakpuri', 'Uttam Nagar', 'Tilak Nagar'], up: ['Rohini', 'Model Town', 'Civil Lines'], right: ['Mayur Vihar', 'Laxmi Nagar', 'Shahdara'] } },
  { names: { left: 'Cold store', up: 'Shelf', right: 'Cage' }, parcels: { left: ['Ice cream', 'Butter', 'Frozen peas'], up: ['Socks', 'Notebooks', 'Curtains', 'Buckets'], right: ['Gold rings', 'Cash box', 'Passports'] } },
  { names: { left: 'Van', up: 'Truck', right: 'Bicycle' }, parcels: { left: ['Microwave', 'Four chairs', 'Suitcase'], up: ['Piano', 'Wardrobe', 'Eleven doors'], right: ['One letter', 'A key', 'Birthday card', 'Lunch box'] } },
];

export interface SortTicket { kind: 'sort'; names: Record<Chute, string>; parcels: { label: string; chute: Chute }[]; /** Seconds for each. */ pace: number }

/** Parcels on a belt and three chutes. */
export function makeSort(luck: Luck, level: number): SortTicket {
  const { names, parcels } = luck.pick(RULES);
  const all = CHUTES.flatMap((chute) => parcels[chute].map((label) => ({ label, chute })));
  return { kind: 'sort', names, parcels: luck.shuffle(all).slice(0, 8 + Math.min(2, level)), pace: 3.4 - level * 0.25 };
}

export const TRAYS = ['Now', 'Later', 'Bin'] as const;
export type Tray = typeof TRAYS[number];

const MAILS: Record<Tray, readonly { from: string; subject: string }[]> = {
  Now: [
    { from: 'Client', subject: 'The truck is here. Where are you' }, { from: 'Accounts', subject: 'Salaries stuck. Need a yes before noon' },
    { from: 'Reception', subject: 'There is water coming through the ceiling' }, { from: 'Client', subject: 'We go live in ten minutes and the total is minus four' },
    { from: 'Warehouse', subject: 'Fire door blocked by your parcel' }, { from: 'Boss', subject: 'Call me. Now. No, now' },
  ],
  Later: [
    { from: 'Human resources', subject: 'Please choose a chair colour this month' }, { from: 'Colleague', subject: 'Slides for next Thursday' },
    { from: 'Accounts', subject: 'Receipts for the quarter, due on the 30th' }, { from: 'Client', subject: 'Some thoughts for the spring' },
    { from: 'Library', subject: 'Your book is due next week' }, { from: 'Boss', subject: 'An idea I had in the shower. No hurry' },
  ],
  Bin: [
    { from: 'Prince', subject: 'My fortune needs your bank account' }, { from: 'Win-Win', subject: 'You are the 1,000,000th visitor' },
    { from: 'Security team', subject: 'Reply with your password to keep your password' }, { from: 'Colleague', subject: 'RE: RE: RE: RE: Thanks all' },
    { from: 'Dr. Slim', subject: 'Lose 12 kilos by Sunday' }, { from: 'Yoga boat', subject: 'Unsubscribe confirmed. Welcome back' },
  ],
};

export interface TriageTicket { kind: 'triage'; mails: { from: string; subject: string; tray: Tray }[]; seconds: number }

/** The inbox after a long weekend. */
export function makeTriage(luck: Luck, level: number): TriageTicket {
  const each = level >= 2 ? 4 : 3;
  const mails = TRAYS.flatMap((tray) => luck.take(MAILS[tray], each).map((mail) => ({ ...mail, tray })));
  return { kind: 'triage', mails: luck.shuffle(mails), seconds: mails.length * (3.6 - level * 0.2) };
}

export interface CableTicket { kind: 'cable'; rounds: { /** Socket at the bottom for each plug at the top. */ ends: number[]; asked: number; bend: number[] }[]; things: string[] }

const THINGS = ['Printer', 'Lamp', 'Monitor', 'Fan', 'Kettle', 'Router'] as const;

/** Which plug belongs to the thing that hums? */
export function makeCable(luck: Luck, level: number): CableTicket {
  const count = Math.min(6, 4 + Math.floor(level / 2));
  const rounds = Array.from({ length: 3 }, () => ({
    ends: luck.shuffle(Array.from({ length: count }, (_, i) => i)), asked: luck.int(0, count - 1), bend: Array.from({ length: count }, () => luck.next()),
  }));
  return { kind: 'cable', rounds, things: luck.take(THINGS, count) };
}
