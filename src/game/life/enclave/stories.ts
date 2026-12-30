import type { SimState } from '../../types.ts';
import { enclaveOf, patchEnclave } from '../enclave.ts';

/** Every story here, with how many scenes it has. The words are in systems/enclave/stories. */
export const STORIES = { orchids: 6, label: 6, union: 5, cricket: 4, startup: 5, driver: 4, doctor: 2 } as const;
export type StoryId = keyof typeof STORIES;

export const stage = (state: SimState, id: StoryId): number => enclaveOf(state).stories[id] ?? 0;
export const finished = (state: SimState, id: StoryId): boolean => stage(state, id) >= STORIES[id];

/** People need a night between two conversations that matter. */
export const rested = (state: SimState, id: StoryId): boolean => (enclaveOf(state).storyOn[id] ?? -1) < state.day;

/** Arnav has been told that he may come and play in the lane, and does, on school days. */
export const playsInLane = (state: SimState): boolean => stage(state, 'cricket') >= STORIES.cricket - 1;

export function advance(state: SimState, id: StoryId): SimState {
  if (finished(state, id)) return state;
  const { stories, storyOn } = enclaveOf(state);
  return patchEnclave(state, { stories: { ...stories, [id]: stage(state, id) + 1 }, storyOn: { ...storyOn, [id]: state.day } });
}
