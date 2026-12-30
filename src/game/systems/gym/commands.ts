import type { HouseId, PlanId } from '../../life/gym.ts';
import { HOUSES, planLabel, type ClauseId } from '../../life/gym/houses.ts';
import { handIn, hangUp, takeNumber, transfer } from '../../life/gym/leaving.ts';
import { freeze, join, joinOnLoan, keepRead, object, patchGym, strike, thaw } from '../../life/gym/membership.ts';
import { startPlan } from '../../life/gym/training.ts';
import type { SimState } from '../../types.ts';
import type { Cue } from '../../audio.ts';
import type { World } from '../world.ts';

interface Order {
  change: (state: SimState, arg: string) => SimState;
  /** Said when it worked. */
  words?: (state: SimState, arg: string) => readonly [title: string, text: string];
  cue?: Cue;
}

const part = (arg: string): [HouseId, string] => arg.split(':') as [HouseId, string];
const nameOf = (arg: string): string => HOUSES[part(arg)[0]].name;

/** Everything the phone, the desk and the telephone can ask for, by name. */
const ORDERS: Record<string, Order> = {
  'gym:join': {
    change: (state, arg) => join(state, part(arg)[0], part(arg)[1] as PlanId), cue: 'stamp',
    words: (_, arg) => [`${nameOf(arg)}. You are in.`, planLabel(part(arg)[1] as PlanId)],
  },
  'gym:loan': {
    change: (state, arg) => joinOnLoan(state, part(arg)[0], Number(part(arg)[1])), cue: 'stamp',
    words: (_, arg) => [`A year at ${nameOf(arg)}, in instalments`, 'The first one leaves your account in a week. The Bank app has the rest.'],
  },
  'gym:freeze': { change: (state, arg) => freeze(state, arg as HouseId), cue: 'stamp', words: () => ['Frozen for seven days', 'The days move to the end. So does the guilt.'] },
  'gym:thaw': { change: (state, arg) => thaw(state, arg as HouseId), cue: 'pop', words: () => ['Thawed', 'The door knows you again.'] },
  'gym:object': { change: (state, arg) => object(state, arg as HouseId), cue: 'stamp', words: () => ['It will not renew itself', 'You objected in time. Clause 4 is disappointed.'] },
  'gym:transfer': { change: (state, arg) => transfer(state, arg as HouseId), cue: 'message', words: () => ['Rohit is a member now', 'He starts on Monday.'] },
  'gym:plan': { change: (state, arg) => startPlan(state, arg === 'on') },
  'gym:peel': { change: keepRead, cue: 'whoosh' },
  'gym:read': { change: keepRead, cue: 'tap' },
  'gym:strike': { change: (state, arg) => strike(state, arg as ClauseId), cue: 'whoosh' },
  'gym:stand': { change: state => patchGym(state, { haggled: true }), cue: 'tap' },
  'gym:hangup': { change: hangUp },
  'gym:number': { change: takeNumber, cue: 'stamp', words: ({ life: { gym } }) => [`Your number is ${gym.leaving!.ref}`, 'Bring it to the desk within three days, 11 to 4, Monday to Friday.'] },
  'gym:handin': { change: handIn, cue: 'stamp', words: () => ['You have left TwentyFour', 'The money takes three days. They will miss you, twice.'] },
};

/** Runs one of them. Nothing is said about something that did not happen. */
export function order(world: World, action: string, arg = ''): boolean {
  if (action === 'gym:call') {
    world.hud({ type: 'gym', view: 'call', house: arg as HouseId });
    return true;
  }
  const found = ORDERS[action];
  if (!found) return false;
  const before = world.state;
  world.apply(state => found.change(state, arg));
  const { state } = world;
  if (state === before) {
    world.audio.cue('error', { volume: 0.05 });
    return true;
  }
  if (found.cue) world.audio.cue(found.cue, { volume: 0.08 });
  const said = found.words?.(state, arg);
  if (said) world.toast(said[0], { text: said[1], icon: arg.startsWith('popular') || arg.startsWith('fittown') ? 'gym-bar' : 'gym-card', tone: 'good' });
  return true;
}
