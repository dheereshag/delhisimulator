import type { SimState } from '../../types.ts';
import { patchQuests, questsOf } from '../quests.ts';
import { level, MAX_LEVEL, SKILLS, xpForLevel, type SkillId } from '../skills.ts';

/** Percent at the top level, as the rules everywhere in the game use it. */
interface Effect { what: string; most: number; sign: '+' | '−' }

export const EFFECTS: Record<SkillId, readonly Effect[]> = {
  riding: [{ what: 'gig pay', most: 15, sign: '+' }, { what: 'spilled soup', most: 35, sign: '−' }],
  fitness: [{ what: 'walking speed', most: 12, sign: '+' }, { what: 'tiredness', most: 35, sign: '−' }],
  cooking: [{ what: 'HP from meals you cook', most: 50, sign: '+' }],
  charm: [{ what: 'tips', most: 50, sign: '+' }, { what: 'friendship', most: 50, sign: '+' }],
  smarts: [{ what: 'ticket money', most: 100, sign: '+' }],
};
export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];
export const SKILL_ICONS: Record<SkillId, string> = { riding: 'helmet', fitness: 'walk', cooking: 'noodles', charm: 'heart', smarts: 'study' };
/** What teaches it, for whoever wants more. */
export const LEARNT_BY: Record<SkillId, string> = {
  riding: 'Orders, passengers, slides and long ways home', fitness: 'The gym, cricket, the wrestling pit and walking', cooking: 'Your own burner, and the counter of a tea stall',
  charm: 'Talking, presents, tips and one song on the guitar', smarts: 'Tickets, lessons, books and forms',
};

const at = (most: number, reached: number): number => Math.round(most * (reached - 1) / (MAX_LEVEL - 1));

/** What a level is worth, in numbers: “+3% gig pay, −8% spilled soup”. */
export const worthOf = (id: SkillId, reached: number): string =>
  EFFECTS[id].map(({ what, most, sign }) => `${sign}${at(most, reached)}% ${what}`).join(', ');

/** From the last level to the next one, 0 to 1. */
export function towards(state: SimState, id: SkillId): { share: number; missing: number } {
  const now = level(state, id);
  if (now === MAX_LEVEL) return { share: 1, missing: 0 };
  const [from, to] = [xpForLevel(now), xpForLevel(now + 1)];
  const points = state.life.skills[id];
  return { share: (points - from) / (to - from), missing: Math.ceil(to - points) };
}

/** The levels nobody has congratulated him on. What he could do before he came here is not news. */
export function levelUps(state: SimState): { state: SimState; now: SkillId[] } {
  const { levels } = questsOf(state);
  const now = SKILL_IDS.filter(id => id in levels && level(state, id) > levels[id]);
  if (!now.length && SKILL_IDS.every(id => id in levels)) return { state, now };
  return { now, state: patchQuests(state, { levels: Object.fromEntries(SKILL_IDS.map(id => [id, Math.max(level(state, id), levels[id] ?? 1)])) }) };
}
