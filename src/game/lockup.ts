import { rupees } from './format.ts';
import type { Incident } from './incidents.ts';
import { money } from './life/effects.ts';
import { likedBy, standingWith, type CallerId } from './life/missions.ts';
import { changeNeeds } from './life/needs.ts';
import { askingPrice, canPay, payRate, refuseRate } from './life/rate.ts';
import { earn, kept, takeKept } from './life/respect.ts';
import { befriend, hearts, type FriendId } from './life/social.ts';
import { advanceMinutes, atMost, daysLate, formatClock, minutesUntil } from './simulation.ts';
import type { Menu, MenuOption, SimState } from './types.ts';

/**
 * The lockup, where he sits over some small nonsense that an officer has written down. There are four ways out: tea for
 * the officer, a magistrate who reads, somebody who owes him, and an evening at the station's typewriter.
 */
export type WayOut = 'tea' | 'magistrate' | 'friend' | 'typed';

const OFFICE = 'lockup';
/** What a stranger is asked for. It goes by the same book as every other office. */
export const TEA = 550;
/** The two sittings of the court, and how long it takes to be told that one may go. */
const SITTINGS = [10 * 60, 16 * 60 + 30] as const;
const HEARING = 20;
/** Whoever comes in is looked at by a doctor, and leaves again no worse than this. */
const LEAST = { health: 40, energy: 45 } as const;
const BENCH_HP = 6;
/** Days until somebody can be asked for this again. */
const FAVOUR = 28;

const CHARGES = [
  'Having an opinion on a footpath', 'Arguing within ten metres of a whistle', 'Standing about in an official manner, without being an official',
  'Asking an officer for his name, politely, twice', 'Being right at the wrong end of a road',
] as const;

// --- People who owe him ---

interface Rescuer { id: string; name: string; minutes: number; owes: (state: SimState) => boolean; thank: (state: SimState, points: number) => SimState; words: string }

const friend = (id: FriendId, name: string, minutes: number, words: string, ready: (state: SimState) => boolean = () => true): Rescuer =>
  ({ id, name, minutes, words, owes: state => hearts(state, id) >= 2 && ready(state), thank: (state, points) => befriend(state, id, points) });

const CALLER: CallerId = 'savitri';
const RESCUERS: readonly Rescuer[] = [
  { id: CALLER, name: 'Savitri', minutes: 45, owes: state => standingWith(state, CALLER) >= 20, thank: (state, points) => likedBy(state, CALLER, points / 2),
    words: 'Savitri has read your file to the end, standing up. The date on it is next Thursday. “You cannot hold him for something that he has not done yet,” she says, and corrects the spelling.' },
  friend('aunty', 'Sushma aunty', 60, 'Sushma aunty did not raise her voice. She asked for a chair, and sat, and looked at each of them in turn. After four minutes somebody found the key.', state => !daysLate(state)),
  friend('chai_tapri', 'Raghu', 60, 'Raghu came with nine glasses of tea and left with eight glasses and you. He says that nobody will count until the evening.'),
  friend('imran', 'Imran', 75, 'Imran has told them that you are a parcel. He had a form for it. The officer has signed that he handed you over in good condition.'),
  friend('priya', 'Priya', 75, 'Priya asked them which rule it was. Then she asked them to read it out. It is a very short rule, and it is about cattle.'),
  friend('rohit', 'Rohit', 90, 'Rohit has talked for an hour, about something else. They gave you to him so that he would stop.'),
];
const FARES = { shared: -20, all: -45 } as const;

export const rescuer = (state: SimState): Rescuer | undefined => RESCUERS.find(({ id, owes }) => owes(state) && kept(state, 'rescue-' + id, FAVOUR));

// --- The register ---

const TRAYS = { lost: 'Lost. For things', noise: 'Noise. For neighbours', elsewhere: 'Not ours. For the other side of the road' } as const;
type Tray = keyof typeof TRAYS;
const COMPLAINTS: ReadonlyArray<readonly [words: string, tray: Tray]> = [
  ['The man upstairs has taken up the trumpet. It has not taken to him', 'noise'],
  ['One bicycle, blue. I had it on Tuesday', 'lost'],
  ['A goat has eaten my tax form, on the far side of the main road', 'elsewhere'],
  ['My reading glasses. I cannot describe them, as I was not wearing them', 'lost'],
  ['There is a hole in the road opposite. It is in front of the other police station', 'elsewhere'],
  ['A rooster that believes in four o’clock', 'noise'],
  ['A wedding band next door, four nights, one song', 'noise'],
  ['The moon is too bright over the houses across the road', 'elsewhere'],
  ['An umbrella, left at the station. It was not raining when I left it', 'lost'],
];
/** His own comes last. */
export const PAGES = 4;
const PAGE = { right: 40, wrong: 80, energy: -4 } as const;

const pageOf = ({ entered, typed }: Incident): readonly [words: string, tray: Tray] => COMPLAINTS[(entered * 2 + typed) % COMPLAINTS.length];

function typing(incident: Incident): Menu {
  const own = incident.typed === PAGES - 1;
  const [words] = pageOf(incident);
  return {
    title: own ? 'The last page is about you. “A young man, a footpath, an opinion.” Which tray?' : `Page ${incident.typed + 1} of ${PAGES}. “${words}.” Which tray?`,
    options: [...(Object.keys(TRAYS) as Tray[]).map(id => ({ id, label: TRAYS[id] })), { id: 'rest', label: 'Leave it for later. It has waited since spring' }],
  };
}

/** A page in the wrong tray comes back, with a note. */
function file(state: SimState, incident: Incident, tray: string): SimState {
  if (tray === 'rest') return { ...state, incident: { ...incident, typing: false } };
  if (!Object.hasOwn(TRAYS, tray)) return state;
  const typed = incident.typed + 1;
  const right = typed === PAGES || pageOf(incident)[1] === tray;
  const later = changeNeeds(advanceMinutes(state, right ? PAGE.right : PAGE.wrong), { energy: PAGE.energy });
  // The hospital is paid by the station, which has a fund for typing and has never found anybody to spend it on.
  return typed < PAGES ? { ...later, incident: { ...incident, typed } } : free(later, incident, 'typed', 0);
}

// --- In and out ---

const free = (state: SimState, incident: Incident, out: WayOut, amount: number, by: string | null = null): SimState =>
  ({ ...money(state, -atMost(state, amount)), incident: { ...incident, hospitalBill: 0, typing: false, out, by } });

/** Fifteen minutes on the back seat of a jeep, and a doctor who looks at everybody. */
export function takeAlong(state: SimState, incident: Incident): SimState {
  const later = advanceMinutes({ ...state, incident: { ...incident, stage: 'jail', entered: state.day } }, 15);
  return { ...later, mood: 'annoyed', health: Math.max(LEAST.health, later.health) };
}

/** What the officer would like, the hospital's share included, or null on a day on which he would like nothing. */
export function priceOfTea(state: SimState, { hospitalBill }: Incident): number | null {
  const price = askingPrice(state, OFFICE, TEA);
  return price === null ? null : price + hospitalBill;
}

export function buyTea(state: SimState, incident: Incident): SimState {
  const price = priceOfTea(state, incident);
  if (price === null || state.balanceInr < price || !canPay(state, OFFICE, TEA)) return state;
  return free(earn(payRate(state, OFFICE, TEA), 'permit', -3), incident, 'tea', incident.hospitalBill);
}

const nextSitting = (minute: number): number => SITTINGS.find(at => at > minute) ?? SITTINGS[0];

/** Half the bill, and from somebody who has little, a third of what he has. */
const fine = ({ balanceInr }: SimState, bill: number): number => Math.round(Math.min(bill / 2, Math.max(0, balanceInr) / 3) / 10) * 10;

function sitItOut(state: SimState, incident: Incident): SimState {
  const later = advanceMinutes(state, minutesUntil(state.minuteOfDay, nextSitting(state.minuteOfDay)) + HEARING);
  const nights = later.day - state.day;
  const { energy } = later.life.needs;
  const rested = changeNeeds(later, { energy: Math.max(0, LEAST.energy - energy), fun: -6 });
  // The blanket is older than the building.
  const well = nights ? { ...rested, health: Math.max(LEAST.health, later.health - BENCH_HP), needsMedicine: true } : rested;
  return free(refuseRate(well, OFFICE), { ...incident, days: incident.days + nights }, 'magistrate', fine(state, incident.hospitalBill));
}

/** They lay out whatever he is short of, and remember that as well. */
function ring(state: SimState, incident: Incident): SimState {
  const one = rescuer(state);
  if (!one) return state;
  const share = atMost(state, incident.hospitalBill);
  const later = takeKept(advanceMinutes(state, one.minutes), 'rescue-' + one.id);
  return free(one.thank(later, share < incident.hospitalBill ? FARES.all : FARES.shared), incident, 'friend', share, one.id);
}

/** Everything that can be chosen between the door closing and the door opening. */
export function serve(state: SimState, incident: Incident, choice: string): SimState {
  if (incident.out) return choice === 'leave' ? { ...state, incident: null } : state;
  if (incident.typing) return file(state, incident, choice);
  switch (choice) {
    case 'tea': return buyTea(state, incident);
    case 'magistrate': return sitItOut(state, incident);
    case 'friend': return ring(state, incident);
    case 'type': return { ...state, incident: { ...incident, typing: true } };
    default: return state;
  }
}

// --- What is said about it ---

const FAREWELL: Record<Exclude<WayOut, 'friend'>, string> = {
  tea: 'The page has been found, and lost again. The officer says that it was a pleasure, and to come by any time. He has written down what you paid.',
  magistrate: 'The magistrate has read your file twice, looking for the rest of it. “This is about a footpath,” she says. “Go home. Pay the hospital what you can. You, officer, stay here.”',
  typed: 'Your own page is in a tray, and nobody can find it. Without a page you were never here. The officer shakes your hand, and asks whether you are free on Thursday.',
};

function goodbye(state: SimState, { out, by }: Incident): Menu {
  const words = out === 'friend' ? RESCUERS.find(({ id }) => id === by)?.words ?? 'Somebody has come for you.' : FAREWELL[out!];
  return { title: words, options: [{ id: 'leave', label: `Out into the air · ${formatClock(state.minuteOfDay)}` }] };
}

/** Tea in a file, for whoever has the money for it. */
export function teaOption(state: SimState, incident: Incident): MenuOption[] {
  const price = priceOfTea(state, incident);
  if (price === null) return [];
  return [{ id: 'tea', icon: 'cash', label: `Buy the officer his “tea” · ${rupees(price)}, the hospital included · he will remember it`, disabled: state.balanceInr < price }];
}

function waitOption(state: SimState, { hospitalBill }: Incident): MenuOption {
  const at = nextSitting(state.minuteOfDay);
  const night = at <= state.minuteOfDay;
  return { id: 'magistrate', label: `Wait for the magistrate, who reads · until ${formatClock(at)}${night ? ' tomorrow' : ''} · ${rupees(fine(state, hospitalBill))}${night ? ` · −${BENCH_HP} HP and a cough` : ''}` };
}

function friendOption(state: SimState, { hospitalBill }: Incident): MenuOption {
  const one = rescuer(state);
  if (!one) return { id: 'friend', label: 'Ring somebody who owes you · nobody does, yet', disabled: true };
  return { id: 'friend', label: `Ring ${one.name}, who will come for you · ${one.minutes} min · ${rupees(atMost(state, hospitalBill))} · a favour` };
}

export function lockupMenu(state: SimState, incident: Incident): Menu {
  if (incident.out) return goodbye(state, incident);
  if (incident.typing) return typing(incident);
  const charge = CHARGES[incident.entered % CHARGES.length];
  const left = PAGES - incident.typed;
  return {
    title: `“${charge}.” That is what it says in the book. The hospital would like ${rupees(incident.hospitalBill)}, and you have ${rupees(state.balanceInr)}.`,
    options: [
      { id: 'type', label: `Type up their complaints register · ${left} ${left === 1 ? 'page' : 'pages'}, ${left * PAGE.right} min or more · the bill goes with it` },
      waitOption(state, incident), friendOption(state, incident), ...teaOption(state, incident),
    ],
  };
}
