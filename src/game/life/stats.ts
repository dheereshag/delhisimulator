import * as z from 'zod';
import type { SimState } from '../types.ts';

/** Everything worth counting. Goals and achievements only ever read these. */
export const STATS = [
  'deliveries', 'perfectDeliveries', 'rides', 'tips', 'metresRidden', 'drifts', 'potholes', 'conesHit', 'redLights', 'knocks',
  'shifts', 'tickets', 'lessons', 'promotions', 'earned', 'spent', 'sentHome',
  'meals', 'streetFood', 'chaiDrunk', 'showers', 'nights',
  'chats', 'gifts', 'friends', 'storyScenes', 'dates', 'petted',
  'cricketMatches', 'cricketWins', 'cricketRuns', 'sixes', 'kitesCut', 'kiteWins', 'golgappas', 'gymReps',
  'cupsSold', 'stallProfit', 'rushes', 'furniture', 'upgrades',
  'festivals', 'encounters', 'trips', 'photos', 'seva', 'tasksDone', 'collapses', 'jailDays', 'fireworks', 'colours',
  'bribes', 'refusals', 'stamps',
  'freelance', 'songs',
  'flights',
] as const;

export type StatId = typeof STATS[number];

export const statsSchema = z.record(z.string(), z.number());
export type Stats = z.infer<typeof statsSchema>;

export const initialStats = (): Stats => ({});

export function stat(state: SimState, id: StatId): number {
  return state.life.stats[id] ?? 0;
}

export function track(state: SimState, id: StatId, amount = 1): SimState {
  const stats = { ...state.life.stats, [id]: stat(state, id) + amount };
  return { ...state, life: { ...state.life, stats } };
}
