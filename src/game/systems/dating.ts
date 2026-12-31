import { buyGold, look } from '../life/dating/app.ts';
import { pass } from '../life/dating/days.ts';
import { askOut, callOff, NOTES, warn, writeTo, type NoteKind } from '../life/dating/diary.ts';
import { SOLO, type SoloId } from '../life/dating/evening.ts';
import { kindOf } from '../life/dating/kinds.ts';
import { mayGoAlone, NEHA } from '../life/dating/single.ts';
import { datingOf, isWoman, patchDating, readNotes, write, type WomanId } from '../life/dating/state.ts';
import { cameBack, comeAlong } from '../life/dating/street.ts';
import { appoint, invite, JOBS, plan, postpone, SIZES, type JobId, type Size } from '../life/dating/wedding.ts';
import { COUNTRY_NAMES } from '../life/flights/questions.ts';
import { journeyOf } from '../life/journey.ts';
import type { FriendId } from '../life/social.ts';
import type { SimState } from '../types.ts';
import { Bench } from './dating/bench.ts';
import { goAlone } from './dating/evenings.ts';
import { Post } from './dating/post.ts';
import { Twosome } from './dating/twosome.ts';
import { Women } from './dating/women.ts';
import type { System, World } from './world.ts';

export { isMarried, partnerOf } from '../life/dating.ts';
export { startCeremony } from './dating/evenings.ts';

type Change = (state: SimState, arg: string) => SimState;

/** What the phone may ask for. Each takes its words apart at the bars. */
const DESK: Readonly<Record<string, Change>> = {
  'dating:ask': (state, arg) => {
    const [who, kind, day, minute] = arg.split('|');
    return isWoman(who) ? askOut(state, who, kind, { day: Number(day), minute: Number(minute) }) : state;
  },
  'dating:write': (state, arg) => {
    const [who, kind] = arg.split('|');
    return isWoman(who) && kind in NOTES ? writeTo(state, who, kind as NoteKind) : state;
  },
  'dating:read': readNotes,
  'dating:along': (state, arg) => isWoman(arg) ? comeAlong(state, arg) : state,
  'dating:late': warn,
  'dating:calloff': callOff,
  'dating:look': (state, arg) => look(state, arg.split('|')[0], arg.endsWith('|yes')),
  'dating:gold': buyGold,
  'dating:neha': state => datingOf(state).liked.includes('neha') ? state : patchDating(write(state, 'neha', NEHA), { liked: [...datingOf(state).liked, 'neha'] }),
  'dating:size': (state, arg) => arg in SIZES ? plan(state, { size: arg as Size }) : state,
  'dating:day': (state, arg) => plan(state, { day: Number(arg) }),
  'dating:job': (state, arg) => {
    const [job, friend] = arg.split('|');
    return job in JOBS ? appoint(state, job as JobId, friend as FriendId) : state;
  },
  'dating:invite': invite,
};

/** Six women with lives of their own, and one of his. */
export function createDating(world: World): System {
  let parts: { update(): void; destroy?(): void }[] = [];

  /** They were away together, and are back. */
  function returned(before: SimState): void {
    const { past } = journeyOf(world.state);
    const { trip } = journeyOf(before);
    const who = trip?.companion;
    if (who && isWoman(who) && past.length > journeyOf(before).past.length) world.apply(state => cameBack(state, who as WomanId, COUNTRY_NAMES[trip.country]));
  }

  function alone(kind: string): void {
    if (!(SOLO as readonly string[]).includes(kind)) return;
    const why = mayGoAlone(world.state, kind as SoloId);
    if (why || !world.free) return world.toast(kindOf(kind).name, { text: why ?? 'Not from here.', tone: 'bad', icon: 'dt-cups' });
    goAlone(world, kind as SoloId);
  }

  return {
    create: () => { parts = [new Women(world), new Twosome(world), new Bench(world), new Post(world)]; },
    update: () => { for (const part of parts) part.update(); },
    time: before => {
      const next = postpone(pass(world.state, before));
      if (next !== world.state) world.apply(() => next);
      returned(before);
    },
    command: (action, arg = '') => {
      if (action === 'dating:alone') alone(arg);
      else if (action in DESK) world.apply(state => DESK[action](state, arg));
      else return false;
      return true;
    },
    destroy: () => { for (const part of parts) part.destroy?.(); },
  };
}
