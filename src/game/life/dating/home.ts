import type { SimState } from '../../types.ts';
import { advanceMinutes, isSunday } from '../../simulation.ts';
import { applyEffects } from '../effects.ts';
import { openNow } from '../stories/story.ts';
import { waitingFor } from './diary.ts';
import { verdicts } from './evening.ts';
import { feel } from './feelings.ts';
import { womanOf } from './people.ts';
import { line, lines, type ActId, type Script, type SetId } from './script.ts';
import { played, type Outcome } from './settle.ts';
import { weddingToday } from './wedding.ts';
import { bondOf, datingOf, patchDating, setBond, type WomanId } from './state.ts';
import type { SkillId } from '../skills.ts';

/** Friends from the office are on the street anyway, and are not drawn twice while one of them is waiting for him or at home. */
export const isFriend = (id: WomanId): id is 'priya' | 'kavya' => id === 'priya' || id === 'kavya';

/** Mornings, evenings, and Sundays, unless her work says otherwise, she is waiting for him somewhere, or a friend from the office has something to tell him outside. */
export function athome(state: SimState, id: WomanId): boolean {
  if (waitingFor(state) || weddingToday(state) || (isFriend(id) && openNow(state, id))) return false;
  const { busy } = womanOf(id);
  const hour = state.minuteOfDay / 60;
  const working = (isSunday(state.day) ? busy.sunday : busy.weekday).some(([from, to]) => hour >= from - 0.5 && hour < to + 0.5);
  return !working && (hour < 9 || hour >= 18 || isSunday(state.day));
}

interface Pastime { name: string; act: ActId | null; hint?: string; set: SetId; minutes: number; hp: number; fun: number; xp?: Partial<Record<SkillId, number>>; quiet: string; after: string }

/** What two people do at home when nobody is watching. It goes on after the wedding, which is rather the idea. */
export const PASTIMES = {
  cook: { name: 'Cook together', act: 'stoves', hint: 'One pan each. Yours are both of them', set: 'kitchen', minutes: 45, hp: 14, fun: 12, xp: { cooking: 10 }, quiet: 'The pan is empty. The spoon goes back in, to make sure.', after: '* You eat out of the pan. It saves washing a plate, and it was going to be your turn.' },
  dance: { name: 'Dance in the kitchen', act: 'dance', hint: 'The radio decides', set: 'kitchen', minutes: 25, hp: 0, fun: 18, xp: { fitness: 5 }, quiet: 'The song is over. You are both still standing there, in the light of the fridge.', after: '* Somebody knocks on the wall. In time.' },
  stones: { name: 'Walk to the pond', act: 'stones', hint: 'Loser makes the tea', set: 'garden', minutes: 60, hp: 4, fun: 14, quiet: 'The water needs a whole minute to forget the last stone.', after: '* You make the tea. It was close, she says. It was not close.' },
  sofa: { name: 'Do nothing, together', act: null, set: 'sofa', minutes: 40, hp: 6, fun: 14, quiet: 'The fan turns. Two people breathe at two different speeds, and then at one.', after: '* You have both read the same page twice. You have both noticed.' },
} as const satisfies Record<string, Pastime>;
export type PastimeId = keyof typeof PASTIMES;
export const PASTIME_IDS = Object.keys(PASTIMES) as PastimeId[];
const pastime = (id: PastimeId): Pastime => PASTIMES[id];

export const maySpend = (state: SimState): boolean => datingOf(state).homeOn !== state.day;

/** What she says when he comes into the kitchen, and something else once they have sat down. */
export const homeLine = (state: SimState, who: WomanId, seated = false): string => {
  const { home } = womanOf(who);
  return home[(state.day + (seated ? home.length >> 1 : 0)) % home.length];
};

export function atHome(state: SimState, who: WomanId, id: PastimeId): Script {
  const { name, act, hint, set, quiet, after } = pastime(id);
  return { title: name, place: set, parts: [
    { talk: lines([homeLine(state, who, true)]) },
    ...(act ? [{ act, hint, after: verdicts(womanOf(who), bondOf(state, who)) }] : []),
    { talk: [{ quiet: 6, text: quiet }, line(after)] },
  ] };
}

export function settleHome(state: SimState, who: WomanId, id: PastimeId, outcome: Outcome): SimState {
  const { minutes, hp, fun, xp } = pastime(id);
  const next = applyEffects(advanceMinutes(patchDating(state, { homeOn: state.day }), minutes), { hp, fun, xp });
  return setBond(feel(next, who, { ...played(outcome.act ?? 0.8), trust: 1 }), who, { datedOn: next.day });
}

const WASHING = 8;
/** Plates that are waiting for him: how many more times she has done it. */
export const hisTurn = (state: SimState): number => Math.max(0, datingOf(state).sinks.hers - datingOf(state).sinks.his);
export function washUp(state: SimState, who: WomanId): SimState {
  const { sinks } = datingOf(state);
  if (!hisTurn(state)) return state;
  const done = patchDating(advanceMinutes(state, WASHING), { sinks: { ...sinks, his: sinks.his + 1 } });
  return feel(done, who, bondOf(state, who).quarrel === 'turn' ? { trust: 3, comfort: 3 } : { comfort: 1, trust: 1 });
}
