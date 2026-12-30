import type { outingsIcons } from '../../art/icons/outings.ts';
import { rupees } from '../../format.ts';
import type { SimState } from '../../types.ts';
import { eat, type Plate } from '../body.ts';
import { money, type Effects } from '../effects.ts';
import { message } from '../social.ts';
import { track } from '../stats.ts';
import type { Seller } from './bargain.ts';
import { enjoy } from './days.ts';
import { patchOutings, withItem, type TripId } from './places.ts';

type Picture = keyof typeof outingsIcons;

export interface Food {
  id: string;
  name: string;
  price: number;
  minutes: number;
  effects: Effects;
  plate: Plate;
  icon: Picture;
  line: string;
  /** Only in some seasons. */
  seasons?: readonly string[];
}

const food = (id: string, name: string, price: number, minutes: number, hp: number, fun: number, plate: Plate, icon: Picture, line: string, seasons?: readonly string[]): Food =>
  ({ id, name, price, minutes, effects: { hp, fun, energy: plate.meal ? 6 : 0 }, plate: { ...plate, street: true }, icon, line, seasons });

/** Who sells what out there. The dish keeps its name only where the name is in every dictionary. */
export const FOODS = {
  bread: [
    food('flatbread', 'Three stuffed flatbreads', 110, 15, 18, 10, { rich: 2, protein: 1, meal: true }, 'food-flatbread', 'One with potato, one with cauliflower, one with something that he only called “today”. Today was the best.'),
    food('nut-flatbread', 'Flatbread with cashews and sugar', 90, 10, 10, 12, { rich: 2.4, protein: 1 }, 'food-flatbread', 'It is breakfast that went to a wedding.'),
  ],
  syrup: [
    food('spirals', 'Hot syrup spirals', 60, 5, 4, 12, { rich: 2, protein: 0 }, 'food-syrup', 'It is a pretzel that has given up on everything except sugar. I have never agreed with anything so much.'),
    food('saffron-milk', 'Sweet saffron milk', 50, 5, 6, 7, { rich: 1, protein: 1 }, 'food-milk', 'Warm, yellow, and thick enough to hold an opinion.', ['smog', 'winter']),
    food('milk-foam', 'Winter milk foam', 60, 5, 3, 14, { rich: 0.6, protein: 0 }, 'food-foam', 'They whip it at three in the morning, under the dew. It weighs nothing. It is gone before I have a view on it.', ['winter']),
    food('rose-ice', 'Rose ice with noodles', 60, 5, 5, 10, { rich: 1, protein: 0 }, 'food-ice', 'Noodles, in ice, with roses. Somebody was very hot when they thought of this, and they were right.', ['summer', 'monsoon']),
  ],
  ice: [
    food('orange-bar', 'Orange ice bar', 30, 5, 2, 8, { rich: 0.3, protein: 0 }, 'food-ice', 'My tongue will be orange until Wednesday. This is part of the price.'),
    food('cone', 'Butterscotch cone', 60, 5, 2, 11, { rich: 1, protein: 0 }, 'food-cone', 'A man, a cone, a lawn. If somebody painted it I would call it sentimental.'),
  ],
  corn: [
    food('corn', 'Roast corn, lime and chilli', 40, 10, 7, 7, { rich: 0.2, protein: 0 }, 'food-corn', 'He rubs it with half a lime, as if polishing a shoe. I have forgotten what teeth are for, and remembered.'),
    food('chickpeas', 'Spicy chickpeas in a paper cone', 30, 5, 5, 5, { rich: 0.3, protein: 1 }, 'food-cone', 'The cone was somebody’s maths homework. They got it wrong. The chickpeas are right.'),
  ],
  milk: [
    food('cold-coffee', 'Cold coffee, in a bottle', 90, 5, 4, 10, { rich: 1, protein: 1 }, 'food-milk', 'You drink it standing, by the road, and give the bottle back. It has been like this since 1925. So has the queue.'),
    food('strawberry', 'Strawberry milk', 80, 5, 4, 9, { rich: 1, protein: 1 }, 'food-shake', 'A pink that does not occur in nature. Nature should look into it.'),
  ],
  cafe: [
    food('toast', 'Tea and buttered toast', 120, 20, 10, 9, { rich: 1, protein: 0 }, 'food-toast', 'The waiter wears a fan on his head and the menu has not been touched since a different government. Any of them.'),
    food('cutlet', 'Vegetable cutlet', 140, 20, 14, 8, { rich: 1.5, protein: 1, meal: true }, 'food-toast', 'It comes with ketchup in a glass bowl. The bowl has its own small spoon. I sat up straight.'),
  ],
  yam: [
    food('yam', 'Roast yam with lime', 50, 10, 9, 7, { rich: 0.2, protein: 0 }, 'food-corn', 'Out of the coals, into a leaf. My hands are warm to the elbow.'),
    food('guava', 'Guava with chilli salt', 30, 5, 5, 5, { rich: 0, protein: 0 }, 'food-ice', 'Hard, sour and salted. It is like being told the truth by a fruit.'),
  ],
  mountain: [
    food('buck-dumplings', 'Dumplings with fire sauce', 110, 15, 12, 10, { rich: 1, protein: 1, meal: true, street: true }, 'food-momo', 'The sauce comes with a warning. The warning comes with a laugh. I should have listened to the laugh.'),
    food('smoked-stew', 'Bamboo shoot stew and rice', 160, 25, 22, 9, { rich: 0.8, protein: 2, meal: true }, 'food-stew', 'It tastes of smoke, and rain, and a kitchen where nobody is in a hurry. It is two thousand kilometres away. It is on my spoon.'),
  ],
  coast: [
    food('crepe', 'Rice crepe, a metre long', 120, 20, 16, 11, { rich: 1, protein: 1, meal: true }, 'food-crepe', 'It is longer than the table. The people at the next table have some of mine now. We have not discussed it.'),
    food('coconut-fish', 'Fish in coconut', 180, 25, 24, 10, { rich: 1.2, protein: 3, meal: true }, 'food-stew', 'I have never seen the sea. I think that I have now had it described to me properly.'),
  ],
  river: [
    food('mustard-fish', 'Mustard fish and rice', 170, 25, 24, 9, { rich: 1.2, protein: 3, meal: true }, 'food-stew', 'The mustard goes straight up the nose and opens a window there.'),
    food('white-sweets', 'Soft white sweets in syrup', 60, 5, 3, 12, { rich: 1.6, protein: 1 }, 'food-syrup', 'They squeak. A pudding that squeaks. I had four, to be sure.'),
  ],
  desert: [
    food('five-lentil', 'Five lentils and baked dough balls', 150, 25, 22, 10, { rich: 2, protein: 2, meal: true }, 'food-stew', 'You break the ball, you pour the butter, you lie down. The lying down is not on the menu, but they have thought of it.'),
    food('chilli-fritters', 'Whole chilli fritters', 60, 10, 5, 8, { rich: 1.3, protein: 0 }, 'food-corn', 'A chilli the size of my hand, in a coat. We looked at each other for some time.'),
  ],
} as const satisfies Record<string, readonly Food[]>;
export type MenuId = keyof typeof FOODS;

export const onMenu = (menu: MenuId, season: string): readonly Food[] =>
  (FOODS[menu] as readonly Food[]).filter(({ seasons }) => !seasons || seasons.includes(season));

export function buyFood(state: SimState, { id, price, plate, effects }: Food): SimState {
  if (state.balanceInr < price) return state;
  return track(eat(enjoy(money(state, -price), 'food:' + id, effects), plate), 'streetFood');
}

export interface Souvenir { name: string; icon: Picture; line: string; note: string }

/** One from each place, for the shelf in his room. */
export const SOUVENIRS: Readonly<Record<TripId, Souvenir>> = {
  chandni: { name: 'A brass bell', icon: 'gift-bell', line: 'It is slightly too loud for one room. So am I, says the wall.', note: 'Old Delhi. It rang by itself all the way home.' },
  indiagate: { name: 'A snow globe of the arch', icon: 'gift-globe', line: 'It has never snowed at India Gate. In here it has never stopped.', note: 'India Gate, in the weather it deserves.' },
  cp: { name: 'A second-hand songbook', icon: 'gift-book', line: 'On the first page: “For M., who will say it is too sad. A.” I paid for a book and got two people.', note: 'Connaught Place. Somebody else’s handwriting.' },
  hauzkhas: { name: 'My own drawing of the lake', icon: 'gift-sketch', line: 'The lake is a little uphill. I am keeping it anyway.', note: 'The lake fort, as seen by my right hand.' },
  dillihaat: { name: 'A pot I made', icon: 'gift-pot', line: 'It leans. It leans towards the door. We have that in common.', note: 'The craft market. It holds pens, and one grudge.' },
};

export const owns = ({ life }: SimState, place: TripId): boolean => life.outings.souvenirs.includes(place);
export const bringHome = (state: SimState, place: TripId): SimState => patchOutings(state, { souvenirs: withItem(state.life.outings.souvenirs, place) });

/** Things that have a price only until two people start to talk. */
export const SELLERS = {
  brass: { id: 'brass', name: 'Mr. Kohli', item: 'a brass bell', asks: 650, floor: 260, patience: 5, temper: 'sly' },
  songbook: { id: 'songbook', name: 'Mr. Thapar', item: 'an old songbook', asks: 420, floor: 180, patience: 5, temper: 'proud' },
  novel: { id: 'novel', name: 'Mr. Thapar', item: 'a detective novel with the last page', asks: 260, floor: 110, patience: 4, temper: 'proud' },
  glasses: { id: 'glasses', name: 'Bunty', item: 'a pair of sunglasses', asks: 600, floor: 190, patience: 4, temper: 'sly' },
  shawl: { id: 'shawl', name: 'Zainab', item: 'a wool shawl for Mum', asks: 1100, floor: 620, patience: 6, temper: 'lonely' },
  globe: { id: 'globe', name: 'Pappu', item: 'a snow globe', asks: 300, floor: 120, patience: 4, temper: 'lonely' },
} as const satisfies Record<string, Seller>;
export type SellerId = keyof typeof SELLERS;

// --- Postcards ---

export const POSTCARD = 20;
const STAMP = 10;
const POST_DAYS = 3;

export const hasPostcard = ({ life }: SimState, place: TripId): boolean => life.outings.postcards.includes(place);
export const buyPostcard = (state: SimState, place: TripId): SimState =>
  state.balanceInr < POSTCARD || hasPostcard(state, place) ? state : patchOutings(money(state, -POSTCARD), { postcards: withItem(state.life.outings.postcards, place) });

export const canPost = (state: SimState, place: TripId): boolean =>
  hasPostcard(state, place) && !(place in state.life.outings.posted) && state.balanceInr >= STAMP;

/** One card from each place goes to Mum. He keeps a second one: they come in pairs, like everything on that rack. */
export const postToMaa = (state: SimState, place: TripId): SimState =>
  canPost(state, place) ? patchOutings(money(state, -STAMP), { posted: { ...state.life.outings.posted, [place]: state.day + POST_DAYS } }) : state;

const REPLIES: Readonly<Record<string, string>> = {
  chandni: 'Your card has come. I have shown it to the whole street. Papa says that there are too many wires. He has said it four times. He is very proud.',
  indiagate: 'It is on the fridge, next to the gas bill. When I look for the bill I see you first. Did you wear the scarf?',
  cp: 'So many columns. Who dusts them? Guddi says it looks like a film. I say it looks like you are not eating properly, but it is a very nice card.',
  hauzkhas: 'A lake in the middle of Delhi! And you sent it by post, when you could have telephoned. I have read it six times. You cannot do that with a telephone.',
  dillihaat: 'Forty shawls, and you write that you thought of me. I did not cry. There was an onion. Eat something.',
  shawl: 'A shawl! For me! I have put it on. I have taken it off again, it is too good. I have put it on. Papa says that I should leave it on, I look like the day we were married. He has never said that before. What did it cost? No, do not tell me.',
  typed: 'A letter has come, a real one, typed. “Dear Mum, I am well. The food here is almost good.” One key does not wor-, so it says that I am the best coo- in the world. I have read it to everybody. Who is Naseem?',
};

/** A shawl, or a letter that somebody else has typed. */
export const postParcel = (state: SimState, what: 'shawl' | 'typed'): SimState =>
  what in state.life.outings.posted ? state : patchOutings(state, { posted: { ...state.life.outings.posted, [what]: state.day + POST_DAYS } });

/** Hands over the post that has arrived by today. */
export function deliverPost(state: SimState): SimState {
  const { posted } = state.life.outings;
  const arrived = Object.keys(posted).filter(id => posted[id] > 0 && posted[id] <= state.day && id in REPLIES);
  if (!arrived.length) return state;
  const kept = { ...posted, ...Object.fromEntries(arrived.map(place => [place, 0])) };
  return arrived.reduce((next, place) => message(next, 'Mum', REPLIES[place]), patchOutings(state, { posted: kept }));
}

// --- Prints ---

/** Kavya hangs three a week, and nothing below four stars. She has a reputation, and it is mostly this. */
export const HANGS = 3;
const GOOD_ENOUGH = 4;
const PRICE: Record<number, number> = { 4: 60, 5: 110 };

const nextSunday = (day: number): number => day + (7 - day % 7);

/** Pictures that she would take, best first. Each one sells once. */
export function sellable({ life: { outings: { album, hanging, sold } } }: SimState): string[] {
  return Object.keys(album).filter(id => album[id].stars >= GOOD_ENOUGH && !hanging.includes(id) && !sold.includes(id)).sort((a, b) => album[b].stars - album[a].stars);
}

export const canHang = (state: SimState): boolean => state.life.outings.hanging.length < HANGS && sellable(state).length > 0;

export function hang(state: SimState, id: string): SimState {
  const { hanging } = state.life.outings;
  if (hanging.length >= HANGS || !sellable(state).includes(id)) return state;
  return patchOutings(state, { hanging: [...hanging, id], hangingOn: hanging.length ? state.life.outings.hangingOn : nextSunday(state.day) });
}

/** On the Monday after, the money. */
export function settlePrints(state: SimState): { state: SimState; earned: number } {
  const { hanging, hangingOn, album, sold } = state.life.outings;
  if (!hanging.length || state.day <= hangingOn) return { state, earned: 0 };
  const earned = hanging.reduce((sum, id) => sum + (PRICE[album[id]?.stars ?? GOOD_ENOUGH] ?? 0), 0);
  const next = patchOutings(money(state, earned), { hanging: [], hangingOn: 0, sold: [...sold, ...hanging] });
  return { state: message(next, 'Kavya', `Your prints are gone. ${rupees(earned)}, it is in your account. One woman stood in front of it for ten minutes and then bought it for the frame. Take that as a compliment, I do.`), earned };
}
