import * as z from 'zod';
import type { Mood, SimState } from '../types.ts';
import { restful, tiring } from './body.ts';
import { perk } from './flat.ts';
import { mastery } from './skills.ts';

const meter = z.number().min(0).max(100);

/** HP already stands for food and air. These two stand for sleep, and for having a life. */
export const needsSchema = z.object({ energy: meter.default(80), fun: meter.default(55) });
export type Needs = z.infer<typeof needsSchema>;

export const initialNeeds = (): Needs => ({ energy: 80, fun: 55 });

const PER_MINUTE = { tire: 0.062, work: 0.03, sleep: 0.2, bore: 0.014 } as const;

export const TIRED = 20;

const clamp = (value: number): number => Math.max(0, Math.min(100, value));

export function changeNeeds(state: SimState, change: Partial<Needs>): SimState {
  const { energy, fun } = state.life.needs;
  const needs = { energy: clamp(energy + (change.energy ?? 0)), fun: clamp(fun + (change.fun ?? 0)) };
  return { ...state, life: { ...state.life, needs } };
}

/** One minute of getting tired and bored, or of sleeping it off. Mutates nothing. */
export function tickNeeds(state: SimState, working: boolean): Needs {
  const { energy, fun } = state.life.needs;
  if (state.phase === 'sleeping') return { energy: clamp(energy + PER_MINUTE.sleep * restful(state) * (state.zone === 'room' ? 1 + perk(state, 'sleep') : 1)), fun };
  const tire = effort(state, PER_MINUTE.tire + (working ? PER_MINUTE.work : 0));
  return { energy: clamp(energy - tire), fun: clamp(fun - PER_MINUTE.bore) };
}

export function tired(state: SimState): boolean {
  return state.life.needs.energy < TIRED;
}

/** Effort costs less the fitter he is. */
export function effort(state: SimState, energy: number): number {
  return energy * (1 - 0.35 * mastery(state, 'fitness')) * tiring(state);
}

/** What the HUD shows: having fun outweighs the last thing that happened. */
export function moodOf(state: SimState): Mood {
  const { fun } = state.life.needs;
  if (fun < 22) return 'annoyed';
  return fun > 72 ? 'happy' : state.mood;
}
