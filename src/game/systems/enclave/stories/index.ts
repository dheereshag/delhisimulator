import { rested, stage, STORIES, type StoryId } from '../../../life/enclave/stories.ts';
import type { SimState } from '../../../types.ts';
import { labelStory } from './label.ts';
import { orchids } from './orchids.ts';
import { cricket, doctor, driver, startup } from './small.ts';
import type { Beat, Who } from './types.ts';
import { union } from './union.ts';

export const BEATS: Record<StoryId, readonly Beat[]> = { orchids, label: labelStory, union, cricket, startup, driver, doctor };
const IDS = Object.keys(STORIES) as StoryId[];

export const beatOf = (state: SimState, id: StoryId): Beat | undefined => BEATS[id][stage(state, id)];

/** The story somebody would go on with now, if he asked. */
export function readyWith(state: SimState, who: Who): StoryId | null {
  return IDS.find(id => {
    const beat = beatOf(state, id);
    return beat?.who === who && rested(state, id) && (beat.when?.(state) ?? true);
  }) ?? null;
}

function nextOf(state: SimState, id: StoryId): string {
  const { next } = beatOf(state, id)!;
  return typeof next === 'string' ? next : next(state);
}

/** What he could follow up, most recent first. Stories nobody has told him about stay out of it. */
export function openLeads(state: SimState): { id: StoryId; next: string }[] {
  return IDS.filter(id => stage(state, id) > 0 && beatOf(state, id)).map(id => ({ id, next: nextOf(state, id) }))
    .sort((a, b) => (state.life.enclave.storyOn[b.id] ?? 0) - (state.life.enclave.storyOn[a.id] ?? 0));
}
