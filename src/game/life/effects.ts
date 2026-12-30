import { healthLimit } from '../simulation.ts';
import type { Mood, SimState } from '../types.ts';
import { befriend, type FriendId } from './social.ts';
import { changeNeeds } from './needs.ts';
import { gain, type SkillId } from './skills.ts';
import { track, type StatId } from './stats.ts';

/** What a choice does to him. Data tables of events, gifts and outings are written in these. */
export interface Effects {
  cash?: number;
  hp?: number;
  energy?: number;
  fun?: number;
  groceries?: number;
  mood?: Mood;
  xp?: Partial<Record<SkillId, number>>;
  friends?: Partial<Record<FriendId, number>>;
  stats?: Partial<Record<StatId, number>>;
}

/** Can he pay for it? Optional spending must never be able to end the run. */
export function affords(state: SimState, effects: Effects): boolean {
  return (effects.cash ?? 0) >= 0 || state.balanceInr + effects.cash! >= 0;
}

/** Cash moving in or out also feeds the lifetime totals. */
export function money(state: SimState, amount: number): SimState {
  if (!amount) return state;
  const next = { ...state, balanceInr: state.balanceInr + amount };
  return track(next, amount > 0 ? 'earned' : 'spent', Math.abs(amount));
}

/** Applies everything except the passing of time; use advanceMinutes for that first. */
export function applyEffects(state: SimState, effects: Effects): SimState {
  let next = money(state, effects.cash ?? 0);
  next = changeNeeds(next, effects);
  next = {
    ...next,
    mood: effects.mood ?? next.mood,
    groceries: Math.max(0, next.groceries + (effects.groceries ?? 0)),
    // A bad choice hurts, but only smog and hunger can make him faint.
    health: Math.max(Math.min(1, next.health), Math.min(healthLimit(next), next.health + (effects.hp ?? 0))),
  };
  for (const [skill, points] of Object.entries(effects.xp ?? {})) next = gain(next, skill as SkillId, points);
  for (const [friend, points] of Object.entries(effects.friends ?? {})) next = befriend(next, friend as FriendId, points);
  for (const [id, amount] of Object.entries(effects.stats ?? {})) next = track(next, id as StatId, amount);
  return next;
}
