import { takeTime } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { dayRoll } from '../weather.ts';
import { known, type Cats, type Known } from './cats/state.ts';
import { affords } from './effects.ts';
import { patchLife } from './index.ts';
import { changeNeeds } from './needs.ts';
import { track } from './stats.ts';

export const FOODS = {
  milk: { name: 'A saucer of milk', price: 15, minutes: 3 },
  fish: { name: 'A piece of fish', price: 30, minutes: 5 },
} as const;
export type Food = keyof typeof FOODS;

interface Profile {
  name: string;
  he: boolean;
  /** Who this is, for the first time that they meet. */
  about: string;
  likes: Food;
  /** Trust it takes before a hand is acceptable. */
  shy: number;
  strokes: readonly string[];
  /** Not today, or not yet. */
  refuses: string;
  fed: string;
}

export const CATS = {
  auditor: {
    name: 'Auditor', he: true, about: 'Grey, striped, and counts the scooters every morning', likes: 'milk', shy: 0,
    strokes: ['He closes his eyes. Your account has been approved.', 'Three strokes. At the fourth he looks at your hand as if it were a receipt.', 'He leans on my shin with his whole salary.'],
    refuses: 'He is counting. Everybody knows not to touch him while he is counting.', fed: 'He eats from the outside to the middle. No drop is unaccounted for.',
  },
  halfpast: {
    name: 'Half Past', he: false, about: 'Black, white shirt, and late for something since birth', likes: 'fish', shy: 1,
    strokes: ['She has four minutes. She gives me all of them.', 'She purrs like a sewing machine two houses away.', 'She turns round twice and is back in the same place. So that was the meeting.'],
    refuses: 'She steps back exactly one arm’s length. She knows how long my arm is.', fed: 'Gone in nine seconds. She has somewhere to be, and it is this wall.',
  },
  custard: {
    name: 'Custard', he: true, about: 'Cream all over, lives by the tea stall, says he does not', likes: 'milk', shy: 0,
    strokes: ['He falls over. That is the whole trick, and it works on everybody.', 'He is warm in the middle, like something that was just delivered.', 'He has fallen asleep on my shoe. I now live here.'],
    refuses: 'He has rolled over and out of reach. By accident, he would say.', fed: 'He drinks with his whole face. There is milk on his ears.',
  },
  tax: {
    name: 'Tax', he: false, about: 'Black. Takes a share of every plate on Food Street', likes: 'fish', shy: 2,
    strokes: ['She allows it. It will be deducted elsewhere.', 'One ear, then the other. She keeps everything in balance.', 'She purrs. It sounds like a small, honest machine.'],
    refuses: 'She looks at my hand, and then for what is in it. There is nothing in it.', fed: 'She takes a third and pushes the rest away. Then she takes the rest.',
  },
  matinee: {
    name: 'Matinee', he: false, about: 'Three colours, two shows a day, always on something parked', likes: 'milk', shy: 0,
    strokes: ['She stretches one paw until it reaches the next district.', 'She rolls her head into my palm and leaves it there, as a deposit.', 'She yawns. I have seen every tooth, and I feel honoured.'],
    refuses: 'She has turned her back. The front of her is closed until six.', fed: 'She drinks slowly, and looks up between laps to see who is watching.',
  },
  umbrella: {
    name: 'Umbrella', he: false, about: 'Tortoiseshell. Never seen wet', likes: 'milk', shy: 1,
    strokes: ['She smells of dust and sun, like a cushion with opinions.', 'She pushes the top of her head against my chin. Stamped.', 'She purrs only when nobody is listening. I am nobody. It is a compliment.'],
    refuses: 'She looks at the sky, then at me. One of us is about to be unpleasant.', fed: 'She checks that it is not water. Then she forgives me.',
  },
  button: {
    name: 'Button', he: false, about: 'White, with one black patch, and the whole dairy at her feet', likes: 'milk', shy: 0,
    strokes: ['She is all elbows and engine.', 'She climbs on my shoe to be nearer to the hand. It is a very small mountain.', 'She licks my thumb. It must still taste of yesterday.'],
    refuses: 'She has seen something behind me. There is nothing behind me. She is sure, though.', fed: 'She lives beside forty litres of milk, and she still drinks this as if it had been a letter.',
  },
  postmaster: {
    name: 'Postmaster', he: true, about: 'Brown, wide, one torn ear. Does his round at six, whatever happens', likes: 'fish', shy: 3,
    strokes: ['He permits one stroke, along the grain. It is registered.', 'His ear has a hole in it, exactly as if somebody had punched his ticket.', 'He purrs once. I do not think that anybody here has heard it before.'],
    refuses: 'He does not hiss. He only puts one paw on my hand and moves it back to me.', fed: 'He carries it behind the wall. A while later he comes back and sits down one step nearer.',
  },
} as const satisfies Record<string, Profile>;
export type CatId = keyof typeof CATS;
export const CAT_IDS = Object.keys(CATS) as CatId[];
export const profile = (id: CatId): Profile => CATS[id];
export const isCat = (id: string | null): id is CatId => id !== null && id in CATS;

const NOBODY: Known = known.parse({});
export const catsOf = ({ life }: SimState): Cats => life.cats;
export const catKnown = (state: SimState, id: CatId): Known => catsOf(state).known[id] ?? NOBODY;
const patch = (state: SimState, change: Partial<Cats>): SimState => patchLife(state, 'cats', change);
const setKnown = (state: SimState, id: CatId, change: Partial<Known>): SimState =>
  patch(state, { known: { ...catsOf(state).known, [id]: { ...catKnown(state, id), ...change } } });

/** From here on the cat may come home with him. */
export const MOVES_IN = 6;

export const housemate = (state: SimState): CatId | null => isCat(catsOf(state).home) ? catsOf(state).home as CatId : null;
export const fedToday = (state: SimState, id: CatId): boolean => catKnown(state, id).fedOn === state.day;
export const strokedToday = (state: SimState, id: CatId): boolean => catKnown(state, id).strokedOn === state.day;
export const mayStroke = (state: SimState, id: CatId): boolean => catKnown(state, id).trust >= profile(id).shy;
export const mayMoveIn = (state: SimState, id: CatId): boolean => housemate(state) === null && catKnown(state, id).trust >= MOVES_IN;

export const meetCat = (state: SimState, id: CatId): SimState => catKnown(state, id).metOn ? state : setKnown(state, id, { metOn: state.day });

/** The first time in a day counts. After that it is only pleasant. */
export function strokeCat(state: SimState, id: CatId): SimState {
  if (!mayStroke(state, id) || strokedToday(state, id)) return state;
  return track(changeNeeds(setKnown(state, id, { strokedOn: state.day, trust: catKnown(state, id).trust + 1 }), { fun: 3 }), 'petted');
}

export const canFeed = (state: SimState, id: CatId, food: Food): boolean => !fedToday(state, id) && affords(state, { cash: -FOODS[food].price });

export function feedCat(state: SimState, id: CatId, food: Food): SimState {
  if (!canFeed(state, id, food)) return state;
  const { price, minutes } = FOODS[food];
  const trust = catKnown(state, id).trust + (profile(id).likes === food ? 2 : 1);
  return changeNeeds(takeTime(setKnown(state, id, { fedOn: state.day, trust }), minutes, { cash: -price }), { fun: 3 });
}

export const moveIn = (state: SimState, id: CatId): SimState => mayMoveIn(state, id) ? changeNeeds(patch(state, { home: id, sinceOn: state.day }), { fun: 15 }) : state;
/** Back to its own street, with everything between them as it was. */
export const moveOut = (state: SimState): SimState => patch(state, { home: null });

// --- At home ---

export const greetsNow = (state: SimState): boolean => housemate(state) !== null && catsOf(state).greetedOn !== state.day;
export const greeted = (state: SimState): SimState => changeNeeds(patch(state, { greetedOn: state.day }), { fun: 5 });

/** Everything that has ever stood too near to an edge. */
export const BREAKABLES = [
  { id: 'cup', line: 'The cup with no handle. Now it has no cup either.' },
  { id: 'clock', line: 'The alarm clock. For once we agree about something.' },
  { id: 'jar', line: 'A jar of cumin. The whole room smells of dinner, and there is no dinner.' },
  { id: 'book', line: 'A book. “How to Win at Everything”, page down, on the floor.' },
] as const;

const EVERY = 3;
/** Whether something goes over the edge today: not on the first day, and never two days in a row. */
export function clumsy(state: SimState): boolean {
  const { brokeOn, sinceOn } = catsOf(state);
  return housemate(state) !== null && state.day > sinceOn && state.day - brokeOn >= EVERY && dayRoll(state.day, 947) < 0.6;
}
export const nextBreakable = (state: SimState): typeof BREAKABLES[number] => BREAKABLES[catsOf(state).broken % BREAKABLES.length];
export const knockedOver = (state: SimState): SimState => patch(state, { brokeOn: state.day, broken: catsOf(state).broken + 1 });
