import { festivalOn } from '../../calendar.ts';
import { companyFor, jobOn, type CompanyId } from '../../companies.ts';
import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { friendOf, POINTS_PER_HEART } from '../social.ts';
import { happened } from './state.ts';
import { BOSSES, type Boss, type Manner } from './people.ts';

export type BossMood = 'sunny' | 'flat' | 'sour';

/** What anybody can see through the glass. */
export const MOOD_SIGNS: Record<BossMood, string> = {
  sunny: 'Blinds up, whistling', flat: 'Blinds half down, reading', sour: 'Blinds down. The tea has gone cold',
};

/** Changes from day to day and is the same however often he looks. A saved afternoon helps. */
export function bossMood(state: SimState): BossMood {
  const { day } = state;
  const monday = day % 7 === 1 ? 0.12 : 0;
  const roll = dayRoll(day, 71) - monday + (happened(state, 'saved') ? 0.35 : 0) + (festivalOn(day + 1) ? 0.15 : 0);
  return roll > 0.66 ? 'sunny' : roll > 0.27 ? 'flat' : 'sour';
}

export function bossOf(state: SimState): Boss {
  const { company } = jobOn(state);
  return BOSSES[company ?? 'base'];
}

/** 0 to 10. The friend called Boss is whoever that is at the moment. */
export const bossHearts = (state: SimState): number => Math.min(10, Math.floor(friendOf(state, 'boss').points / POINTS_PER_HEART));

export const tasteFor = (company: CompanyId, manner: Manner): number => BOSSES[company].taste[manner] ?? 0;

/** Launch week, stock-taking, the end of the quarter: one week in four nobody can be spared. */
export function crunch(state: Pick<SimState, 'career' | 'day'>, day = state.day): boolean {
  const { id } = companyFor(state);
  const week = Math.floor(day / 7);
  return (week + id.length) % 4 === 3;
}
