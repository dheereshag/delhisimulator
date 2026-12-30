import type { SimState } from '../../types.ts';
import { exercise, type Training } from '../body.ts';
import { applyEffects } from '../effects.ts';
import type { GymRecord, HouseId } from '../gym.ts';
import { effort } from '../needs.ts';
import { mastery } from '../skills.ts';
import { HOUSES } from './houses.ts';
import { patchGym } from './membership.ts';

export const STATION_IDS = ['bench', 'squat', 'deadlift', 'cable', 'row', 'treadmill', 'cycle', 'rope', 'battle', 'plank'] as const;
export type StationId = typeof STATION_IDS[number];
export type Group = 'push' | 'pull' | 'legs' | 'wind' | 'middle';

export interface Station {
  name: string;
  group: Group;
  kind: Training;
  /** What he can choose from, and what the number means. */
  loads: readonly number[];
  unit: (load: number) => string;
  /** The most he could manage with this much muscle or stamina, both 0 to 100. */
  limit: (muscle: number, stamina: number) => number;
  /** What is counted, for the record board. */
  count: (reps: number) => string;
}

const kg = (load: number): string => `${load} kg`;
const reps = (n: number): string => `${n} times`;

export const STATIONS: Record<StationId, Station> = {
  bench: { name: 'Bench press', group: 'push', kind: 'lift', loads: [20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120], unit: kg, limit: m => 32 + 0.95 * m, count: reps },
  squat: { name: 'Squat', group: 'legs', kind: 'lift', loads: [20, 40, 50, 60, 70, 80, 90, 100, 120, 140, 160], unit: kg, limit: m => 42 + 1.3 * m, count: reps },
  deadlift: { name: 'Deadlift', group: 'pull', kind: 'lift', loads: [40, 60, 70, 80, 90, 100, 120, 140, 160, 180, 200], unit: kg, limit: m => 52 + 1.55 * m, count: reps },
  cable: { name: 'Cable pulldown', group: 'pull', kind: 'lift', loads: [15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80], unit: kg, limit: m => 26 + 0.6 * m, count: reps },
  row: { name: 'Rowing machine', group: 'pull', kind: 'cardio', loads: [2, 3, 4, 5, 6, 7, 8, 9, 10], unit: n => `Damper ${n}`, limit: (_, s) => 2.6 + 0.075 * s, count: n => `${n} strokes` },
  treadmill: { name: 'Treadmill', group: 'wind', kind: 'cardio', loads: [7, 8, 9, 10, 11, 12, 13, 14, 15, 16], unit: n => `${n} km/h`, limit: (_, s) => 7.6 + 0.085 * s, count: n => `${n} strides` },
  cycle: { name: 'Bicycle', group: 'legs', kind: 'cardio', loads: [1, 2, 3, 4, 5, 6], unit: n => ['', 'Flat road', 'Flyover', 'The Ridge', 'Foothills', 'Hill station', 'The pass'][n], limit: (m, s) => 1.6 + 0.012 * m + 0.035 * s, count: n => `${n} hills` },
  rope: { name: 'Skipping rope', group: 'wind', kind: 'cardio', loads: [1, 2, 3, 4, 5], unit: n => ['', 'Slow', 'Steady', 'Quick', 'Fast', 'Boxer'][n], limit: (_, s) => 1.5 + 0.033 * s, count: n => `${n} skips` },
  battle: { name: 'Battle ropes', group: 'push', kind: 'cardio', loads: [25, 32, 38, 44, 50], unit: n => `${n} mm rope`, limit: (m, s) => 24 + 0.14 * m + 0.14 * s, count: n => `${n} bells` },
  plank: { name: 'Plank', group: 'middle', kind: 'lift', loads: [30, 45, 60, 75, 90, 120], unit: n => `${n} seconds`, limit: (m, s) => 24 + 0.35 * m + 0.45 * s, count: n => `${n} seconds` },
};

export const strainOf = (state: SimState, station: StationId, load: number): number => {
  const { muscle, stamina, sore } = state.life.body;
  return load / (STATIONS[station].limit(muscle, stamina) * (sore > 70 ? 0.85 : 1));
};

/** How many times he should manage it. A weight he can lift ten times is not an insult. */
export const repsFor = (strain: number): number => strain <= 0.6 ? 8 : strain <= 0.8 ? 7 : strain <= 0.95 ? 5 : strain <= 1.08 ? 4 : 2;

/** Something sensible to begin with: a little under two thirds of what he could do. */
export function firstLoad(state: SimState, station: StationId): number {
  const { loads } = STATIONS[station];
  const known = state.life.gym.loads[station];
  if (known && loads.includes(known)) return known;
  return [...loads].reverse().find(load => strainOf(state, station, load) <= 0.68) ?? loads[0];
}

// --- Days ---

/** Days in a row before today that he trained. */
export function streak({ day, life: { gym } }: SimState): number {
  let days = 0;
  while (gym.days.includes(day - 1 - days)) days++;
  return days;
}

export const FIFTH_DAY = 4;
/** On the fifth day running, somebody takes his bag. */
export const sentHome = (state: SimState): boolean => streak(state) >= FIFTH_DAY;

/** Yesterday off after a day on is part of the training, and is paid for like the rest of it. */
export const rested = ({ day, life: { gym } }: SimState): boolean => !gym.days.includes(day - 1) && gym.days.some(d => d >= day - 3 && d < day - 1);

export const setsToday = ({ day, life: { gym } }: SimState): readonly string[] => gym.today.day === day ? gym.today.sets : [];
export const coached = ({ day, life: { gym } }: SimState): boolean => gym.today.day === day && gym.today.coach;

export function hireCoach(state: SimState, house: HouseId): SimState {
  const price = HOUSES[house].coach;
  if (state.balanceInr < price || coached(state)) return state;
  return patchGym(applyEffects(state, { cash: -price }), { today: { day: state.day, sets: [...setsToday(state)], coach: true } });
}

// --- The plan ---

export const SPLIT = ['push', 'pull', 'legs', 'rest'] as const;
export type SplitDay = typeof SPLIT[number];
export const SPLIT_TASKS: Record<SplitDay, string> = {
  push: 'Bench press, battle ropes', pull: 'Deadlift, cable, rowing', legs: 'Squat, bicycle', rest: 'Nothing, on purpose',
};

export const planDay = ({ life: { gym: { plan } } }: SimState): SplitDay | null => plan.on ? SPLIT[plan.step] : null;
/** Running, skipping and planks fit on every day that is not for resting. */
export const onPlan = (state: SimState, station: StationId): boolean => {
  const [today, { group }] = [planDay(state), STATIONS[station]];
  return !!today && today !== 'rest' && (group === today || group === 'wind' || group === 'middle');
};

export function startPlan(state: SimState, on = true): SimState {
  return patchGym(state, { plan: { ...state.life.gym.plan, on, step: 0 } });
}

/** One main exercise of the day moves the plan on at midnight, and so does a rest day spent resting. */
export function turnPlan(state: SimState, yesterday: { trained: boolean; sets: readonly string[] }): SimState {
  const { plan } = state.life.gym;
  const due = planDay(state);
  if (!due) return state;
  const done = due === 'rest' ? !yesterday.trained : yesterday.sets.some(id => STATIONS[id as StationId]?.group === due);
  if (!done) return state;
  const step = (plan.step + 1) % SPLIT.length;
  return patchGym(state, { plan: { ...plan, step, rounds: plan.rounds + Number(step === 0) } });
}

// --- One set ---

export const SESSION = 3;
export const COST = { minutes: 15, energy: 6, xp: 8 } as const;
export const CLEAN = 0.72;

export interface SetDone {
  house: HouseId;
  station: StationId;
  load: number;
  /** 0 to 1: how it was done, and how much of it. */
  form: number;
  share: number;
  reps: number;
  /** Somebody else's hands were on the bar. */
  spotted?: boolean;
}

export interface Report { worth: number; record: boolean; clean: boolean; ache: boolean; extra: boolean; planned: boolean; rested: boolean }

/** Good form with an empty bar beats bad form with a full one. */
export const valueOf = (form: number, share: number, strain: number): number => share * form ** 1.5 * (0.68 + 0.32 * Math.min(1.05, strain));

const better = (now: GymRecord, before?: GymRecord): boolean => !before || now.load > before.load || (now.load === before.load && now.reps > before.reps);

export function train(state: SimState, { house, station, load, form, share, reps: done, spotted = false }: SetDone): { state: SimState; report: Report } {
  const { kind } = STATIONS[station];
  const { gym } = state.life;
  const strain = strainOf(state, station, load);
  const sets = [...setsToday(state), station];
  const report: Report = {
    worth: 0, record: false, clean: form >= CLEAN && share >= 1, ache: form < 0.45 && strain > 0.7,
    extra: sets.length > SESSION, planned: onPlan(state, station), rested: rested(state),
  };
  const bonus = HOUSES[house].gain * (report.planned ? 1.05 : 1) * (report.rested ? 1.1 : 1) * (coached(state) ? 1.1 : 1);
  report.worth = valueOf(form, share, strain) * bonus * (report.extra ? 0.25 : 1);
  const mark = { load, reps: done, day: state.day };
  report.record = report.clean && !spotted && better(mark, gym.records[station]);
  let next = exercise(state, kind, 0.34 * report.worth);
  next = applyEffects(next, { energy: -effort(state, COST.energy), xp: { fitness: Math.round(COST.xp * report.worth) }, fun: report.record ? 6 : 2, stats: { gymReps: done } });
  next = patchGym(next, {
    today: { day: state.day, sets, coach: coached(state) }, days: [...gym.days.filter(day => day !== state.day), state.day].slice(-14), lastVisit: state.day,
    records: report.record ? { ...gym.records, [station]: mark } : gym.records,
    loads: { ...gym.loads, [station]: load }, clean: { ...gym.clean, [station]: (gym.clean[station] ?? 0) + Number(report.clean) },
  });
  return { state: report.ache ? ache(next) : next, report };
}

/** A day of walking down stairs sideways. */
export function ache(state: SimState): SimState {
  const { body } = state.life;
  return { ...state, life: { ...state.life, body: { ...body, sore: Math.min(100, body.sore + 24) } } };
}

/** After three clean sets his body knows the way, and he can think about dinner. */
export const knows = (state: SimState, station: StationId): boolean => (state.life.gym.clean[station] ?? 0) >= 3;

export function usualSet(state: SimState, house: HouseId, station: StationId): SetDone {
  const load = firstLoad(state, station);
  return { house, station, load, form: 0.8, share: 0.95, reps: repsFor(strainOf(state, station, load)) };
}

export const tooTired = (state: SimState): boolean => state.life.needs.energy < 10;

/** How far he has come, from 0 to 1, for people who would like to see it on paper. */
export const progress = (state: SimState): number => Math.min(1, (state.life.body.muscle + state.life.body.stamina) / 160 * 0.7 + 0.3 * mastery(state, 'fitness'));
