import { festivalOn } from '../../calendar.ts';
import { isSunday } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';
import { befriend, friendOf, hearts, message, patchSocial, setFriend, FRIENDS, type FriendId } from '../social.ts';
import { FRIEND_IDS, isFamily, PEOPLE } from './index.ts';
import { SPOTS, type SpotId } from './spots.ts';
import { remember } from './talk.ts';
import type { Reply, Scene, Step } from './types.ts';
import { atWork, counterOf, whereIs, type Inside, type Where } from './whereabouts.ts';

const SCENE = 70;
const LIKING = [2, 8, 14] as const;
const WEEK = 7;
/** Shops, building sites and gardeners sleep too, so that errands and searches wait for them. */
const DAYTIME = [7, 22] as const;
/** Invitations come while people are up. */
const POST = { from: 7.5 * 60, to: 22 * 60 } as const;

// --- Which scene, and how far ---

/** The next scene of somebody's story, when they know him well enough for it. One a day is plenty. */
function due(state: SimState, id: FriendId): Scene | null {
  const { scenes, scenedOn, met } = friendOf(state, id);
  const scene = PEOPLE[id].story[scenes];
  return scene && met && hearts(state, id) >= scene.hearts && scenedOn < state.day ? scene : null;
}

/** The scene they are in the middle of. */
export function sceneOf(state: SimState, id: FriendId): Scene | null {
  const { scenes, invited } = friendOf(state, id);
  return invited > scenes ? PEOPLE[id].story[scenes] ?? null : null;
}

export const stepOf = (state: SimState, id: FriendId): Step | null => sceneOf(state, id)?.steps[friendOf(state, id).step] ?? null;

/** Sends the invitation to every scene that has come due. */
export function invite(state: SimState): { state: SimState; from: FriendId[] } {
  if (state.minuteOfDay < POST.from || state.minuteOfDay > POST.to) return { state, from: [] };
  const from = FRIEND_IDS.filter(id => due(state, id) && !sceneOf(state, id));
  const next = from.reduce((now, id) => {
    const asked = setFriend(message(now, FRIENDS[id], due(now, id)!.invite), id, { invited: friendOf(now, id).scenes + 1 });
    return asked.life.social.followed ? asked : patchSocial(asked, { followed: id });
  }, state);
  return { state: next, from };
}

/** Everybody whose story is waiting for him. */
export const waiting = (state: SimState): FriendId[] => FRIEND_IDS.filter(id => sceneOf(state, id));

// --- When and where ---

/** Where they stand for a step, or where he has to go for it. */
export function meetingAt(state: SimState, id: FriendId): SpotId | undefined {
  const step = stepOf(state, id);
  if (!step) return undefined;
  if (step.do !== 'along') return step.at;
  const before = sceneOf(state, id)!.steps[friendOf(state, id).step - 1];
  return step.from ?? before?.at ?? step.at;
}

const PITCH: readonly (SpotId | undefined)[] = ['field', 'boundary'];

/** Whether somebody has to be there for this step, and is not free to be. */
function busy(state: SimState, id: FriendId, { do: kind, on }: Step): boolean {
  if (kind === 'errand' || kind === 'search' || kind === 'phone') return false;
  const usual = whereIs(id, state);
  if (!('inside' in usual)) return false;
  const at = meetingAt(state, id);
  return usual.inside === 'work' || (usual.inside === 'cricket' && !PITCH.includes(at)) || (usual.inside === 'counter' && at !== counterOf(id) && !on);
}

/** On Sisters’ Day she is standing next to him, and does not have to write. */
const visiting = ({ day }: SimState, id: FriendId): boolean => id === 'guddi' && festivalOn(day)?.id === 'rakhi';

export function openNow(state: SimState, id: FriendId): boolean {
  const step = stepOf(state, id);
  if (!step || visiting(state, id)) return false;
  const [from, to] = step.hours ?? (step.do === 'errand' || step.do === 'search' ? DAYTIME : [0, 24]);
  if (state.minuteOfDay < from * 60 || state.minuteOfDay >= to * 60) return false;
  return (!step.on || (step.on === 'sunday') === isSunday(state.day)) && !busy(state, id, step);
}

const clock = (minute: number): string => {
  const [h, m] = [Math.floor(minute / 60), minute % 60];
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`;
};

/** When a step can be done next, for the objectives. Empty when that is now. */
export function opensWhen(state: SimState, id: FriendId): string {
  if (!stepOf(state, id) || openNow(state, id)) return '';
  for (let day = state.day; day <= state.day + WEEK; day++) {
    for (let minute = day === state.day ? Math.ceil(state.minuteOfDay / 30) * 30 : 0; minute < 1440; minute += 30) {
      if (!openNow({ ...state, day, minuteOfDay: minute }, id)) continue;
      const when = day === state.day ? 'Today' : day === state.day + 1 ? 'Tomorrow' : isSunday(day) ? 'Sunday' : 'In a few days';
      return `${when} from ${clock(minute)}`;
    }
  }
  return '';
}

/** Where somebody is, with their own story or a friend's getting them out of the house. */
export function postOf(state: SimState, id: FriendId): Where {
  const usual = whereIs(id, state);
  if (isFamily(id)) return usual;
  const at = calledTo(state, id);
  if (!at) return usual;
  // Whoever is there already does not need to be there twice.
  const there = 'inside' in usual && ({ cricket: true, counter: at === counterOf(id), round: at === 'market' } as Partial<Record<Inside, boolean>>)[usual.inside];
  if (there) return usual;
  return { at };
}

function calledTo(state: SimState, id: FriendId): SpotId | undefined {
  const own = stepOf(state, id);
  if (own && own.do !== 'errand' && own.do !== 'search' && openNow(state, id)) return meetingAt(state, id);
  const host = FRIEND_IDS.find(other => stepOf(state, other)?.with?.includes(id) && openNow(state, other));
  return host && !atWork(id, state) ? stepOf(state, host)!.at : undefined;
}

export const spotOfStep = (state: SimState, id: FriendId): { x: number; y: number } | undefined => {
  const at = stepOf(state, id)?.do === 'search' ? searching(state, id)?.at : meetingAt(state, id);
  return at && SPOTS[at];
};

// --- What happens ---

const searchKey = (id: FriendId): string => `search.${id}`;

/** The next place to look, in a step that is a search. */
export function searching(state: SimState, id: FriendId): { at: SpotId; line: string; last: boolean } | null {
  const step = stepOf(state, id);
  if (step?.do !== 'search') return null;
  const done = state.life.social.chosen[searchKey(id)] ?? 0;
  const place = step.places[Math.min(done, step.places.length - 1)];
  return { ...place, last: done >= step.places.length - 1 };
}

export const looked = (state: SimState, id: FriendId): SimState => remember(state, searchKey(id), (state.life.social.chosen[searchKey(id)] ?? 0) + 1);

/** An answer in the middle of a scene. Whoever leaves in the middle and tells it again is not liked twice for it. */
export function replied(state: SimState, id: FriendId, question: number, answer: number, [, , liking]: Reply): SimState {
  const { scenes, step } = friendOf(state, id);
  const key = `${id}#${scenes + 1}.${step}.${question}`;
  const known = remember(state, key, answer);
  return key in state.life.social.chosen ? known : befriend(known, id, LIKING[liking]);
}

/** One step done: pays for it, and ends the scene after the last one. */
export function finishStep(state: SimState, id: FriendId): SimState {
  const [scene, step] = [sceneOf(state, id), stepOf(state, id)];
  if (!scene || !step) return state;
  const price = step.do === 'errand' ? step.price ?? 0 : 0;
  const { [searchKey(id)]: _, ...chosen } = state.life.social.chosen;
  const paid = applyEffects(applyEffects(patchSocial(state, { chosen }), { cash: -price }), step.gives ?? {});
  const { step: at, scenes } = friendOf(paid, id);
  if (at + 1 < scene.steps.length) return setFriend(paid, id, { step: at + 1 });
  const ended = setFriend(paid, id, { step: 0, scenes: scenes + 1, scenedOn: state.day, talkedOn: state.day });
  const told = applyEffects(befriend(ended, id, SCENE), { ...scene.gives, stats: { storyScenes: 1, ...scene.gives?.stats } });
  return patchSocial(told, { followed: waiting(told)[0] ?? null });
}

export const storyOver = (state: SimState, id: FriendId): boolean => friendOf(state, id).scenes >= PEOPLE[id].story.length;
