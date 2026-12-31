import type { SimState } from '../../types.ts';
import type { HouseId } from '../gym.ts';
import type { StationId } from './training.ts';
import { STATIONS } from './training.ts';

/** Whose number is on the wall, and what it is. All of them were done slowly and with a towel. */
export const MARKS: Record<HouseId, Partial<Record<StationId, readonly [who: string, load: number]>>> = {
  popular: { deadlift: ['Meenakshi', 60], bench: ['Bunty', 120], squat: ['Hari', 90], cable: ['Bunty', 70], battle: ['Hari', 44], plank: ['Meenakshi', 90] },
  fittown: { squat: ['Farah', 70], deadlift: ['Tanvi', 140], cable: ['Vicky', 40], bench: ['Tanvi', 60], treadmill: ['Farah', 12], cycle: ['Tanvi', 5] },
  twentyfour: { row: ['Joseph', 7], treadmill: ['Dr Nair', 8], deadlift: ['Joseph', 120], bench: ['Harish', 50], cycle: ['Zoya', 4], plank: ['Zoya', 120] },
};

const NOTHING = 'not yet';

export interface Mark { station: StationId; name: string; who: string; theirs: string; mine: string; beaten: boolean }

export function marksAt(state: SimState, house: HouseId): Mark[] {
  return Object.entries(MARKS[house]).map(([id, [who, load]]) => {
    const station = id as StationId;
    const { name, unit } = STATIONS[station];
    const best = state.life.gym.records[station];
    return { station, name, who, theirs: unit(load), mine: best ? unit(best.load) : NOTHING, beaten: !!best && best.load > load };
  });
}

/** Three lines for the board on the wall, his own last and only once he has one. */
export function bestLines(state: SimState, house: HouseId): string[] {
  const [first, second, third] = marksAt(state, house);
  const his = [first, second, third].filter(({ mine }) => mine !== NOTHING).map(({ mine }) => `you ${mine}`)[0];
  return [`${first.who} ${first.theirs}`, `${second.who} ${second.theirs}`, his ?? 'you ?'].map(words => words.replace(/ kg|Damper /, ''));
}
