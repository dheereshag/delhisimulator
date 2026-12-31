import * as z from 'zod';
import type { SimState } from '../types.ts';

export const SKILLS = {
  riding: { label: 'Riding', blurb: 'More grip, more speed, better gig pay' },
  fitness: { label: 'Fitness', blurb: 'Walk faster and tire slower' },
  cooking: { label: 'Cooking', blurb: 'Meals heal more and the stall sells better' },
  charm: { label: 'Charm', blurb: 'Bigger tips and quicker friendships' },
  smarts: { label: 'Smarts', blurb: 'Bigger ticket bonuses at work' },
} as const;

export type SkillId = keyof typeof SKILLS;
export const MAX_LEVEL = 10;

const xp = z.number().min(0).default(0);
export const skillsSchema = z.object({ riding: xp, fitness: xp, cooking: xp, charm: xp, smarts: xp });
export type Skills = z.infer<typeof skillsSchema>;

export const initialSkills = (): Skills => ({ riding: 0, fitness: 0, cooking: 0, charm: 0, smarts: 0 });

/** Total XP needed to reach a level. Level 1 is free, level 10 takes a few in-game weeks of one hobby. */
export function xpForLevel(level: number): number {
  return Math.round(50 * (level - 1) ** 1.6);
}

export function levelOf(points: number): number {
  let level = 1;
  while (level < MAX_LEVEL && points >= xpForLevel(level + 1)) level++;
  return level;
}

export function level(state: SimState, skill: SkillId): number {
  return levelOf(state.life.skills[skill]);
}

/** 0 at level 1 and 1 at the top level. */
export function mastery(state: SimState, skill: SkillId): number {
  return (level(state, skill) - 1) / (MAX_LEVEL - 1);
}

/** Learning goes faster in good spirits and slower when he is fed up. */
export function gain(state: SimState, skill: SkillId, points: number): SimState {
  const { fun } = state.life.needs;
  const rate = fun >= 70 ? 1.25 : fun < 25 ? 0.6 : 1;
  const skills = { ...state.life.skills, [skill]: state.life.skills[skill] + points * rate };
  return { ...state, life: { ...state.life, skills } };
}
