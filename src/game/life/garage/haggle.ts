import { caughtLine, split, total, type Line, type Mark, type Share } from './sheet.ts';

/** What gives a salesman away: reaching for the calculator, for the manager, or for nothing at all. */
export type Tell = 'calculator' | 'manager' | 'silence';
export type Move = 'push' | 'wait' | 'walk';

export interface Haggle {
  lines: Line[];
  marks: Record<string, Mark>;
  /** Which line the pencil points at. */
  cursor: number;
  /** Sips of tea before he stops being generous. */
  tea: number;
  /** Reading is over and the last word has begun. */
  closing: boolean;
  tell: Tell;
  /** Rupees he can still come down, and how far he has. */
  room: number;
  off: number;
  rounds: number;
  /** The last thing that was said, in his words. */
  said: string;
  done: 'open' | 'final' | 'gone';
}

export const SIPS = 4;
const ROUNDS = 4;
/** What naming every line at the first try does to the discount. */
const RESPECT = 1.3;

const NICE_TRY: Record<Mark, string> = {
  fixed: 'That one is not mine to touch, sir. That one goes to the government, and the government does not drink tea with me.',
  theirs: 'It exists, sir. It exists a little too much, perhaps, but it exists.',
  air: 'You think too well of me. That line, even I cannot find.',
};

const READ = ['You have read one of these before.', 'Yes. That one is what it is.', 'Correct. I do not like it either.', 'The government thanks you for your attention.'];

const TELLS: Record<Tell, string> = {
  calculator: 'Out comes the calculator. The typing goes on for longer than the sum needs.',
  manager: '“I will have to ask the manager.” Both of you turn to a door. There is a broom behind it.',
  silence: 'The pen goes down. Nobody says anything. Somewhere a fan turns.',
};
export const tellOf = (tell: Tell): string => TELLS[tell];

export const priceOf = ({ lines, off }: Pick<Haggle, 'lines' | 'off'>): number => total(lines) - off;

/**
 * Where every rupee goes, with what the shop has given away taken from its own part first.
 * Lines that he has not named yet keep their secret until the pencil is down.
 */
export function shares({ lines, marks, closing, off }: Pick<Haggle, 'lines' | 'marks' | 'closing' | 'off'>): Record<Share | 'unread', number> {
  const known = closing ? lines : lines.filter(({ id }) => marks[id]);
  const parts = split(known);
  const fromDealer = Math.min(off, parts.dealer);
  return { ...parts, dealer: parts.dealer - fromDealer, vehicle: parts.vehicle - (off - fromDealer), unread: total(lines) - total(known) };
}

export function openHaggle(lines: Line[], room: number, greeting: string): Haggle {
  return { lines, marks: {}, cursor: 0, tea: SIPS, closing: false, tell: 'calculator', room, off: 0, rounds: 0, said: greeting, done: 'open' };
}

/** Moves the pencil up or down the page. */
export function point(h: Haggle, by: number): Haggle {
  return { ...h, cursor: Math.max(0, Math.min(h.lines.length - 1, h.cursor + by)) };
}

/** Calls a line what he thinks it is. Right and it shrinks, wrong and the tea gets shorter. */
export function call(h: Haggle, mark: Mark): Haggle {
  const line = h.lines[h.cursor];
  if (h.closing || h.done !== 'open' || h.marks[line.id] || !h.tea) return h;
  if (mark !== line.truth) return spend({ ...h, said: NICE_TRY[line.truth] });
  const marks = { ...h.marks, [line.id]: mark };
  if (mark === 'fixed') return onward({ ...h, marks, said: READ[Object.values(marks).filter(one => one === 'fixed').length % READ.length] });
  const lines = h.lines.map(one => one === line ? { ...one, was: one.amount, amount: one.honest, share: one.honest ? one.share : 'air' as const } : one);
  return onward({ ...h, lines, marks, said: caughtLine(line.id) ?? 'You have telephoned the insurer. Nobody telephones the insurer.' });
}

/** The pencil goes to the next line that he has not named yet, and round to the top again. */
function onward(h: Haggle): Haggle {
  const { lines, marks, cursor } = h;
  const order = lines.map((_, i) => (cursor + 1 + i) % lines.length);
  return { ...h, cursor: order.find(i => !marks[lines[i].id]) ?? cursor };
}

export const allNamed = ({ lines, marks }: Pick<Haggle, 'lines' | 'marks'>): boolean => lines.every(({ id }) => marks[id]);

function spend(h: Haggle): Haggle {
  const tea = h.tea - 1;
  return tea ? { ...h, tea } : { ...h, tea, said: 'The tea is finished, sir. So is the part of the morning where I explain things.' };
}

/** `roll` picks his first tell. */
export function beginClosing(h: Haggle, roll: number): Haggle {
  if (h.closing) return h;
  const flawless = allNamed(h) && h.tea === SIPS;
  // An empty glass takes half of the discount with it.
  const room = Math.round(h.room * (flawless ? RESPECT : h.tea ? 1 : 0.5));
  const said = flawless ? 'Every line by its name, and not one sip wasted. Sit. For you there is another drawer.' : 'So. Shall we talk like two people who both have to go home?';
  return { ...h, closing: true, room, tell: nextTell(room, room, roll), said };
}

/** Room left shows on his hands. Close to the floor he goes quiet. */
function nextTell(room: number, start: number, roll: number): Tell {
  if (room <= Math.max(40, start * 0.2)) return 'silence';
  return roll < 0.55 ? 'calculator' : 'manager';
}

const step = (room: number, share: number): number => Math.round(room * share / 10) * 10;

function give(h: Haggle, share: number, said: string, roll: number): Haggle {
  const by = Math.min(h.room, step(h.room, share));
  const room = h.room - by;
  return settleRound({ ...h, off: h.off + by, room, tell: nextTell(room, h.room + h.off, roll), said });
}

function settleRound(h: Haggle): Haggle {
  const rounds = h.rounds + 1;
  return { ...h, rounds, done: rounds >= ROUNDS && h.done === 'open' ? 'final' : h.done };
}

/** One round of the last word. Reading the tell right is worth most of what is left. */
export function answer(h: Haggle, move: Move, roll: number): Haggle {
  if (!h.closing || h.done !== 'open') return h;
  if (move === 'walk') return walk(h);
  if (h.tell === 'silence') return overplayed(h, move);
  if (move === 'push') {
    return h.tell === 'calculator' ? give(h, 0.55, 'The calculator is turned towards you. “For you. Do not tell the next one.”', roll)
      : give(h, 0.12, '“The manager is a hard man.” The broom says nothing.', roll);
  }
  return h.tell === 'manager' ? give(h, 0.6, 'You look at the door too. Both of you look at the door. “...The manager agrees.”', roll)
    : give(h, 0.1, 'The sum is finished in peace, and there is a little something at the end of it.', roll);
}

/** At the floor there is nothing left to win, and something to lose. */
function overplayed(h: Haggle, move: Move): Haggle {
  if (move === 'wait') return settleRound({ ...h, said: 'You are both quiet. One of you has had more practice. This is the price.' });
  const back = step(h.off, 0.25);
  return settleRound({ ...h, off: h.off - back, said: '“Sir. I have daughters.” Something is written back on to the bill.' });
}

/** He gets three steps towards the door. Above the floor the salesman calls him back. */
function walk(h: Haggle): Haggle {
  if (h.tell === 'silence') return { ...h, done: 'gone', said: 'One step. Two. Three. Nobody calls. The fan turns.' };
  const by = step(h.room, 0.8);
  return { ...h, off: h.off + by, room: h.room - by, tell: 'silence', done: 'final', said: 'One step. Two. “SIR.” Three. “Sir, sit, sit. Who said it was my last price?”' };
}

/** What the shop got away with, for the player to find out later. */
export function gotAway({ lines, room }: Haggle): number {
  return room + lines.reduce((sum, { amount, honest }) => sum + amount - honest, 0);
}
