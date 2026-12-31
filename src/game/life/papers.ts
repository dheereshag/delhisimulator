import type { SimState } from '../types.ts';
import { dayRoll } from '../weather.ts';
import { applyEffects } from './effects.ts';
import { COUNTRIES, type Country, type Face, type Paper, type PaperId, type Papers, type PersonId, type Stamp } from './papers/state.ts';
import { track } from './stats.ts';

/**
 * Passport and visas.
 *
 *   hasPassport(state)           a booklet in his pocket that is not lying at an embassy
 *   hasVisa(state, 'japan')      a visa that is good today
 *   addStamp(state, 'japan')     at every border, in and out
 *   photoRemark(state)           what an officer says when he compares the photograph with the man
 *   met(state, 'kamla')          whom he helped in the queue. They fly too
 */
export * from './papers/state.ts';

export const papersOf = (state: SimState): Papers => state.life.papers;
export const patchPapers = (state: SimState, change: Partial<Papers>): SimState => ({ ...state, life: { ...state.life, papers: { ...state.life.papers, ...change } } });

export const happened = (state: SimState, id: string): boolean => papersOf(state).once.includes(id);
export const remember = (state: SimState, id: string): SimState => happened(state, id) ? state : patchPapers(state, { once: [...papersOf(state).once, id] });

/** For things that he gets once a day. Yesterday's is forgotten, so that the list does not grow with the years. */
export const doneToday = (state: SimState, id: string): boolean => happened(state, `${id}:${state.day}`);
export const markToday = (state: SimState, id: string): SimState =>
  patchPapers(state, { once: [...papersOf(state).once.filter(one => !one.startsWith(id + ':')), `${id}:${state.day}`] });

/** What stands on every slip, and in every complaint that wants to be taken seriously. */
export const FILE_NUMBER = 'DL-26-4471';

// --- For everybody else ---

const passing = (state: SimState): Country | undefined => COUNTRIES.find(id => papersOf(state).visas[id]?.status === 'waiting');

/** It exists. It may be lying in a drawer at an embassy. */
export const issued = (state: SimState): boolean => papersOf(state).stage === 'issued';
export const hasPassport = (state: SimState): boolean => issued(state) && !passing(state);

export type VisaStatus = 'none' | 'waiting' | 'granted' | 'refused' | 'expired';

export function visaStatus(state: SimState, country: Country): VisaStatus {
  const visa = papersOf(state).visas[country];
  if (!visa) return 'none';
  return visa.status === 'granted' && state.day > visa.until ? 'expired' : visa.status;
}
export const hasVisa = (state: SimState, country: Country): boolean => visaStatus(state, country) === 'granted';
/** The embassy that has his passport at the moment. */
export const passportAt = passing;

/** A border was crossed. Any word will do as a place, but the five countries and `india` have stamps of their own. */
export function addStamp(state: SimState, place: string, way: Stamp['way'] = 'in'): SimState {
  if (!issued(state)) return state;
  return track(patchPapers(state, { stamps: [...papersOf(state).stamps, { place, day: state.day, way }] }), 'stamps');
}

export const met = (state: SimState, id: PersonId): boolean => papersOf(state).met.includes(id);
export const meet = (state: SimState, id: PersonId): SimState => met(state, id) ? state : patchPapers(state, { met: [...papersOf(state).met, id] });

export const REMARKS: Record<Face, readonly string[]> = {
  calm: ['A normal photograph. We do not see many.', 'You look like the picture. I am a little disappointed.'],
  smile: ['You were smiling. Somebody will have to write a report about that.', 'What was so funny? No, really. I have nine hours left.'],
  blink: ['Your eyes are closed.', 'Is this you sleeping, sir? Close them for a moment, please. Yes. It is you.'],
  surprised: ['Who came in when this was taken?', 'He looks as if he has seen the bill.'],
  crooked: ['Hold your head to the left, please. More. Thank you.', 'Were you on a ship?'],
};

/** What an officer says when he compares the two. */
export function photoRemark(state: SimState, seed = state.day): string {
  const lines = REMARKS[papersOf(state).face ?? 'calm'];
  return lines[Math.floor(dayRoll(seed, 611) * lines.length)];
}

// --- Folder ---

export const paperOf = (state: SimState, id: PaperId): Paper | undefined => papersOf(state).papers[id];
export const holds = (state: SimState, id: PaperId): boolean => paperOf(state, id) !== undefined;

export function receive(state: SimState, id: PaperId, flaw: Paper['flaw'] = null): SimState {
  const { papers, order } = papersOf(state);
  return patchPapers(state, { papers: { ...papers, [id]: { day: state.day, flaw } }, order: order.includes(id) ? order : [...order, id] });
}

/** Moves one sleeve of the folder by one place. */
export function shuffle(state: SimState, id: PaperId, by: -1 | 1): SimState {
  const order = [...papersOf(state).order];
  const at = order.indexOf(id);
  const to = at + by;
  if (at < 0 || to < 0 || to >= order.length) return state;
  [order[at], order[to]] = [order[to], order[at]];
  return patchPapers(state, { order });
}

export const FOLDER_PRICE = 30;
export const buyFolder = (state: SimState): SimState => papersOf(state).folder || state.balanceInr < FOLDER_PRICE ? state : applyEffects(patchPapers(state, { folder: true }), { cash: -FOLDER_PRICE });

const WET = 3;
/** Rain gets into everything except plastic. Three times is the end of the photocopies, which cost three rupees each and behave like it. */
export function dampen(state: SimState, by = 1): SimState {
  const { folder, damp, papers, order } = papersOf(state);
  if (folder || !order.length) return state;
  if (damp + by < WET) return patchPapers(state, { damp: damp + by });
  const { copies: _, ...rest } = papers;
  return patchPapers(state, { damp: 1, papers: rest, order: order.filter(id => id !== 'copies') });
}
