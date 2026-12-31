import type { MinigameResult } from '../../minigames/base.ts';
import { LEGEND, rivalAt } from '../../minigames/golgappa/rivals.ts';
import { advanceMinutes } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { eat } from '../body.ts';
import { applyEffects } from '../effects.ts';
import { patchLife } from '../index.ts';
import { regret, regretChance, swallowed } from './food.ts';
import { doneToday, markDone, patchTreats, todayOf, treatsOf, worth } from './state.ts';

/** What the loser puts on the counter, and what it costs to sit down. */
export const STAKE = 40;
export const CONTEST_MINUTES = 15;

export const rivalNow = (state: SimState): number => Math.min(treatsOf(state).rival, LEGEND);
/** Everybody has been beaten, and the Professor has painted his name on the cart. */
export const puffLegend = (state: SimState): boolean => treatsOf(state).rival > LEGEND;

/** The purse is for a first win. After that they play for the bill. */
export const purse = (state: SimState, tier: number): number => tier >= treatsOf(state).rival ? rivalAt(tier).prize : 0;
export const canSit = (state: SimState): boolean => state.balanceInr >= STAKE;

export interface Result { cash: number; promoted: boolean; best: boolean; regret: boolean }

export function settleContest(state: SimState, tier: number, { finished, won, score, extra }: MinigameResult, roll: number): { state: SimState; result: Result } {
  const eaten = extra?.eaten ?? 0;
  const { golgappaBest } = state.life.records;
  const beaten = finished && won;
  const full = worth(state, 'contest');
  const result: Result = {
    cash: beaten ? purse(state, tier) : -STAKE, promoted: beaten && tier >= treatsOf(state).rival, best: finished && score > golgappaBest,
    // Only the first contest of an evening can be blamed on courage.
    regret: finished && eaten > 0 && roll < Math.min(0.3, regretChance(todayOf(state).puffs + eaten)) && doneToday(state, 'contest') > 0,
  };
  let next = markDone(advanceMinutes(state, CONTEST_MINUTES), 'contest');
  next = swallowed(eat(next, { rich: eaten / 12, protein: 0, street: true }), eaten);
  next = applyEffects(next, {
    cash: result.cash, energy: -4, fun: Math.round((beaten ? 16 : 9) * full), stats: { golgappas: eaten, streetFood: 1 },
    xp: { charm: Math.round((beaten ? 14 : 6) * full) },
  });
  next = patchTreats(next, { rival: Math.max(treatsOf(state).rival, result.promoted ? tier + 1 : 0), heat: Math.min(100, treatsOf(next).heat + 4 * full) });
  if (result.best) next = patchLife(next, 'records', { golgappaBest: score });
  return { state: result.regret ? regret(next) : next, result };
}
