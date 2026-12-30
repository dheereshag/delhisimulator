import type { IconId } from '../../art/icons.ts';
import type { CastId } from '../../art/gig/cast.ts';
import type { Menu, MenuOption, SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import type { Job } from '../gig.ts';
import { DISHES } from './goods.ts';
import { APOLOGIES, GUESTS, REFUND, REFUND_REPLY, UPSET } from './guests.ts';
import { PASSENGERS, isPassenger, type Passenger, type Trip } from './passengers.ts';
import { isRegular, type Reply } from './regulars.ts';
import { cheekyChance, personOf, sceneFor, wentBadly, type Manner } from './settle.ts';
import { answersFor, odds, settleTrouble, troubleOf } from './trouble.ts';

/** Whose picture stands at the door. */
export function faceOf(who: string): CastId {
  if (isRegular(who) || isPassenger(who)) return who;
  return GUESTS[Number(who.replace('guest-', ''))]?.face ?? 'uncle';
}

/** What a short talk at the door offers, and what comes of it. */
export interface Door {
  menu: Menu;
  answer: (id: string) => { manner: Manner; reply: string };
}

const percent = (chance: number): string => Math.round(chance * 100) + '%';
const quoted = (words: string): string => '"' + words + '"';

function option(id: string, { tone, label }: Reply, chance: number): MenuOption {
  if (tone === 'warm') return { id, label, icon: 'gig-heart' };
  return { id, label: `${label.replace(/\.$/, '')} · ${percent(chance)} · Bigger tip`, icon: 'gig-grin' };
}

/** A warm answer always lands. A joke has to be worth it. */
function land({ tone, reply }: Reply, chance: number, roll: number, flat: string): { manner: Manner; reply: string } {
  if (tone === 'warm') return { manner: 'warm', reply };
  return roll < chance ? { manner: 'cheeky', reply } : { manner: 'flat', reply: flat };
}

function talk({ id: job }: Job, say: string, replies: readonly Reply[], chance: number, flat: string, extra: MenuOption[] = []): Door {
  return {
    menu: { title: quoted(say), options: [...replies.map((reply, i) => option('say-' + i, reply, chance)), ...extra] },
    answer: id => id === 'refund' ? { manner: 'refund', reply: REFUND_REPLY } : land(replies[Number(id.slice(4))] ?? replies[0], chance, dayRoll(job, 63), flat),
  };
}

export function doorFor(state: SimState, job: Job): Door {
  const badly = wentBadly(state, job);
  const chance = cheekyChance(state, job);
  const { flat } = personOf(job);
  if (badly) {
    const lines = UPSET[badly];
    const refund: MenuOption = { id: 'refund', label: `Take ₹${REFUND} off the bill · Saves a star`, icon: 'cash' };
    return talk(job, lines[job.id % lines.length], APOLOGIES, chance - 0.1, flat, [refund]);
  }
  const { beat } = sceneFor(state, job);
  return talk(job, beat.say, beat.options, chance, flat);
}

/** The menu for whatever has gone wrong with an order. */
export function troubleMenu(state: SimState, job: Job): Menu | null {
  const trouble = job.trouble && troubleOf(job.trouble);
  if (!trouble) return null;
  const options = answersFor(state, job.trouble!).map(({ id, label, icon, chance }): MenuOption =>
    ({ id, icon, label: chance === undefined ? label : `${label} · ${percent(odds(state, chance))}` }));
  return { title: trouble.titles[Math.floor(dayRoll(job.id, 65) * trouble.titles.length)], options };
}

/** One of his answers to it. The same order always rolls the same, so loading an older save changes nothing. */
export function answerTrouble(state: SimState, job: Job, answer: string): ReturnType<typeof settleTrouble> {
  const { says, ...result } = settleTrouble(state, job.id, answer, dayRoll(job.id, 64));
  return { ...result, says: says.replace('{name}', personOf(job).name) };
}

// --- On the back seat ---

const SILENCE: Trip = { hop: '', talk: [], good: '', bad: '' };

/** Lines for one of the rides after the story, so that the next one brings others. */
const CHAT = 3;

/** What they have to say this time. */
export function tripOf(state: SimState, who: string): Trip {
  if (!isPassenger(who)) return SILENCE;
  const { trips, usual }: Passenger = PASSENGERS[who];
  const again = (state.life.gig.met[who]?.times ?? 0) - trips.length;
  if (again < 0) return trips.at(again)!;
  const from = again * CHAT % usual.talk.length;
  return { ...usual, talk: usual.talk.slice(from, from + CHAT) };
}

export type Fright = 'jolt' | 'scare' | 'red';

export function frightLine(who: string, kind: Fright, roll: number): string | null {
  if (!isPassenger(who)) return null;
  const { jolt, scare, red }: Passenger = PASSENGERS[who];
  if (kind === 'red') return red;
  const lines = kind === 'jolt' ? jolt : scare;
  return lines[Math.floor(roll * lines.length)];
}

export function cargoOf({ dish, who }: Pick<Job, 'dish' | 'who'>): { label: string; short: string; icon: IconId } {
  if (dish) return DISHES[dish];
  const name = isPassenger(who) ? PASSENGERS[who].name : 'Passenger';
  return { label: name, short: name, icon: 'gig-ride' };
}
