import type { LineSpec } from '../minigames/kite/duel.ts';
import type { KiteSpec } from '../minigames/kite/flight.ts';
import { festivalOn } from '../calendar.ts';
import { advanceMinutes } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { skyAt, weatherOn } from '../weather.ts';
import { applyEffects, money } from './effects.ts';
import { patchLife } from './index.ts';
import type { Kites } from './records.ts';
import type { FriendId } from './social.ts';

interface Kite extends KiteSpec {
  label: string;
  blurb: string;
  price: number;
}

interface Line extends LineSpec {
  label: string;
  blurb: string;
  price: number;
}

/** Paper, two sticks and somebody's opinion about the balance. */
export const KITES = {
  akhbar: { label: 'Newspaper kite', blurb: 'Home-made. Slow, heavy, well informed.', price: 0, turn: 3.6, spin: 3.8, steady: 2.6, pull: 262, lift: 90, weight: 62 },
  patang: { label: 'Tissue kite', blurb: 'Does what it is told. A rare quality in Delhi.', price: 15, turn: 4.6, spin: 4.8, steady: 2.2, pull: 300, lift: 98, weight: 58 },
  addha: { label: 'Half-size kite', blurb: 'Turns on a coin. Falls like one too.', price: 10, turn: 6.4, spin: 6.6, steady: 1.5, pull: 322, lift: 88, weight: 56 },
  dumdaar: { label: 'Kite with a tail', blurb: 'Heavy and calm. Never spins, never hurries.', price: 25, turn: 3.1, spin: 1.2, steady: 4.2, pull: 282, lift: 95, weight: 64 },
  dhaincha: { label: 'The big one', blurb: 'Pulls like a buffalo. Turns like one.', price: 45, turn: 3.2, spin: 3.6, steady: 2.4, pull: 350, lift: 112, weight: 64 },
  ustadi: { label: 'The master’s own', blurb: 'Balanced on one finger by a man who never hurries.', price: 120, turn: 5.4, spin: 4.4, steady: 2.8, pull: 334, lift: 105, weight: 56 },
} as const satisfies Record<string, Kite>;

/** Cotton, all of it. */
export const LINES = {
  saddi: { label: 'Plain cotton', blurb: 'Three hundred metres of honest thread.', price: 0, bite: 1, tough: 1 },
  nautar: { label: 'Nine-strand cotton', blurb: 'Thick and patient. Hard to wear through.', price: 180, bite: 0.95, tough: 1.32 },
  mahin: { label: 'Fine cotton', blurb: 'Runs like gossip. Bites, but wears quickly.', price: 220, bite: 1.3, tough: 0.94 },
  kalaf: { label: 'The master’s starched cotton', blurb: 'Rice water and twenty years of practice. Nothing sharp in it.', price: 420, bite: 1.22, tough: 1.24 },
  /** Coated and illegal. Wins every fight and costs him the evening. */
  chamak: { label: 'Shiny spool', blurb: 'No brand, no bill. The label says export quality.', price: 90, bite: 2.7, tough: 2.6 },
} as const satisfies Record<string, Line>;

export type KiteId = keyof typeof KITES;
export type LineId = keyof typeof LINES;

/** Everybody can fold a newspaper, so nobody is ever without a kite. */
const HOME_MADE: KiteId = 'akhbar';
export const RACK = 3;
const MOST = 9;
/** Tiers after which the old kite maker sells him his own things. */
const USTAD_BEATEN = 9;

export const trunk = (state: SimState): Kites => state.life.records.kites;
const patchTrunk = (state: SimState, change: Partial<Kites>): SimState =>
  patchLife(state, 'records', { kites: { ...trunk(state), ...change } });

export const inStock = (state: SimState, id: KiteId): number => id === HOME_MADE ? Infinity : trunk(state).stock[id] ?? 0;

export function chosenKite(state: SimState): KiteId {
  const id = trunk(state).kite as KiteId;
  return id in KITES && inStock(state, id) > 0 ? id : HOME_MADE;
}

export function ownsLine(state: SimState, id: LineId): boolean {
  return id === 'saddi' || (id === 'chamak' ? trunk(state).spool === 'held' : trunk(state).lines.includes(id));
}

export function chosenLine(state: SimState): LineId {
  const id = trunk(state).line as LineId;
  return id in LINES && ownsLine(state, id) ? id : 'saddi';
}

export const chooseKite = (state: SimState, kite: KiteId): SimState => patchTrunk(state, { kite });
export const chooseLine = (state: SimState, line: LineId): SimState => patchTrunk(state, { line });

/** The three kites he takes up: the kind he chose while they last, and newspaper after that. */
export function rackOf(state: SimState): KiteId[] {
  const kite = chosenKite(state);
  return Array.from({ length: RACK }, (_, i) => i < inStock(state, kite) ? kite : HOME_MADE);
}

export function stockUp(state: SimState, kite: KiteId, count = 1): SimState {
  const { stock } = trunk(state);
  return patchTrunk(state, { stock: { ...stock, [kite]: Math.max(0, Math.min(MOST, (stock[kite] ?? 0) + count)) } });
}

// --- The man with the bicycle ---

const KITE_HOURS = { from: 14 * 60, to: 19 * 60 + 30 } as const;
export const kiteManHere = ({ day, minuteOfDay }: SimState): boolean =>
  minuteOfDay >= KITE_HOURS.from && minuteOfDay < KITE_HOURS.to && skyAt(day, minuteOfDay).rain < 0.3;

const special = (id: string): boolean => id === 'ustadi' || id === 'kalaf';
const known = (state: SimState, id: string): boolean => !special(id) || state.life.records.kiteTier >= USTAD_BEATEN;

export const kitesForSale = (state: SimState): KiteId[] =>
  (Object.keys(KITES) as KiteId[]).filter(id => id !== HOME_MADE && known(state, id));
export const linesForSale = (state: SimState): LineId[] =>
  (Object.keys(LINES) as LineId[]).filter(id => LINES[id].price > 0 && id !== 'chamak' && known(state, id) && !ownsLine(state, id));

export const canBuyKite = (state: SimState, id: KiteId): boolean => state.balanceInr >= KITES[id].price && inStock(state, id) < MOST;

export const buyKite = (state: SimState, id: KiteId): SimState =>
  canBuyKite(state, id) ? chooseKite(stockUp(money(state, -KITES[id].price), id), id) : state;

export function buyLine(state: SimState, id: LineId): SimState {
  if (ownsLine(state, id) || state.balanceInr < LINES[id].price) return state;
  const paid = money(state, -LINES[id].price);
  return patchTrunk(paid, id === 'chamak' ? { spool: 'held', line: id } : { lines: [...trunk(state).lines, id], line: id });
}

/** It is offered once, to somebody who has started to win. */
export const spoolOffered = (state: SimState): boolean => trunk(state).spool === 'unseen' && state.life.records.kiteTier >= 2;
export const refuseSpool = (state: SimState): SimState => patchTrunk(state, { spool: 'refused' });
export const burySpool = (state: SimState): SimState => patchTrunk(state, { spool: 'gone', line: 'saddi' });

// --- Wind ---

export type Breeze = 'still' | 'fair' | 'fine' | 'wild';

export function breezeOn(day: number): Breeze {
  const wind = Math.abs(weatherOn(day).wind);
  return wind < 12 ? 'still' : wind < 22 ? 'fair' : wind < 40 ? 'fine' : 'wild';
}

export const BREEZES: Record<Breeze, string> = {
  still: 'Hardly any wind. You will be running up and down.',
  fair: 'Fair wind from the metro line.',
  fine: 'Fine wind. Half the neighbourhood is up.',
  wild: 'Wild wind. Hold on to your slippers.',
};

/** Why nothing can fly just now, or null. */
export function grounded({ day, minuteOfDay }: SimState): string | null {
  const { rain, fog, dust } = skyAt(day, minuteOfDay);
  if (minuteOfDay < 390 || minuteOfDay >= 1140) return 'Too dark. A kite wants to be looked at.';
  if (rain > 0.12) return 'Wet paper is just paper.';
  if (dust > 0.5) return 'That is not wind. That is a desert on the move.';
  return fog > 0.6 ? 'I would be fighting the fog.' : null;
}

/** On a fine afternoon somebody ought to say so, once. */
export function windNews(state: SimState): boolean {
  const { day, minuteOfDay } = state;
  return trunk(state).toldOn !== day && minuteOfDay >= 930 && minuteOfDay < 1050 && breezeOn(day) === 'fine' && !grounded(state);
}
export const heardWind = (state: SimState): SimState => patchTrunk(state, { toldOn: state.day });

// --- What a round is worth ---

export interface Outcome { finished: boolean; won: boolean; cuts: number; caught: number; lost: number }

/** Shares of the colony’s ten-rupee pool, by how far up the ladder the other one stands. */
const POOL = [30, 40, 60, 80, 90, 110, 140, 160, 190, 220] as const;
const MINUTES = { left: 10, round: 30, evening: 40 } as const;

/** The last day he won the pool, flew at all, or flew with one of his friends. */
type Diary = 'kite' | 'kiteFlown' | `kite:${FriendId}`;
const wroteToday = (state: SimState, what: Diary): boolean => state.life.records.playedOn[what] === state.day;
export const paidToday = (state: SimState): boolean => wroteToday(state, 'kite');

/** More people are up on a windy day, and every one of them has put in ten rupees. */
export const poolOf = (tier: number, day: number): number => Math.min(220, Math.round(POOL[tier] * (breezeOn(day) === 'fine' ? 1.25 : 1) / 10) * 10);
export const eveningPool = (cuts: number): number => Math.min(240, cuts * 30);

/** The time it takes, the paper it costs, the arms it tires, and what he caught. */
function flown(state: SimState, minutes: number, { cuts, caught, lost }: Outcome): SimState {
  const kite = chosenKite(state);
  const torn = kite === HOME_MADE ? state : stockUp(state, kite, -Math.min(lost, inStock(state, kite)));
  const kept = caught ? stockUp(torn, 'patang', caught) : torn;
  return applyEffects(advanceMinutes(kept, minutes), { energy: -minutes / 5, stats: { kitesCut: cuts } });
}

/** The pool pays once a day, and the first round is the one that does him good. The rest is for the honour. */
function reward(state: SimState, cash: number, won: boolean, friend?: FriendId): SimState {
  const pays = cash > 0 && !paidToday(state);
  const first = !wroteToday(state, 'kiteFlown');
  const met = friend && !wroteToday(state, `kite:${friend}`);
  const paid = applyEffects(state, {
    cash: pays ? cash : 0,
    fun: (won ? 18 : 10) * (first ? 1 : 0.4),
    xp: first ? { fitness: 6 } : {},
    friends: met ? { [friend]: won ? 12 : 18 } : {},
    stats: won ? { kiteWins: 1 } : {},
  });
  const { day, life: { records: { playedOn } } } = paid;
  const diary = { ...playedOn, kiteFlown: day, ...(pays && { kite: day }), ...(met && { [`kite:${friend}`]: day }) };
  return patchLife(paid, 'records', { playedOn: diary });
}

/** A round against somebody on the ladder, by his place on it. Beating the next one moves him up. */
export function settleRound(state: SimState, tier: number, outcome: Outcome, friend?: FriendId): SimState {
  const after = flown(state, outcome.finished ? MINUTES.round : MINUTES.left, outcome);
  if (!outcome.finished) return after;
  const paid = reward(after, outcome.won ? poolOf(tier, state.day) : 0, outcome.won, friend);
  const { kiteTier } = paid.life.records;
  return outcome.won && tier === kiteTier ? patchLife(paid, 'records', { kiteTier: kiteTier + 1 }) : paid;
}

/** An evening against everybody, one after the other. */
export function settleEvening(state: SimState, outcome: Outcome): SimState {
  const after = flown(state, outcome.finished ? MINUTES.evening : MINUTES.left, outcome);
  const best = patchLife(after, 'records', { kiteStreak: Math.max(after.life.records.kiteStreak, outcome.cuts) });
  return outcome.finished ? reward(best, eveningPool(outcome.cuts), outcome.cuts >= 3) : best;
}

/** The whole colony puts in for the Independence Day cup, and one of them takes it home. */
export function settleCup(state: SimState, outcome: Outcome): SimState {
  const after = flown(state, outcome.finished ? MINUTES.round : MINUTES.left, outcome);
  return outcome.finished ? reward(after, outcome.won ? POOL[POOL.length - 1] : 0, outcome.won) : after;
}

export const roofsFull = (day: number): boolean => festivalOn(day)?.id === 'independence';
