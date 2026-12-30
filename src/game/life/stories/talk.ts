import { dayOfYear, festivalOn } from '../../calendar.ts';
import type { SimState } from '../../types.ts';
import { dayRoll, skyAt, temperatureAt } from '../../weather.ts';
import { applyEffects } from '../effects.ts';
import { dressedUp } from '../enclave/wardrobe.ts';
import { moodOf, tired } from '../needs.ts';
import { befriend, friendOf, patchSocial, setFriend, type FriendId } from '../social.ts';
import { PEOPLE } from './index.ts';
import type { NoticeId, Now, Reply, Talk } from './types.ts';

/** What an answer is worth, by how much they like it. */
const LIKING = [8, 20, 34] as const;
/** Nobody forgets who said hello first. */
const FIRST = 50;
const COLD = 13;
const HOT = 39;
const SMELLS = 40 * 60;

export function nowOf(state: SimState): Now {
  const { day, minuteOfDay, life: { social } } = state;
  return {
    state, hour: minuteOfDay / 60, sky: skyAt(day, minuteOfDay), cold: temperatureAt(day, minuteOfDay) < COLD,
    chose: key => social.chosen[key], told: (id, scenes) => friendOf(state, id).scenes >= scenes,
  };
}

export const isBirthday = (id: FriendId, day: number): boolean => PEOPLE[id].birthday === dayOfYear(day);
const unwashed = ({ day, minuteOfDay, hygiene }: SimState): boolean => day * 1440 + minuteOfDay > hygiene.cleanUntil + SMELLS;

/** What anybody would notice about him or the day, the most striking first. */
const SEEN: Record<NoticeId, (now: Now, id: FriendId) => boolean> = {
  birthday: ({ state }, id) => isBirthday(id, state.day),
  festival: ({ state }) => !!festivalOn(state.day),
  leg: ({ state }) => state.brokenLeg,
  sick: ({ state }) => state.health < 30,
  dirty: ({ state }) => unwashed(state) && state.day > 2,
  late: ({ hour }) => hour >= 23 || hour < 4,
  early: ({ hour }) => hour >= 5 && hour < 7.5,
  dog: ({ state }) => !!state.life.social.petName && !state.life.social.dog.staying,
  broke: ({ state }) => state.balanceInr < 300,
  rain: ({ sky }) => sky.rain > 0.12,
  fog: ({ sky }) => sky.fog > 0.4,
  tired: ({ state }) => tired(state),
  kurta: ({ state }) => state.outfit === 'kurta',
  formal: ({ state }) => dressedUp(state),
  happy: ({ state }) => moodOf(state) === 'happy',
  heat: ({ state }) => temperatureAt(state.day, state.minuteOfDay) > HOT,
  cold: ({ cold }) => cold,
};
/** Some things are worth a word every time, and the rest only now and then. */
const ALWAYS: readonly NoticeId[] = ['birthday', 'festival', 'leg', 'sick'];
const REMARKS = 0.55;

/** A word about him or the day before the conversation begins, or null. */
export function noticeFor(state: SimState, id: FriendId): string | null {
  const now = nowOf(state);
  const { notices } = PEOPLE[id];
  const seen = (Object.keys(SEEN) as NoticeId[]).filter(what => notices[what] && SEEN[what](now, id));
  const sure = seen.find(what => ALWAYS.includes(what));
  if (sure) return notices[sure]!;
  if (!seen.length || dayRoll(state.day, 500 + PEOPLE[id].birthday) > REMARKS) return null;
  return notices[seen[Math.floor(dayRoll(state.day, 600 + PEOPLE[id].birthday) * seen.length)]]!;
}

/** Some of them have learned what he is called. */
export const byName = ({ life: { body } }: SimState, text: string): string => text.replaceAll('[your name]', body.name);

export interface Conversation { key: string; say: string; replies: readonly Reply[] }

const keyOf = (id: FriendId, talk: string): string => `${id}.${talk}`;

/** The first one they have not had yet, and what only fits today before what fits every day. After the last one they begin again. */
function choose(state: SimState, id: FriendId): Talk {
  const now = nowOf(state);
  const { heard } = friendOf(state, id);
  const fitting = PEOPLE[id].talks.filter(({ when }) => !when || when(now));
  const fresh = fitting.filter(talk => !heard.includes(talk.id));
  return fresh.find(({ when }) => when) ?? fresh[0] ?? fitting[Math.floor(dayRoll(state.day, 700 + PEOPLE[id].birthday) * fitting.length)];
}

/** What they talk about today, or null when they already have. */
export function nextTalk(state: SimState, id: FriendId): Conversation | null {
  const { met, talkedOn } = friendOf(state, id);
  if (!met) return { key: keyOf(id, 'hello'), say: PEOPLE[id].hello.ask, replies: PEOPLE[id].hello.replies };
  if (talkedOn === state.day) return null;
  const { id: talk, say, replies } = choose(state, id);
  return { key: keyOf(id, talk), say, replies: replies.map(([label, answer, liking]) => [label, byName(state, answer), liking]) };
}

export const remember = (state: SimState, key: string, answer: number): SimState => patchSocial(state, { chosen: { ...state.life.social.chosen, [key]: answer } });

/** Raghu does not offer the first cup and then keep it. */
const poured = (state: SimState, id: FriendId, { key }: Conversation, answer: number): SimState =>
  key === keyOf(id, 'hello') && id === 'chai_tapri' && answer === 0 ? applyEffects(state, { energy: 5, stats: { chaiDrunk: 1 } }) : state;

/** Everything an answer changes. Only the first conversation of the day counts. */
export function answered(state: SimState, id: FriendId, talk: Conversation, answer: number): SimState {
  const { key, replies } = talk;
  const { met, talkedOn, heard } = friendOf(state, id);
  if (met && talkedOn === state.day) return state;
  const topic = key.slice(id.length + 1);
  const known = setFriend(remember(state, key, answer), id, { met: true, talkedOn: state.day, heard: heard.includes(topic) || !met ? heard : [...heard, topic] });
  return befriend(applyEffects(poured(known, id, talk, answer), { fun: 3, stats: { chats: 1 }, xp: { charm: 4 } }), id, LIKING[replies[answer][2]] + (met ? 0 : FIRST));
}

export const idleLine = (id: FriendId, turn: number): string => PEOPLE[id].idle[turn % PEOPLE[id].idle.length];
