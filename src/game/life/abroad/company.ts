import type { SimState } from '../../types.ts';
import { advanceMinutes } from '../../simulation.ts';
import { feel } from '../dating/feelings.ts';
import { isWoman, type WomanId } from '../dating/state.ts';
import { applyEffects } from '../effects.ts';
import type { Step } from '../flights/state.ts';
import { abroadIn, patchTrip, tripOf } from '../journey.ts';
import type { Beat } from '../outings/letter.ts';
import { LATER } from './companyEvenings.ts';
import { COMPANY } from './companyWords.ts';
import type { Land } from './places.ts';
import { abroadOf, patchAbroad } from './state.ts';

/** Where on the way she has something to say. */
export type Halt = Extract<Step, 'desk' | 'gate' | 'cabin' | 'belt'>;

/** What it is called, how it goes, and what comes after the hours that nobody tells. */
export interface Evening { title: string; before: readonly Beat[]; after: readonly Beat[] }

export interface Company {
  halts: Readonly<Record<Halt, string>>;
  lands: Readonly<Record<Land, string>>;
  /** The first one. The later ones have a page of their own. */
  evening: Evening;
}

/** Whoever has come along, or null. */
export function companionOf(state: SimState): WomanId | null {
  const id = tripOf(state)?.companion;
  return id && isWoman(id) ? id : null;
}

const heard = (state: SimState, id: string): boolean => !!tripOf(state)?.said.includes(id);
const hear = (state: SimState, id: string): SimState => heard(state, id) ? state : patchTrip(state, { said: [...tripOf(state)!.said, id] });

/** What she has to say about this place, once a trip. */
export function remarkOn(state: SimState, place: string): string | null {
  const who = companionOf(state);
  if (!who || heard(state, place)) return null;
  const words: Readonly<Record<string, string>> = { ...COMPANY[who].halts, ...COMPANY[who].lands };
  return words[place] ?? null;
}
export const remarked = (state: SimState, place: string): SimState => companionOf(state) ? hear(state, place) : state;

const EVENING = 'evening';
const [FROM, UNTIL] = [18 * 60, 22 * 60 + 30];
export const EVENING_MINUTES = 120;

export const eveningsWith = (who: WomanId): readonly Evening[] => [COMPANY[who].evening, ...LATER[who]];
const nextWith = (state: SimState, who: WomanId): Evening => {
  const all = eveningsWith(who);
  return all[(abroadOf(state).evenings[who] ?? 0) % all.length];
};

/** One evening a journey belongs to the two of them. */
export const eveningFor = (state: SimState): Evening | null => {
  const who = companionOf(state);
  const { minuteOfDay } = state;
  return who && abroadIn(state) && !heard(state, EVENING) && minuteOfDay >= FROM && minuteOfDay < UNTIL ? nextWith(state, who) : null;
};

export function spendEvening(state: SimState): SimState {
  const who = companionOf(state);
  if (!who || !eveningFor(state)) return state;
  const { evenings } = abroadOf(state);
  const told = patchAbroad(hear(state, EVENING), { evenings: { ...evenings, [who]: (evenings[who] ?? 0) + 1 } });
  const later = advanceMinutes(told, EVENING_MINUTES);
  return feel(applyEffects(later, { fun: 16, mood: 'happy' }), who, { interest: 5, comfort: 6, trust: 5 });
}
