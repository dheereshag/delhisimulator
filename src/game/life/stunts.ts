import * as z from 'zod';
import type { SimState } from '../types.ts';
import { changeNeeds } from './needs.ts';
import { gain } from './skills.ts';

/** How much Riding XP drifts, slaloms and close shaves have taught him today. */
export const stuntsSchema = z.object({ day: z.int().min(0).default(0), points: z.number().min(0).default(0) });
export type Stunts = z.infer<typeof stuntsSchema>;

export const initialStunts = (): Stunts => stuntsSchema.parse({});

/** About three deliveries' worth. */
export const DAILY_STUNTS = 40;

/** Every stunt of the day teaches a little less than the one before, and is a little less fun, so that work stays the way up. */
export function showOff(state: SimState, points: number, fun: number): SimState {
  const { day, points: earlier } = state.life.stunts;
  const today = day === state.day ? earlier : 0;
  const share = Math.max(0, 1 - today / DAILY_STUNTS);
  const next = gain(changeNeeds(state, { fun: fun * share }), 'riding', points * share);
  return { ...next, life: { ...next.life, stunts: { day: state.day, points: today + points * share } } };
}
