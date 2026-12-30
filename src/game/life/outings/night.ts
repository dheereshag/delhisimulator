import type { SimState } from '../../types.ts';
import { applyEffects, type Effects } from '../effects.ts';
import type { Beat } from './letter.ts';
import { doneToday } from './days.ts';
import { find, foundIt, patchOutings, TRIPS, type TripId } from './places.ts';
import { FIRST_TRAIN } from './metro.ts';

export interface NightWay {
  id: string;
  label: string;
  /** Fixed, or by the kilometre. */
  cost: (km: number) => number;
  /** Minutes on the road; the last of them waits for the first train. */
  minutes: (km: number, now: number) => number;
  effects: Effects;
  story: readonly Beat[];
}

/** The auto fare by the meter, and what is asked after eleven. */
export const nightFare = (km: number): number => Math.round((30 + Math.max(0, km - 1.5) * 11) * 1.25 / 10) * 10;

/** Four ways to get home when the last train has gone. None of them is quick, and each happens only once like this. */
export const NIGHT_WAYS: readonly NightWay[] = [
  {
    id: 'auto', label: 'Night rickshaw', cost: nightFare, minutes: () => 45, effects: { fun: 6, energy: -4 },
    story: [
      { '*': 'The rickshaw has blue lights inside, a picture of a film star, and no meter. There has never been a meter.' },
      'You have missed it? Everybody has missed it. If they did not miss it I would be a farmer.',
      { '*': 'The city goes by without any cars in it, like a rehearsal. At the red lights he switches off the engine, and it is so quiet that you can hear the light change.' },
      { me: 'I had no idea that it was this big.' },
      'In the daytime it is sitting on itself.',
    ],
  },
  {
    id: 'flowers', label: 'Ask the flower van', cost: () => 50, minutes: () => 90, effects: { fun: 16, energy: -8, xp: { charm: 20 } },
    story: [
      'Uttam Nagar? I go by there. But I go by the flower market first, and there is no seat. There is a marigold.',
      { '*': 'Six hundred kilos of marigolds, in the dark, still wet. It is like lying down in an orange.' },
      { me: 'Where do they all go?' },
      'Weddings, funerals, gods, politicians. The same flower. It does not ask.',
      { '*': 'At the market men are carrying whole gardens on their heads. Somebody hands me a glass of tea and does not explain it.' },
      { me: 'I smell like a very lucky wedding.' },
    ],
  },
  {
    id: 'walk', label: 'Walk as far as it goes', cost: () => 20, minutes: () => 170, effects: { fun: 12, energy: -26, xp: { fitness: 30 } },
    story: [
      { '*': 'The dogs come along in shifts. Each lot takes me to the end of its road, and hands me over.' },
      { '*': 'A night watchman blows his whistle, so that the thieves know where he is, and he them. He offers me half of his chair.' },
      { me: 'Is it always so quiet?' },
      'It is not quiet. That is the street lights. You only never hear them.',
      { '*': 'At some point a night bus stops beside me, without having been asked. The conductor says: twenty. Then he goes back to sleep.' },
    ],
  },
  {
    id: 'wait', label: 'Wait for the first train', cost: () => 30, minutes: (_, now) => (FIRST_TRAIN - now + 1440) % 1440 + 50, effects: { fun: 20, energy: -14, hp: -4, xp: { charm: 24 } },
    story: [
      { '*': 'On the station steps are a nurse, a man with a double bass, and a boy who has run away from home as far as this step.' },
      'Tea? I am off in ten minutes. I have been off in ten minutes since two.',
      { '*': 'The man with the double bass plays something very low, for the boy. It is a lullaby. He says that it is jazz.' },
      { '*': 'At four the boy asks whether anybody has a telephone. At half past, a father comes, in his slippers, and says nothing at all, for quite a long time.' },
      { me: 'I should do this more often. No. I should do this exactly once.' },
      { '*': 'The shutter goes up. The first train is lit from end to end, and empty, and it has come only for us.' },
    ],
  },
];

export const nightWays = (state: SimState): readonly NightWay[] => NIGHT_WAYS.filter(({ cost, id }) => id === 'walk' || state.balanceInr >= cost(TRIPS[(state.life.outings.trip?.place ?? 'cp') as TripId]?.km ?? 20));

/** The first time each of them is a story. After that it is a way of getting home. */
export function nightHome(state: SimState, way: NightWay): SimState {
  const first = !foundIt(state, 'night:' + way.id);
  const { fun = 0, energy = 0 } = way.effects;
  const next = applyEffects(state, first ? way.effects : { fun: doneToday(state, 'night') ? 0 : Math.round(fun / 3), energy });
  return patchOutings(find(next, 'night:' + way.id), { trip: null });
}
