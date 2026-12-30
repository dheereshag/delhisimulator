import { absoluteMinute, isWorkTime } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { dayRoll } from '../weather.ts';
import { applyEffects } from './effects.ts';
import { patchLife } from './index.ts';
import { befriend } from './social.ts';
import { CALLERS, type CallerId } from './missions/callers.ts';
import { isMission, MISSION_IDS, planOf, type MissionId } from './missions/catalogue.ts';
import { skySuits } from './missions/rules.ts';
import type { Missions, Place, Result } from './missions/state.ts';
import { keepPromise, promise, reckoningDue } from './pressure.ts';
import { earn, respectIn } from './respect.ts';

/**
 * People who ring, and what comes of it.
 *
 *   missionsDone(state)          how many are behind him
 *   offerMission(state, 'form')  somebody rings about this one next, whatever the day; the story uses it
 *   onMission(state)             the one he is in the middle of, or null
 */
export { initialMissions, missionsSchema, type Missions, type Result } from './missions/state.ts';
export { CALLERS, CALLER_IDS, type CallerId } from './missions/callers.ts';
export { isMission, MISSIONS, MISSION_IDS, planOf, type MissionId, type Plan } from './missions/catalogue.ts';
export { ARC_IDS, ARCS, arcOf, endingOf, type ArcId } from './missions/arcs.ts';

/** Minutes between two calls, how many offers wait at once, and hours in which one may ring. */
const PAUSE = 240;
const LIVE = 2;
const PETROL = 40;
/** Hours that they go on waiting for him after the last one in which they would have rung. */
const LINGER = 3;
const SHARES: Record<Result, number> = { clean: 1, crooked: 0.6, cooked: 0 };
const LIKED: Record<Result, number> = { clean: 20, crooked: 12, cooked: -5 };
const RESPECT: Record<Result, number> = { clean: 9, crooked: 5, cooked: -5 };

export const missionsOf = ({ life: { missions } }: SimState): Missions => missions;
const patch = (state: SimState, change: Partial<Missions>): SimState => patchLife(state, 'missions', change);

export const onMission = (state: SimState): MissionId | null => {
  const id = missionsOf(state).active?.id;
  return id && isMission(id) ? id : null;
};
export const isDone = (state: SimState, id: string): boolean => Object.hasOwn(missionsOf(state).done, id);
export const missionsDone = (state: SimState): number => Object.keys(missionsOf(state).done).filter(isMission).length;
export const choiceIn = (state: SimState, id: MissionId): string | null => missionsOf(state).done[id]?.choice ?? null;
export const standingWith = (state: SimState, caller: CallerId): number => missionsOf(state).standing[caller] ?? 0;
/** What a caller thinks of him, moved a little by something that was not a mission. */
export const likedBy = (state: SimState, caller: CallerId, points: number): SimState =>
  patch(state, { standing: { ...missionsOf(state).standing, [caller]: Math.max(0, Math.min(100, standingWith(state, caller) + points)) } });
export const offersOf = (state: SimState): MissionId[] => missionsOf(state).offers.map(({ id }) => id).filter(isMission);
export const shelved = (state: SimState): MissionId[] => Object.keys(missionsOf(state).shelf).filter(isMission);

// --- Who rings, and when ---

/** Whether this one could be rung about today at all. */
export function possible(state: SimState, id: MissionId): boolean {
  const { from, respect, after = [], hours, sky } = planOf(id);
  const { offers, shelf, rests, active } = missionsOf(state);
  if (isDone(state, id) || active?.id === id || shelf[id] || offers.some(one => one.id === id)) return false;
  if (state.day < Math.max(from, rests[id] ?? 0) || (respect && respectIn(state, respect[0]) < respect[1])) return false;
  const hour = state.minuteOfDay / 60;
  return after.every(one => isDone(state, one)) && hour >= hours[0] && hour < hours[1] && skySuits(state, sky);
}

/** The hour at which they will be there for him, or null when they are there now. A whole city does not stay up for one errand. */
export function thereFrom({ minuteOfDay }: SimState, id: MissionId): number | null {
  const [from, to] = planOf(id).hours;
  const hour = minuteOfDay / 60;
  const there = hour >= from ? hour < to + LINGER : hour + 24 < to + LINGER;
  return there ? null : from;
}

const busy = (state: SimState): boolean => state.phase !== 'exploring' || !!state.incident || !!missionsOf(state).active || state.life.gig.bag.length > 0 || (isWorkTime(state) && state.zone === 'office') || reckoningDue(state);

/** Whoever has something and has waited longest. Those who come next in a story of their own go first. */
export function nextCall(state: SimState): MissionId | null {
  const { offers, calledAt } = missionsOf(state);
  if (busy(state) || offers.length >= LIVE || absoluteMinute(state) - calledAt < PAUSE) return null;
  const weigh = (id: MissionId): number => planOf(id).from - (planOf(id).after ? 6 : 0) - (planOf(id).sky ? 12 : 0) + 3 * dayRoll(state.day, 1400 + MISSION_IDS.indexOf(id));
  return MISSION_IDS.filter(id => possible(state, id)).sort((a, b) => weigh(a) - weigh(b))[0] ?? null;
}

/** Puts one on his telephone. The story may do this on any day, for any of them. */
export function offerMission(state: SimState, id: MissionId): SimState {
  const { offers, shelf, active } = missionsOf(state);
  if (isDone(state, id) || active?.id === id || shelf[id] || offers.some(one => one.id === id)) return state;
  const at = absoluteMinute(state);
  return patch(state, { offers: [...offers, { id, at, missed: false }].slice(-LIVE - 1), calledAt: at });
}

export const missedCall = (state: SimState, id: MissionId): SimState =>
  patch(state, { offers: missionsOf(state).offers.map(one => one.id === id ? { ...one, missed: true } : one) });

// --- Saying yes, not now, and never mind ---

/** Takes one up where he left it. Whatever else he was doing goes on the shelf as it is. */
export function take(state: SimState, id: MissionId): SimState {
  if (isDone(state, id) || onMission(state) === id) return state;
  const free = putDown(state);
  const { shelf, offers } = missionsOf(free);
  const { [id]: kept, ...others } = shelf;
  return patch(free, { active: { ...(kept ?? { beat: 0, memo: {} }), id }, shelf: others, offers: offers.filter(one => one.id !== id) });
}

/** Nothing is lost by it. That is the point of it. */
export function putDown(state: SimState): SimState {
  const { active, shelf } = missionsOf(state);
  if (!active) return state;
  const { id, ...place } = active;
  return patch(state, { active: null, shelf: { ...shelf, [id]: place } });
}

// --- In the middle of it ---

const change = (state: SimState, by: (place: Place) => Partial<Place>): SimState => {
  const { active } = missionsOf(state);
  return active ? patch(state, { active: { ...active, ...by(active) } }) : state;
};
export const toBeat = (state: SimState, beat: number): SimState => change(state, () => ({ beat }));
export const remember = (state: SimState, key: string, value: number): SimState => change(state, ({ memo }) => ({ memo: { ...memo, [key]: value } }));

// --- Coming out of it ---

export interface Settlement { state: SimState; pay: number; result: Result }

/** Pays, tells the district, and if it went wrong, leaves it for tomorrow with a slip in the file. */
export function finish(state: SimState, result: Result, choice = 'any'): Settlement {
  const id = onMission(state);
  if (!id) return { state, pay: 0, result };
  const plan = planOf(id);
  const pay = result === 'cooked' ? PETROL : Math.round(plan.pay * SHARES[result] / 10) * 10;
  const { done, rests, run } = missionsOf(state);
  const next = patch(likedBy(state, plan.caller, LIKED[result]), {
    active: null, run: result === 'clean' ? Math.max(0, run) + 1 : Math.min(0, run) - 1,
    done: result === 'cooked' ? done : { ...done, [id]: { result, day: state.day, choice } },
    rests: result === 'cooked' ? { ...rests, [id]: state.day + 1 } : rests,
  });
  const paid = applyEffects(earn(next, plan.district, RESPECT[result]), { cash: pay, fun: result === 'cooked' ? 0 : 6 });
  const known = CALLERS[plan.caller];
  const friend = 'friend' in known ? befriend(paid, known.friend, LIKED[result]) : paid;
  const owed = result === 'cooked' ? promise(friend, id, known.name, `what you promised, “${plan.title}”`) : keepPromise(friend, id);
  return { state: owed, pay, result };
}

// --- Days later ---

export const echoes = (state: SimState): MissionId[] => {
  const { done, echoed } = missionsOf(state);
  return MISSION_IDS.filter(id => done[id] && !echoed.includes(id) && state.day - done[id].day >= planOf(id).echo.after);
};

/** What is said, by what he did. */
export function echoLine(state: SimState, id: MissionId): string {
  const { lines } = planOf(id).echo;
  return lines[choiceIn(state, id) ?? 'any'] ?? lines.any ?? Object.values(lines)[0];
}

export function hearEcho(state: SimState, id: MissionId): SimState {
  if (!echoes(state).includes(id)) return state;
  const { echo: { cash = 0, respect = 0 }, district } = planOf(id);
  return earn(applyEffects(patch(state, { echoed: [...missionsOf(state).echoed, id] }), { cash, fun: 5 }), district, respect);
}

/** After two that went wrong everything waits a little longer for him, and after three clean ones a little less. */
export function leeway(state: SimState): number {
  const { run } = missionsOf(state);
  return run <= -2 ? 1.15 : run >= 3 ? 0.9 : 1;
}
