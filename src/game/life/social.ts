import * as z from 'zod';
import type { SimState } from '../types.ts';
import { mastery } from './skills.ts';
import { track } from './stats.ts';

/** Everyone who can become a friend, by the id their map object or target uses. */
export const FRIENDS = {
  aunty: 'Sushma aunty', chai_tapri: 'Raghu', general_store: 'Mr. Gupta', mobile_shop: 'Raju', uncle: 'Mishra uncle',
  priya: 'Priya', rohit: 'Rohit', neha: 'Neha', imran: 'Imran', kavya: 'Kavya', boss: 'Boss', mom: 'Mum', guddi: 'Guddi',
} as const;

export type FriendId = keyof typeof FRIENDS;
export const MAX_HEARTS = 10;
export const POINTS_PER_HEART = 100;

const friend = z.object({
  points: z.number().min(0).default(0),
  talkedOn: z.int().min(0).default(0),
  giftedOn: z.int().min(0).default(0),
  /** Story scenes already played. */
  scenes: z.int().min(0).default(0),
  /** How far he is in the scene they are in the middle of, and the day the last one ended. */
  step: z.int().min(0).default(0),
  scenedOn: z.int().min(0).default(0),
  /** The scene they have asked him to come to: its number, counted from 1. */
  invited: z.int().min(0).default(0),
  met: z.boolean().default(false),
  /** Conversations they have had. */
  heard: z.array(z.string()).default([]),
  /** Favours, by how many hearts they take, and the day he last asked for each. */
  asked: z.record(z.string(), z.int().min(0)).default({}),
});

const dog = z.object({
  /** Days on which he was given something and did not run away. */
  trust: z.int().min(0).default(0),
  fedOn: z.int().min(0).default(0),
  foundOn: z.int().min(0).default(0),
  /** Things he has brought, by id. */
  found: z.array(z.string()).default([]),
  staying: z.boolean().default(false),
});

export const socialSchema = z.object({
  friends: z.record(z.string(), friend).default({}),
  partner: z.string().nullable().default(null),
  petName: z.string().nullable().default(null),
  gifts: z.record(z.string(), z.int().min(0)).default({}),
  messages: z.array(z.object({ from: z.string(), text: z.string(), day: z.int(), read: z.boolean() })).default([]),
  /** What he answered, by conversation or scene. */
  chosen: z.record(z.string(), z.int().min(0)).default({}),
  /** Whose story is on the screen and on the map. */
  followed: z.string().nullable().default(null),
  /** Home: the last call, the last money, and the news from there that he has heard. */
  calledOn: z.int().min(0).default(0),
  episode: z.int().min(0).default(0),
  sentOn: z.int().min(0).default(0),
  news: z.int().min(0).default(0),
  /** The last day on which each kind of note came. */
  notes: z.record(z.string(), z.int().min(0)).default({}),
  dog: dog.default(() => dog.parse({})),
});
export type Social = z.infer<typeof socialSchema>;
export type Friend = z.infer<typeof friend>;

export type Dog = Social['dog'];

export const initialSocial = (): Social => socialSchema.parse({});

const STRANGER: Friend = friend.parse({});

export function patchSocial(state: SimState, change: Partial<Social>): SimState {
  return { ...state, life: { ...state.life, social: { ...state.life.social, ...change } } };
}

export function friendOf(state: SimState, id: FriendId): Friend {
  return state.life.social.friends[id] ?? STRANGER;
}

export function hearts(state: SimState, id: FriendId): number {
  return Math.min(MAX_HEARTS, Math.floor(friendOf(state, id).points / POINTS_PER_HEART));
}

export function setFriend(state: SimState, id: FriendId, change: Partial<Friend>): SimState {
  const { social } = state.life;
  return patchSocial(state, { friends: { ...social.friends, [id]: { ...friendOf(state, id), ...change } } });
}

/** Charm makes friends faster; losing them takes no talent at all. */
export function befriend(state: SimState, id: FriendId, points: number): SimState {
  const before = hearts(state, id);
  const change = points > 0 ? points * (1 + 0.5 * mastery(state, 'charm')) : points;
  const total = Math.max(0, Math.min(MAX_HEARTS * POINTS_PER_HEART, friendOf(state, id).points + change));
  const next = setFriend(state, id, { points: total });
  return before < 4 && hearts(next, id) >= 4 ? track(next, 'friends') : next;
}

/** She has one page in Contacts, whatever she is called by whoever writes the message. */
const senderOf = (name: string): string => name === 'Mum' ? FRIENDS.mom : name;

export function message(state: SimState, from: string, text: string): SimState {
  return patchSocial(state, { messages: [{ from: senderOf(from), text, day: state.day, read: false }, ...state.life.social.messages].slice(0, 40) });
}

export const unread = (state: SimState): number => state.life.social.messages.filter(({ read }) => !read).length;

/** Marks everything from one sender as read. */
export function readFrom(state: SimState, from: string): SimState {
  const { messages } = state.life.social;
  if (!messages.some(one => one.from === from && !one.read)) return state;
  return patchSocial(state, { messages: messages.map(one => one.from === from ? { ...one, read: true } : one) });
}
