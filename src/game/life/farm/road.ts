import type { SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';
import { payRate, refuseRate } from '../rate.ts';
import { farmOf, patchPart, type RoadCase } from '../farm.ts';

/** How a road gets built when it has already been built three times. */
export const ROAD_STEPS = ['unasked', 'holes', 'board', 'book', 'petition', 'wait', 'tar', 'tape', 'digging', 'roller', 'opening', 'open'] as const;
export type RoadStep = typeof ROAD_STEPS[number];

export const ROAD_OFFICE = 'works:road';
export const BOOK_RATE = 500;
export const REQUEST = { price: 10, days: 3 } as const;
/** Signatures out of the seven people who could give one. */
export const VOTES = 5;
export const COUNCIL = ['bimla', 'harpal', 'phoolwati', 'girdhari', 'yusuf', 'lalit', 'salma'] as const;
export type Councillor = typeof COUNCIL[number];
export const PHOTOS = 8;

/** Days that have to pass before the next step can begin. */
const REST: Partial<Record<RoadStep, number>> = { tar: 3, tape: 1, roller: 4, opening: 1 };
/** Laying a road takes longer than announcing one. */
const [LAID, OPENED] = [4, 1];

export const caseOf = (state: SimState): RoadCase => farmOf(state).road;
export const roadStep = (state: SimState): RoadStep => ROAD_STEPS[caseOf(state).step];
/** Exactly here, and nobody is being quiet about it for a week. */
export const atRoad = (step: RoadStep) => (state: SimState): boolean => roadStep(state) === step && !hushed(state);
export const roadPast = (state: SimState, step: RoadStep): boolean => caseOf(state).step >= ROAD_STEPS.indexOf(step);
export const mended = (state: SimState): boolean => roadPast(state, 'opening');

/** Nobody hears from this case for a week after a box of sweets. */
export const hushed = (state: SimState): boolean => caseOf(state).sweetsOn > 0 && state.day - caseOf(state).sweetsOn < 7;

const to = (state: SimState, step: RoadStep, change: Partial<RoadCase> = {}): SimState =>
  patchPart(state, 'road', { ...change, step: ROAD_STEPS.indexOf(step), stepOn: state.day });

export const daysOnStep = (state: SimState): number => state.day - caseOf(state).stepOn;
/** Days until something happens by itself, or 0. */
export const daysToWait = (state: SimState, step: RoadStep): number => Math.max(0, (REST[step] ?? 0) - daysOnStep(state));

export const openRegister = (state: SimState): SimState => to(state, 'holes');

/** One photograph for every hole that has a name. */
export function photograph(state: SimState, hole: string): SimState {
  const { photos } = caseOf(state);
  if (roadStep(state) !== 'holes' || photos.includes(hole)) return state;
  const next = patchPart(state, 'road', { photos: [...photos, hole] });
  return caseOf(next).photos.length >= PHOTOS ? to(next, 'board') : next;
}

export const findBoard = (state: SimState): SimState => roadStep(state) === 'board' ? to(state, 'book') : state;

const readBook = (state: SimState, book: RoadCase['book']): SimState => to(state, 'petition', { book });
export function payForBook(state: SimState): SimState {
  const paid = payRate(state, ROAD_OFFICE, BOOK_RATE);
  return paid === state ? state : readBook(paid, 'paid');
}
export const requestBook = (state: SimState): SimState => caseOf(state).answerOn || state.balanceInr < REQUEST.price ? state
  : patchPart(applyEffects(state, { cash: -REQUEST.price }), 'road', { answerOn: state.day + REQUEST.days });
export const bookAnswered = (state: SimState): boolean => caseOf(state).answerOn > 0 && state.day >= caseOf(state).answerOn;
export const collectBook = (state: SimState): SimState => bookAnswered(state) ? readBook(refuseRate(state, ROAD_OFFICE), 'asked') : state;
/** The register, the photographs, and a girl of ten who reads them aloud. */
export const shameBook = (state: SimState): SimState => readBook(refuseRate(state, ROAD_OFFICE), 'witness');

export function sign(state: SimState, who: Councillor): SimState {
  const { signed } = caseOf(state);
  return roadStep(state) !== 'petition' || signed.includes(who) ? state : patchPart(state, 'road', { signed: [...signed, who] });
}
export const enough = (state: SimState): boolean => caseOf(state).signed.length >= VOTES;
export const handIn = (state: SimState): SimState => roadStep(state) === 'petition' && enough(state) ? to(state, 'wait') : state;

/** Three days after the petition somebody important is expected, and somebody paints the road for him at night. */
export const tarDue = (state: SimState): boolean => roadStep(state) === 'wait' && daysToWait(state, 'tar') === 0;
export const layTar = (state: SimState): SimState => tarDue(state) ? to(state, 'tar') : state;
export const spoilTar = (state: SimState, rings: number): SimState => roadStep(state) === 'tar' ? to(state, 'tape', { rings }) : state;

export const measure = (state: SimState): SimState => roadStep(state) === 'tape' ? to(state, 'digging') : state;
export const rollerDue = (state: SimState): boolean => roadStep(state) === 'digging' && daysOnStep(state) >= LAID;
export const bringRoller = (state: SimState): SimState => rollerDue(state) ? to(state, 'roller') : state;
export const roll = (state: SimState, rolled: number): SimState => roadStep(state) === 'roller' ? to(state, 'opening', { rolled }) : state;
export const openingDue = (state: SimState): boolean => roadStep(state) === 'opening' && daysOnStep(state) >= OPENED;
export const openRoad = (state: SimState): SimState => openingDue(state) ? to(state, 'open') : state;

/** What moves on by itself while everybody is asleep. */
export const roadOvernight = (state: SimState): SimState => hushed(state) ? state : bringRoller(layTar(state));

export const takeSweets = (state: SimState): SimState => patchPart(applyEffects(state, { fun: 6 }), 'road', { sweetsOn: state.day });
