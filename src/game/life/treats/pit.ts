import { dayOfYear, yearOf } from '../../calendar.ts';
import { playing, SCENES } from '../../city/cast.ts';
import type { MinigameResult } from '../../minigames/base.ts';
import { TOP, wrestlerAt } from '../../minigames/pit/wrestlers.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { skyAt } from '../../weather.ts';
import { exercise } from '../body.ts';
import { applyEffects } from '../effects.ts';
import { patchLife } from '../index.ts';
import { effort } from '../needs.ts';
import { mastery } from '../skills.ts';
import { markDone, patchCorner, treatsOf, worth } from './state.ts';

const WRESTLERS_HERE = SCENES.find(({ id }) => id === 'wrestlers')!;

/** They dig the earth at half past five, and again when the offices close. Nobody wrestles in soup. */
export const pitOpen = ({ day, minuteOfDay }: Pick<SimState, 'day' | 'minuteOfDay'>): boolean =>
  playing(WRESTLERS_HERE, day, minuteOfDay / 60, skyAt(day, minuteOfDay).rain);

/** What he brings to it: muscle first, and then what he knows. */
export const powerOf = (state: SimState): number => 0.82 + 0.55 * state.life.body.muscle / 100 + 0.15 * mastery(state, 'fitness');
/** Share of the usual breath everything costs him. */
export const windOf = (state: SimState): number => 1.15 - 0.45 * state.life.body.stamina / 100;
/** Strong shoulders make heavy clubs slow, which is what everybody wants from them. */
export const easeOf = (state: SimState): number => 0.96 + 0.12 * state.life.body.muscle / 100;

/** How well he can read this one: from training, and from having been thrown by him before. */
export const readOf = (state: SimState, tier: number): number => {
  const { pit } = treatsOf(state);
  return 1 + 0.25 * mastery(state, 'fitness') + (tier === pit.tier ? 0.05 * Math.min(4, pit.lost) : 0);
};

export const wrestlerNow = (state: SimState): number => Math.min(TOP, treatsOf(state).pit.tier);
export const beatenAll = (state: SimState): boolean => treatsOf(state).pit.tier > TOP;

const COSTS = { bout: { minutes: 20, energy: 9, xp: 14 }, clubs: { minutes: 12, energy: 6, xp: 9 } } as const;
export const minutesOf = (what: keyof typeof COSTS): number => COSTS[what].minutes;
export const worn = (state: SimState): boolean => state.life.needs.energy < 12;
export const aching = (state: SimState): boolean => state.life.body.sore > 85;

function work(state: SimState, what: keyof typeof COSTS, share: number, fun: number): SimState {
  const { minutes, energy, xp } = COSTS[what];
  const full = worth(state, what);
  const next = markDone(exercise(exercise(advanceMinutes(state, minutes), 'lift', 0.34 * share * full), 'cardio', 0.16 * share * full), what);
  return applyEffects(next, { energy: -effort(state, energy), xp: { fitness: Math.round(xp * share * full) }, fun: Math.round(fun * full), stats: { gymReps: Math.round(share * 10) } });
}

export interface BoutReport { promoted: boolean; all: boolean }

export function settleBout(state: SimState, tier: number, { finished, won }: MinigameResult): { state: SimState; report: BoutReport } {
  const { pit } = treatsOf(state);
  const promoted = finished && won && tier === pit.tier;
  let next = work(state, 'bout', finished ? 1 : 0.4, finished ? won ? 12 : 6 : 0);
  // The loser carries the milk. Both of them drink it.
  if (finished) next = applyEffects(next, { hp: 4 });
  if (promoted) next = patchCorner(applyEffects(next, { xp: { fitness: 20, charm: 10 } }), 'pit', { tier: tier + 1, lost: 0 });
  else if (finished && !won && tier === pit.tier) next = patchCorner(next, 'pit', { lost: pit.lost + 1 });
  return { state: next, report: { promoted, all: promoted && tier === TOP } };
}

export function settleClubs(state: SimState, { score, extra }: MinigameResult): { state: SimState; best: boolean } {
  const share = Math.min(1, score / 40) * (0.4 + 0.6 * (extra?.form ?? 0) / 100);
  const best = score > 0 && (extra?.best ?? 0) > state.life.records.gymBest;
  const next = work(state, 'clubs', share, 5 * share);
  return { state: best ? patchLife(next, 'records', { gymBest: extra!.best }) : next, best };
}

// --- Once a year ---

/** A Wednesday in spring, when the earth is dry and nobody has an exam. */
export const TOURNAMENT = 24;
/** Wrestlers of the ladder he has to have beaten before the coach writes his name down. */
export const NEEDED = 3;
export const ROUNDS = [{ name: 'Quarter-final', tier: 2 }, { name: 'Semi-final', tier: 4 }, { name: 'The final', tier: -1 }] as const;
export const PRIZES = [0, 300, 900, 3000] as const;

export const isTournament = (day: number): boolean => dayOfYear(day) === TOURNAMENT;
export const daysToGo = (day: number): number => (TOURNAMENT - dayOfYear(day) + 56) % 56;
/** From breakfast until the last bus to the villages. */
export const gathered = ({ day, minuteOfDay }: Pick<SimState, 'day' | 'minuteOfDay'>): boolean => isTournament(day) && minuteOfDay >= 8 * 60 && minuteOfDay < 19.5 * 60;
export const canEnter = (state: SimState): boolean => gathered(state) && treatsOf(state).pit.tier >= NEEDED && treatsOf(state).pit.entered !== yearOf(state.day);
export const enter = (state: SimState): SimState => patchCorner(state, 'pit', { entered: yearOf(state.day) });

/** `won` is how many of the three rounds he came through. */
export function settleTournament(state: SimState, won: number): { state: SimState; prize: number; champion: boolean } {
  const champion = won === ROUNDS.length;
  const prize = PRIZES[won];
  const next = applyEffects(work(advanceMinutes(state, 45), 'bout', 1, 14 + 8 * won), { cash: prize, xp: { fitness: 15 * won, charm: 10 * won } });
  const { titles } = treatsOf(next).pit;
  return { state: champion ? patchCorner(next, 'pit', { titles: [...titles, yearOf(state.day)] }) : next, prize, champion };
}

export const nameAt = (tier: number): string => wrestlerAt(tier).name;
