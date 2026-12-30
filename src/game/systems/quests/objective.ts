import type { Tracked } from '../../bridge.ts';
import { following } from '../../life/chapters.ts';
import { onMission } from '../../life/missions.ts';
import { awaited } from '../../life/office/attendance.ts';
import { questsOf } from '../../life/quests.ts';
import { quiet } from '../../life/quests/arrivals.ts';
import { DESK, stepNow, whereabouts, type Moment, type Step } from '../../life/quests/firstDays.ts';
import { reached, wanted } from '../../life/quests/goal.ts';
import { stageAt } from '../../places.ts';
import type { SimState } from '../../types.ts';
import type { World } from '../world.ts';

const FIRST = 2;
const GOAL = 21;
/** The one he has chosen himself, on the page of his diary. */
const CHOSEN = 3;

export const momentOf = ({ state, player, scooter }: World): Moment =>
  ({ state, where: whereabouts(state, stageAt(player.x, player.y)), scooter: { x: scooter.x, y: scooter.y } });

function stepLine(step: Step, moment: Moment): Tracked {
  const { title, detail, icon, target, urgent } = step;
  return {
    title, icon, order: urgent ? 0 : FIRST, tone: 'gold',
    detail: typeof detail === 'function' ? detail(moment.state) : detail, target: typeof target === 'function' ? target(moment) : target,
  };
}

function goalLine(state: SimState): Tracked | null {
  const goal = following(state);
  if (!goal || reached(state, goal) || (goal.target === DESK && awaited(state))) return null;
  const { id, text, how, icon, hours: [from, to] = [0, 1440] } = goal;
  const target = state.minuteOfDay >= from && state.minuteOfDay < to ? goal.target : undefined;
  const of = wanted(goal);
  return { title: text, detail: how, icon, target, order: questsOf(state).pinned === id ? CHOSEN : GOAL, tone: 'gold', progress: of > 1 ? goal.have(state) / of : undefined };
}

/** Somebody is already waiting for him, and has a line of their own. */
const taken = (state: SimState): boolean => state.life.gig.bag.length > 0 || !!onMission(state);

/** One line of text at a time: a first step as long as there is one, and the chapter once he knows his way. */
export function objective(world: World): Tracked | null {
  const moment = momentOf(world);
  const { state } = moment;
  if (taken(state)) return null;
  const step = stepNow(moment);
  if (step) return step.silent ? null : stepLine(step, moment);
  return quiet(state) && !questsOf(state).alone ? null : goalLine(state);
}
