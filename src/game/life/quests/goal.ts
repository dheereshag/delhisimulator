import { ITEM_IDS, ITEMS, belongings, type ItemId } from '../flat.ts';
import { MODELS } from '../garage/catalogue.ts';
import { committed, stageOf, WOMAN_IDS } from '../dating/state.ts';
import { FRIENDS, friendOf, hearts, type FriendId } from '../social.ts';
import { stat, type StatId } from '../stats.ts';
import { JOB } from '../../config.ts';
import type { SimState } from '../../types.ts';
import type { Point } from './firstDays.ts';

/** Something that can be counted. Every goal, wish and achievement only ever reads the state. */
export interface Goal {
  id: string;
  text: string;
  /** How one goes about it, or where. */
  how: string;
  icon: string;
  have: (state: SimState) => number;
  /** 1 when left out. */
  of?: number;
  target?: Point;
  /** When there is somebody at the target, in minutes of the day. All day when left out. */
  hours?: readonly [from: number, to: number];
}

export const wanted = ({ of = 1 }: Pick<Goal, 'of'>): number => of;
export const reached = (state: SimState, goal: Pick<Goal, 'have' | 'of'>): boolean => goal.have(state) >= wanted(goal);

/** A count the way it is written everywhere: 1,500,000. */
export const plain = (value: number): string => Math.floor(value).toLocaleString('en-US');

// --- Counting ---

export const counts = (...ids: StatId[]) => (state: SimState): number => ids.reduce((sum, id) => sum + stat(state, id), 0);
/** The day in the office counts as soon as it has been worked, and not only once the calendar has noticed. */
export const wholeDays = (state: SimState): number => stat(state, 'shifts') + Number(state.workedToday >= JOB.shiftMinutes);
export const when = (test: (state: SimState) => boolean) => (state: SimState): number => Number(test(state));

const PEOPLE = Object.keys(FRIENDS) as FriendId[];
export const KIN: readonly FriendId[] = ['mom', 'guddi'];
/** People he did not bring with him. */
export const NEW_PEOPLE = PEOPLE.filter(id => !KIN.includes(id));

export const peopleMet = (state: SimState): number => NEW_PEOPLE.filter(id => friendOf(state, id).met).length;
export const closeTo = (least: number) => (state: SimState): number => NEW_PEOPLE.filter(id => hearts(state, id) >= least).length;
export const closest = (state: SimState): number => Math.max(...NEW_PEOPLE.map(id => hearts(state, id)));

export const thingsFor = (part: 'room' | 'scooter') => (state: SimState): number => belongings(state).filter((id: ItemId) => ITEMS[id].part === part).length;
export const everything = ITEM_IDS.length;

export const wheels = (state: SimState) => state.life.garage.owned.filter(({ model }) => model !== 'step');
export const cars = (state: SimState): number => wheels(state).filter(({ model }) => MODELS[model].wheels === 4).length;
export const lifts = (state: SimState): number => Object.values(state.life.garage.lifts).reduce((sum, one) => sum + one, 0);
/** The map is smaller than the city: distances on the phone call a pixel a metre, and the meter of the scooter has to agree. */
const MAP_SCALE = 13;
export const kilometres = (state: SimState): number => stat(state, 'metresRidden') * MAP_SCALE / 1000;

export const ownsHome = ({ life: { property, farm } }: SimState): boolean => property.held.some(({ how }) => how === 'own') || farm.house.built >= 6;
export const livesElsewhere = ({ life: { property } }: SimState): boolean => property.home !== 'room';
export const parties = ({ life: { property, farm } }: SimState): number => Number('party' in property.did) + farm.house.parties;

export const countriesSeen = ({ life: { journey } }: SimState): number => new Set(journey.past.map(({ country }) => country)).size;
const seen = ({ life: { festivals } }: SimState): Set<string> =>
  new Set(Object.entries(festivals.done).filter(([, things]) => things.length).map(([key]) => key.split(':')[0]));
export const festivalsSeen = (state: SimState): number => seen(state).size;
/** Whether he was there for this one, in any year. */
export const wasAt = (state: SimState, festival: string): boolean => seen(state).has(festival);
export const inLove = (state: SimState): boolean => WOMAN_IDS.some(id => committed(stageOf(state, id))) || state.life.dating.married !== null;
/** Found work again after losing it, or left a job and found another. */
export const landedAgain = ({ career }: SimState): boolean => career.past.length > 0 && career.company !== null;
