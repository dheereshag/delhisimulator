import type { FriendId } from '../social.ts';
import { boss } from './boss.ts';
import { guddi } from './guddi.ts';
import { gupta } from './gupta.ts';
import { imran } from './imran.ts';
import { kavya } from './kavya.ts';
import { maa } from './maa.ts';
import { mishra } from './mishra.ts';
import { neha } from './neha.ts';
import { priya } from './priya.ts';
import { raghu } from './raghu.ts';
import { raju } from './raju.ts';
import { rohit } from './rohit.ts';
import { sushma } from './sushma.ts';
import type { Person } from './types.ts';

export const PEOPLE: Record<FriendId, Person> = {
  aunty: sushma, chai_tapri: raghu, general_store: gupta, mobile_shop: raju, uncle: mishra,
  priya, rohit, neha, imran, kavya, boss, mom: maa, guddi,
};
export const FRIEND_IDS = Object.keys(PEOPLE) as FriendId[];

/** The two who live in the phone. */
export const FAMILY: readonly FriendId[] = ['mom', 'guddi'];
export const isFamily = (id: FriendId): boolean => FAMILY.includes(id);
