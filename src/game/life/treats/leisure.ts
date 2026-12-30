import { playing, SCENES } from '../../city/cast.ts';
import { advanceMinutes, daylight } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { raining, skyAt, temperatureAt } from '../../weather.ts';
import { eat, exercise } from '../body.ts';
import { applyEffects } from '../effects.ts';
import { doneToday, markDone, patchCorner, treatsOf, worth } from './state.ts';

type Clock = Pick<SimState, 'day' | 'minuteOfDay'>;

const on = (id: string) => {
  const scene = SCENES.find(scene => scene.id === id)!;
  return ({ day, minuteOfDay }: Clock): boolean => playing(scene, day, minuteOfDay / 60, skyAt(day, minuteOfDay).rain);
};

// --- The temple. Nothing here is written over his head, and nothing is counted out loud. ---

export const mealTime = on('langar');
export const templeOpen = ({ minuteOfDay }: Clock): boolean => minuteOfDay >= 4.5 * 60 && minuteOfDay < 22 * 60;

export function arrive(state: SimState): SimState {
  const { visits, last } = treatsOf(state).temple;
  return last === state.day ? state : patchCorner(state, 'temple', { visits: visits + 1, last: state.day });
}

/** Lentils, bread and water, on the floor, beside anybody. */
export function shareMeal(state: SimState): SimState {
  const share = [1, 0.6][doneToday(state, 'temple-meal')] ?? 0.3;
  const next = eat(advanceMinutes(state, 25), { rich: 0.3, protein: 1, meal: true });
  return markDone(applyEffects(next, { hp: Math.round(26 * share), energy: 9 * share, fun: 4 * share, stats: { meals: 1 } }), 'temple-meal');
}

export function sitQuietly(state: SimState, minutes: number): SimState {
  const share = worth(state, 'temple-water') * Math.min(1, minutes / 15);
  return markDone(applyEffects(advanceMinutes(state, minutes), { fun: 9 * share, energy: 6 * share }), 'temple-water');
}

const HELP_MINUTES = 60;
export function help(state: SimState): SimState {
  const share = worth(state, 'temple-help');
  const next = applyEffects(advanceMinutes(state, HELP_MINUTES), { energy: -4, fun: 10 * share, stats: { seva: 1 } });
  return markDone(patchCorner(next, 'temple', { hours: treatsOf(next).temple.hours + 1 }), 'temple-help');
}

// --- The garden ---

export const laughing = on('laughing-club');
export const musicHours = ({ day, minuteOfDay }: Clock): boolean => minuteOfDay >= 18 * 60 && minuteOfDay < 21.5 * 60 && !raining(day, minuteOfDay);

/** `score` is how well he breathed with the others, 0 to 1. */
export function laughed(state: SimState, score: number): SimState {
  const share = worth(state, 'laugh') * (0.4 + 0.6 * score);
  return markDone(applyEffects(exercise(advanceMinutes(state, 12), 'stretch', share), { fun: Math.round(14 * share), energy: Math.round(5 * share), hp: Math.round(3 * share), xp: { charm: Math.round(6 * share) } }), 'laugh');
}

/** The first three of a day are a walk. After that he is only going round. */
export const LAPS = 3;
export function lapped(state: SimState, seconds: number): { state: SimState; best: boolean } {
  const { laps, best } = treatsOf(state).garden;
  const share = doneToday(state, 'lap') < LAPS ? 1 : 0.15;
  const faster = !best || seconds < best;
  const next = applyEffects(exercise(state, 'cardio', 0.12 * share), { xp: { fitness: Math.round(5 * share) }, fun: 2 * share });
  return { state: markDone(patchCorner(next, 'garden', { laps: laps + 1, best: faster ? Math.round(seconds * 10) / 10 : best }), 'lap'), best: faster && best > 0 };
}

export const read = (state: SimState, chapters: number): SimState => {
  const { chapter } = treatsOf(state).garden;
  return markDone(patchCorner(applyEffects(advanceMinutes(state, 20), { fun: 6, energy: 2, xp: { smarts: 8 } }), 'garden', { chapter: Math.min(chapters, chapter + 1) }), 'read');
};

export const GRAIN = 10;
export function fedDucks(state: SimState): SimState {
  const share = worth(state, 'ducks');
  return markDone(patchCorner(applyEffects(advanceMinutes(state, 6), { cash: -GRAIN, fun: Math.round(8 * share) }), 'garden', { ducks: treatsOf(state).garden.ducks + 1 }), 'ducks');
}

export function sketched(state: SimState, subject: string, steady: number): SimState {
  const { sketches } = treatsOf(state).garden;
  const fresh = !sketches.includes(subject);
  const share = worth(state, 'sketch') * (0.5 + 0.5 * steady);
  const next = applyEffects(advanceMinutes(state, 25), { fun: Math.round(11 * share), xp: { smarts: Math.round(4 * share), charm: fresh ? 8 : 0 } });
  return markDone(fresh ? patchCorner(next, 'garden', { sketches: [...sketches, subject] }) : next, 'sketch');
}

export type Awake = 'rain' | 'hot' | 'cold' | 'dark' | 'done';
/** Why nobody could sleep under that tree just now. */
export function cannotNap(state: SimState): Awake | null {
  const { day, minuteOfDay } = state;
  if (raining(day, minuteOfDay)) return 'rain';
  if (daylight(minuteOfDay) < 0.5) return 'dark';
  const degrees = temperatureAt(day, minuteOfDay);
  if (degrees > 39) return 'hot';
  if (degrees < 14) return 'cold';
  return doneToday(state, 'nap') ? 'done' : null;
}
export const NAP = 35;
export const napped = (state: SimState): SimState => markDone(applyEffects(advanceMinutes(state, NAP), { energy: 16, fun: 3 }), 'nap');

export function listened(state: SimState, coin: number): SimState {
  const share = worth(state, 'music');
  return markDone(applyEffects(advanceMinutes(state, 12), { cash: -coin, fun: Math.round((coin ? 13 : 9) * share), energy: 2 }), 'music');
}

// --- The children's park ---

export function swung(state: SimState, centimetres: number): { state: SimState; best: boolean } {
  const share = worth(state, 'swing');
  const { jump } = treatsOf(state).park;
  const best = centimetres > jump;
  const next = markDone(applyEffects(advanceMinutes(state, 8), { fun: Math.round((best ? 13 : 9) * share), energy: -2, xp: { fitness: Math.round(4 * share) } }), 'swing');
  return { state: best ? patchCorner(next, 'park', { jump: centimetres }) : next, best };
}

export const seesawed = (state: SimState): SimState => markDone(applyEffects(advanceMinutes(state, 6), { fun: Math.round(8 * worth(state, 'seesaw')) }), 'seesaw');

export function kicked(state: SimState): SimState {
  const next = patchCorner(state, 'park', { balls: treatsOf(state).park.balls + 1 });
  return markDone(applyEffects(next, { fun: Math.round(5 * worth(state, 'ball')) }), 'ball');
}

/** Three choices make a story, and children remember which ones they have heard. */
export function told(state: SimState, story: string): { state: SimState; fresh: boolean } {
  const { stories } = treatsOf(state).park;
  const fresh = !stories.includes(story);
  const share = worth(state, 'story') * (fresh ? 1 : 0.4);
  const next = markDone(applyEffects(advanceMinutes(state, 12), { fun: Math.round(11 * share), xp: { charm: Math.round(14 * share) } }), 'story');
  return { state: fresh ? patchCorner(next, 'park', { stories: [...stories, story] }) : next, fresh };
}
