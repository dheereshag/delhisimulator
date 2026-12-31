import { hygienePenalty } from '../../hygiene.ts';
import type { SimState } from '../../types.ts';
import { impression, JUDGES } from '../impression.ts';
import { bondOf, setBond, type Bond, type WomanId } from './state.ts';

/** What something he did changes: whether she wants to see him, whether she is at ease, and whether she believes him. */
export interface Feel { interest?: number; comfort?: number; trust?: number }
const KEYS = ['interest', 'comfort', 'trust'] as const;

/** The most any of the three can grow in one week, however charming he is. Falling has no limit. */
export const WEEKLY = 22;
export const weekOf = (day: number): number => Math.floor((day - 1) / 7) + 1;

export function feel(state: SimState, id: WomanId, change: Feel): SimState {
  const bond = bondOf(state, id);
  const week = weekOf(state.day);
  const gained = [...(bond.week === week ? bond.gained : [0, 0, 0])] as Bond['gained'];
  const next: Partial<Bond> = { week, gained };
  KEYS.forEach((key, i) => {
    const wanted = change[key] ?? 0;
    const step = wanted > 0 ? Math.min(wanted, Math.max(0, WEEKLY - gained[i])) : wanted;
    gained[i] += Math.max(0, step);
    next[key] = Math.max(0, Math.min(100, bond[key] + step));
  });
  return setBond(state, id, next);
}

/** First impressions: small, about soap and a shirt that closes, and gone as soon as she knows him. */
export function firstLook(state: SimState): Feel {
  const seen = impression(state, JUDGES.nobody, 0.5) - 0.5;
  return { interest: Math.round(seen * 30), comfort: hygienePenalty(state) > 1 ? -3 : 1 };
}

const at = ({ interest, comfort, trust }: Bond, a: number, b: number, c: number): boolean => interest >= a && comfort >= b && trust >= c;

/** What she would say yes to today. Nothing he can buy is on this list. */
export const would = {
  coffee: (bond: Bond): boolean => at(bond, 18, 15, 10),
  hand: (bond: Bond): boolean => at(bond, 38, 38, 30),
  together: (bond: Bond): boolean => at(bond, 48, 48, 42) && bond.dates >= 3,
  parents: (bond: Bond): boolean => at(bond, 50, 55, 50),
  moveIn: (bond: Bond): boolean => at(bond, 60, 62, 62) && bond.dates >= 6,
  marry: (bond: Bond): boolean => at(bond, 68, 70, 70) && bond.dates >= 8,
} as const;

export const TALKS = ['money', 'city', 'parents', 'children'] as const;
export const talksDone = (bond: Bond): number => TALKS.filter(id => bond.marks.includes('talk:' + id)).length;

/** Game minutes until she writes back. */
export const answersIn = ({ interest, comfort }: Bond): number => {
  const warm = (interest + comfort) / 2;
  return warm > 65 ? 4 : warm > 45 ? 10 : warm > 28 ? 25 : 50;
};

/** Pixels between their shoulders on a bench. */
export const gapOf = ({ comfort, interest }: Bond): number => comfort < 25 ? 30 : comfort < 45 ? 18 : comfort < 65 || interest < 50 ? 8 : 0;

/** What anybody watching could tell, in the order they would notice it. */
export function signs(bond: Bond, name: string): string[] {
  const { interest, comfort, trust, waiting, quarrel } = bond;
  if (quarrel) return [`${name} is upset with you, and is waiting to see what you do about it`];
  return [
    waiting > 1 ? 'Has not answered your last two messages' : null,
    interest < 25 ? 'Answers when she gets round to it' : interest < 50 ? 'Asks you things back' : interest < 72 ? 'Writes first, some mornings' : 'Saves things up all day to tell you',
    comfort < 25 ? 'Sits with her bag between you' : comfort < 45 ? 'Has moved the bag' : comfort < 65 ? 'Sits close enough to steal your food' : 'Falls asleep on your shoulder and denies it',
    trust < 25 ? 'Keeps to the weather, her work and the weather' : trust < 45 ? 'Tells you things, and watches what you do with them' : trust < 70 ? 'Tells you what went wrong before she tells you what went right' : 'Has given you the spare key, in every sense',
  ].filter(sign => sign !== null);
}

export const failing = ({ trust, comfort }: Bond): boolean => trust < 22 || comfort < 15;
