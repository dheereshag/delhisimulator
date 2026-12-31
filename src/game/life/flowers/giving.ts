import { changeNeeds } from '../needs.ts';
import { befriend, FRIENDS, type FriendId } from '../social.ts';
import { track } from '../stats.ts';
import { kindness } from '../lane.ts';
import { warm } from '../office/people.ts';
import { feel } from '../dating/feelings.ts';
import { bondOf, isWoman } from '../dating/state.ts';
import type { SimState } from '../../types.ts';
import { noteGiven, novelty, part, partWithAll, type Kind } from '../flowers.ts';
import { AGAIN, ANYBODY, BUNCH, ELDERS, QUARREL, TASTES, UNKNOWN_WOMAN } from './people.ts';

export type Circle = 'friend' | 'woman' | 'lane' | 'office' | 'enclave' | 'country' | 'elder';
export interface Person { circle: Circle; id: string }
export type Gift = Kind | 'bunch';

export interface Given { state: SimState; words: string; taken: boolean; loved: boolean }

/** What a flower is worth to a friendship, out of a hundred to a heart. */
const POINTS = { loved: 26, liked: 14, bunch: 34 } as const;
/** To somebody he is seeing. It says that he thought of her, and nothing else. */
const TO_HER = { loved: { comfort: 3, interest: 2 }, liked: { comfort: 1, interest: 1 }, bunch: { comfort: 3, interest: 1 } } as const;
type Taken = keyof typeof POINTS;

const turn = (list: readonly string[], state: SimState, id: string): string => list[(state.day + id.length) % list.length];

function takenAs({ id }: Person, gift: Gift): Taken {
  return gift === 'bunch' ? 'bunch' : TASTES[id]?.loves === gift ? 'loved' : 'liked';
}

function wordsOf(state: SimState, person: Person, gift: Gift): string {
  const taste = TASTES[person.id];
  if (person.circle === 'elder') return turn(ELDERS, state, person.id);
  if (taste?.refuses) return taste.thanks;
  if (novelty(state, person.id) < 0.5) return turn(AGAIN, state, person.id);
  if (gift === 'bunch') return turn(BUNCH, state, person.id);
  if (taste?.loves === gift && taste.love) return taste.love;
  return taste?.thanks ?? turn(ANYBODY, state, person.id);
}

/** What the friendship makes of it, in whatever each part of the city counts in. */
function warmed(state: SimState, { circle, id }: Person, as: Taken): SimState {
  const share = novelty(state, id);
  const points = Math.round(POINTS[as] * share);
  if (circle === 'friend') return befriend(state, id as FriendId, points);
  if (circle === 'office') return warm(state, id, points);
  if (circle === 'lane') return kindness(state, 'flower-' + id, as === 'liked' ? 1 : 2);
  if (circle !== 'woman' || !isWoman(id) || bondOf(state, id).stage === 'stranger') return state;
  const { comfort, interest } = TO_HER[as];
  const felt = feel(state, id, { comfort: comfort * share, interest: interest * share });
  return id in FRIENDS ? befriend(felt, id as FriendId, points) : felt;
}

/** Somebody who is angry, or who has never seen him before, is not to be had for a flower. */
function herWay(state: SimState, { circle, id }: Person): string | null {
  if (circle !== 'woman' || !isWoman(id)) return null;
  const { quarrel, stage } = bondOf(state, id);
  return quarrel ? QUARREL : stage === 'stranger' ? UNKNOWN_WOMAN : null;
}

export const refuses = (state: SimState, person: Person): boolean => !!TASTES[person.id]?.refuses || herWay(state, person) === QUARREL;

/** Once a day each. The flower changes hands, unless they would rather not. */
export function giveFlower(state: SimState, person: Person, gift: Gift): Given {
  const no = refuses(state, person);
  const words = herWay(state, person) ?? wordsOf(state, person, gift);
  if (no) return { state: noteGiven(state, person.id), words, taken: false, loved: false };
  const as = takenAs(person, gift);
  // Warmth first: how much it is worth depends on how often he has brought one before this.
  const noted = noteGiven(warmed(state, person, as), person.id);
  const handed = gift === 'bunch' ? partWithAll(noted) : part(noted, gift);
  return { state: track(changeNeeds(handed, { fun: as === 'liked' ? 3 : 5 }), 'gifts'), words, taken: true, loved: as !== 'liked' };
}

// --- At a shrine or a temple ---

/** Laid down, and not counted by anybody. */
export function offer(state: SimState, where: string, gift: Gift): SimState {
  const noted = noteGiven(state, where);
  return changeNeeds(gift === 'bunch' ? partWithAll(noted) : part(noted, gift), { fun: 3 });
}
