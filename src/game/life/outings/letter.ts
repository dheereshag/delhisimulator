import type { SimState } from '../../types.ts';
import { applyEffects } from '../effects.ts';
import { markDone } from './days.ts';
import { find, foundIt, patchOutings, type TripId } from './places.ts';

/** People who are always at their place, and glad of company on slow days. */
export const LOCALS = {
  naseem: { name: 'Naseem', place: 'chandni' },
  harpal: { name: 'Captain Harpal', place: 'indiagate' },
  thapar: { name: 'Mr. Thapar', place: 'cp' },
  arun: { name: 'Arun', place: 'hauzkhas' },
  meera: { name: 'Meera', place: 'dillihaat' },
} as const satisfies Record<string, { name: string; place: TripId }>;
export type LocalId = keyof typeof LOCALS;
export const LOCAL_IDS = Object.keys(LOCALS) as LocalId[];

export type Reply = readonly [label: string, answer: string];
/** They speak, he speaks, nobody speaks, or they ask him something. */
export type Beat = string | { me: string } | { '*': string } | { ask: string; replies: readonly Reply[] };

interface Chapter {
  title: string;
  /** The story of the letter must have come this far. */
  after?: number;
  /** And this is how far it is afterwards. */
  step?: number;
  /** What it says in the objectives from then on. */
  next?: string;
  say: readonly Beat[];
}

/** One chapter a day from each of them. The letter goes from hand to hand through all five. */
export const CHAPTERS: Readonly<Record<LocalId, readonly Chapter[]>> = {
  naseem: [
    {
      title: 'Letters written, all languages', say: [
        'Sit. The chair is for people with something to say. Forty-nine years. Love letters, land disputes, one apology to a goat.',
        { me: 'To a goat?' },
        'To its owner. But it began “Dear Goat”. He wanted it to be sincere.',
        { ask: 'Nowadays they bring me a telephone and say: Uncle, what is my password? You have come for a password?', replies: [
          ['“Only to look at the typewriter”', 'Then you may look. She is a 1962. The letter K sticks. In all my letters nobody is ever kissed, only issed.'],
          ['“I should write to my mother”', 'You should. No charge for that sentence, everybody who sits here says it. Two rupees for actually doing it.'],
        ] },
      ],
    },
    {
      title: 'The one nobody came for', step: 1, next: 'Ask at India Gate about a boy who bought one blue balloon every Sunday', say: [
        'You look honest, or at least slow. I want to show you something.',
        { '*': 'He takes a cigar box from under the desk. In it lies an envelope, sealed, with two stamps on it. It is from 1991.' },
        'A young man. Blue shirt, one button missing. We wrote for three hours. He paid for the letter, he paid for the stamps, and then he said: the address, I will find out the address. I will be back at five.',
        { me: 'And?' },
        'It is not yet five.',
        { me: '“To Meera, who dances.” That is all it says.' },
        'That is all he knew. I do not open other people’s letters, I only write them. But I am seventy-four. Somebody else must have the box soon.',
        { ask: 'He told me one thing. On Sundays he went to India Gate and bought a balloon. One. Blue. For nobody. You go about, by metro. Ask.', replies: [
          ['“Give it to me. I deliver things”', 'Ha! Thirty-four years I wait, and they send me the delivery boy. Good. Good. Do not bend it.'],
          ['“What if she does not want it?”', 'Then she can tell him so. This is also an answer. It is a much better one than a box.'],
        ] },
      ],
    },
    {
      title: 'Five o’clock', after: 6, say: [
        'So. He came. Yesterday. A man with a white beard and one button missing. He looked at the clock and said: I am sorry, I am a little late.',
        { me: 'What did you say?' },
        'I said that we close at six. Then we had to laugh so much that the bread people came to look.',
        { '*': 'The cigar box is on the desk, open. There is a biscuit in it.' },
        'He paid me for the storage. I did not want it. He said: Uncle, thirty-four years, in this city, at these rents! I took ten rupees.',
      ],
    },
    {
      title: 'The letter K', after: 6, say: [
        'I have had her repaired. The typewriter. The K. A boy in the lane did it, with a paper clip and a video.',
        'And do you know what? I miss it. I wrote “kind regards” to the water office, and it looked like somebody else.',
        { me: 'You can put it back.' },
        'I have the old spring here in my pocket. One should not throw away what has made one recognisable.',
        'Sit a little. It is slow today. You need not say anything. That is also a service we offer.',
      ],
    },
  ],
  harpal: [
    {
      title: 'Captain', say: [
        'Balloon? Do not say “I am too old”. A judge bought one from me on Thursday. In his robes.',
        { me: 'Why do they call you Captain?' },
        'Ship’s cook. Nineteen years, Bombay to Rotterdam. But you cannot call a man “Cook” when he is holding forty balloons. It would look foolish.',
        { ask: 'The trick is the knot. If it is too loose the child cries. If it is too tight, then I must take off the turban, and there is a scissors in it. Shall I show you?', replies: [
          ['“Show me”', 'Round, under, and then you tell it that you are only going to the shop. It believes you. There. Now you are a sailor.'],
          ['“There is a scissors in your turban?”', 'There is a good deal in my turban. My wife says everything except the electricity bill.'],
        ] },
      ],
    },
    {
      title: 'One blue one', after: 1, step: 2, next: 'Find the bookseller at Connaught Place who sold him the songbook', say: [
        { me: 'In 1991. A young man, on Sundays. One blue balloon.' },
        'Arun! With the button! Of course I know him. He tied it to that bench there and sat down next to it. Every Sunday at six. People thought he was meeting someone.',
        { me: 'Was he?' },
        'She had danced here. On a stage made of planks, on some national day or other, in blue. Four minutes. He was selling peanuts. After that he sold no more peanuts, he was no use for it.',
        'And at half past seven he let the balloon go, and went home. For one year. I gave him a price for it, in the end. One cannot earn on a thing like that.',
        { ask: 'He always had the same book under his arm. Songs. From old Thapar, at Connaught Place, on the bedsheet. Thapar never forgets a book. People, yes.', replies: [
          ['“You remember him well”', 'I have sold perhaps two hundred thousand balloons. He is the only one who bought them to give back.'],
          ['“Did you ever see her again?”', 'Meera? No. But I never looked down. It is a problem of the trade.'],
        ] },
      ],
    },
    {
      title: 'The one that got away', say: [
        'You see that? No, higher. The red speck. Eleven minutes ago that belonged to a boy called Aarav.',
        'I always give them a second one. For nothing. My son says: Papa, this is not a business model. He has a business model. He also has a stomach ulcer.',
        { me: 'Where do they go?' },
        'I have thought about it a good deal. When I was at sea, once, eight hundred miles from anywhere, a balloon came by. Green. It went on past. Nobody said anything. We all put our caps straight.',
      ],
    },
    {
      title: 'The bench', after: 6, say: [
        'They were here again on Sunday. The two of them. Same bench. I took them the balloon, and he wanted to pay.',
        { me: 'And?' },
        'I said: Arun, you have bought fifty-two of these, and you let every one of them go. This one is under guarantee.',
        'She has it at home now, tied to the refrigerator. He told me. He says it is slowly coming down. He says that it is the nicest thing he has ever watched.',
      ],
    },
  ],
  thapar: [
    {
      title: 'By the kilo', say: [
        'Do not touch the green one, it is holding up the row. ...You read?',
        { me: 'I read notices. And the back of the biscuits.' },
        'An honest man. Most of them say Tolstoy, and then their eyes go to the detective stories. Take the detective story! Tolstoy knows. He does not mind.',
        { ask: 'Forty-one years on this pavement. The police have moved me on two hundred times. Each time I come back a little more to the left. In another thirty years I shall be in the cinema. What do you do?', replies: [
          ['“I deliver parcels”', 'Then we are colleagues. I also bring people things that they had not known were missing. Only I do it sitting down.'],
          ['“I am still finding out”', 'Good. Philosophy is there, next to the cookery. Between them they cover it.'],
        ] },
      ],
    },
    {
      title: 'For M.', after: 2, step: 3, next: 'Look for a man called Arun where there are boats: the lake fort', say: [
        { me: 'A songbook. A young man called Arun, about 1991. A button missing.' },
        'I do not know any Arun. Songs of the Silver Screen, volume two, blue cloth, water stain on page forty? THAT I know.',
        { '*': 'He goes straight to one of eleven hundred books, and pulls it out without looking.' },
        'He sold it back to me the year after. He cried on it. That is the water stain. I gave him the full price, which I have never done before or since. My wife still brings it up.',
        { me: '“For M., who will say it is too sad. A.”' },
        'I have sold it nine times. It always comes back. People get to page forty and they return it. A book like that is waiting for somebody.',
        { ask: 'He needed the money for a boat. A share in one. I thought: in Delhi? There is one place. Behind the old fort, in the south. I never went. I had the shop.', replies: [
          ['“It is a bedsheet”', 'It is a shop. The bedsheet is the lease.'],
          ['“I will tell him the book is still here”', 'Tell him that it is four hundred and twenty rupees. ...No. Tell him it is here.'],
        ] },
      ],
    },
    {
      title: 'Rain', say: [
        'Yesterday it rained for six minutes. Do you know how long it takes to save eleven hundred books? Seven minutes.',
        { me: 'What did you lose?' },
        'Self-help, mostly. It could not.',
        'And you will not believe who carried. The man with the lute. The policeman, the one who always moves me on. Two girls with shopping. In a row, like at a fire. The policeman had the poetry. He held it under his shirt.',
        'He came back today. He said: page sixty-two, sir, how does it go on? I said, move me on a little less, and I will tell you.',
      ],
    },
    {
      title: 'Volume two', after: 6, say: [
        'He came himself. White beard. He put four hundred and twenty rupees on the sheet, and then she took it away again and put down three hundred.',
        { me: 'She bargained?' },
        'Like a queen. She said: it has a stain on page forty. I said, madam, THAT is the reason for the price.',
        'So. Now there is a hole in the row. I have left it. When people ask, I say: sold. I have been wanting to say that for thirty-four years.',
      ],
    },
  ],
  arun: [
    {
      title: 'One hour, slowly', say: [
        'The red one or the green one. They are both an hour. The green one is also an hour, but it feels longer. In a good way.',
        { me: 'And that one? Under the cover?' },
        'That one does not go out.',
        { '*': 'He looks at the water for a bit. A duck goes by with six small ducks, in no order.' },
        { ask: 'You row the way people walk in an office. Quick, quick, and then round in a circle. Shall I tell you the secret?', replies: [
          ['“Please”', 'Wait. After every stroke, wait. The boat is still going. Everybody forgets that part, and pulls again.'],
          ['“I like the circle”', 'Then you have already understood it, and there is nothing that I can teach you. Mind the lilies.'],
        ] },
      ],
    },
    {
      title: 'An old handwriting', after: 3, step: 4, next: 'Find Meera, who dances. The craft market has a teacher by that name', say: [
        { me: 'Are you Arun? With the balloon?' },
        { '*': 'He puts down the oar. It takes him a while to find a place for it.' },
        'Nobody has asked me that since there was a different Prime Minister. Four different ones. Who sent you?',
        { me: 'Naseem, in Old Delhi. He says that it is not yet five.' },
        { '*': 'He takes the envelope, and does not open it. He runs his thumb over the two stamps.' },
        'Her troupe left that afternoon. I ran to the station. I had no address, and then I had no train, and then I was ashamed to go back to him. And then it was ten years. It goes very quickly, being ashamed.',
        'So I bought half a boat. I wrote her name on it. The other half belonged to a man called Rakesh, and he was very decent about it.',
        { ask: 'She will be sixty. She will have a whole life, and a kitchen. You cannot bring a person a letter from a boy who sold peanuts.', replies: [
          ['“I bring people things all day. They mostly open the door”', 'Mostly. ...Take it, then. Quickly. Before I start to think, I have been thinking since 1991.'],
          ['“There is a dance teacher at the craft market. Meera”', 'There are ten thousand Meeras in Delhi. I know. I once started to count. ...In blue? You could look whether she wears blue.'],
        ] },
      ],
    },
    {
      title: 'What the ducks know', after: 4, say: [
        'You have been back. You have not said anything. That is all right. I am rowing a little faster than usual, that is all.',
        { me: 'I am still looking.' },
        'My mother used to say that a lake is only a river that has stopped to think. I liked it so much that I have never asked where it was going.',
        'The ducks have moved to the other side. They do that before the weather changes. Or because of the bread. One should not make too much of ducks.',
      ],
    },
    {
      title: 'The third boat', after: 6, say: [
        'You want an hour? The red one, the green one, or the blue one.',
        { me: 'The blue one goes out?' },
        'It turns out that it leaks a little. Thirty-four years I looked after it, and I never knew, because I never put it in the water. She laughed so much that we nearly went over.',
        'She says that it is a good boat. She says it only wants to be used.',
      ],
    },
  ],
  meera: [
    {
      title: 'Left foot', say: [
        'You are standing on the beat. No, stay there, it suits you. But do lift your foot now and then, the others want to have it too.',
        { me: 'I was only watching.' },
        'Nobody only watches. Your shoulder has been dancing for ten minutes, and has not told you.',
        { ask: 'I have taught here for eleven years. Bank managers. Twins. A whole police band. They all say the same thing first. What do you say?', replies: [
          ['“I cannot dance”', 'That one. Thank you. Now that it is out, we have room for your arms.'],
          ['“Where do I put my hands?”', 'Somewhere they would not expect. The rest is counting, and pretending that you are not counting.'],
        ] },
      ],
    },
    {
      title: 'To Meera, who dances', after: 4, step: 5, next: 'India Gate, any evening from tomorrow. Two people and a balloon', say: [
        { me: 'Did you once dance at India Gate? In blue? On planks?' },
        'Four minutes. One of the planks was loose. I had to dance round it. Everybody thought that it was part of the dance, so I have kept it in. ...Why?',
        { '*': 'She reads the envelope. Then she sits down on the edge of the stage, and reads what is in it. It takes a long time. The drummer stops by himself.' },
        'He has spelt my name wrong. Three times. Each time differently.',
        { me: 'I think he was nervous.' },
        'He sold peanuts. He had a button missing. He gave me a paper cone, and I still had the bells on, and I said: I will be back in five minutes. And then the bus went. I looked out of the window until Panipat.',
        { '*': 'She folds it up again, along the old lines.' },
        { ask: 'Two husbands, a daughter, eleven years of twins. And all that time there was post for me. Is he... no. Do not tell me. ...Tell me.', replies: [
          ['“He has a boat. It has your name on it”', 'Of course he has. Of course it has. ...Is that at least spelt properly?'],
          ['“He still has not sewn on the button”', 'Then it is good that I have brought up a daughter and know how. Tell him tomorrow. Tell him six o’clock. And that this time I shall take the metro.'],
        ] },
      ],
    },
    {
      title: 'The loose plank', say: [
        'Do you see that one, at the back? He comes in a tie. Every Friday. He has told his wife that he is at the gym.',
        { me: 'Is he any good?' },
        'Dreadful. He is the best thing in my week. Last Friday he got it right once, by accident, eight beats. He had to sit down.',
        'It is not about being good, you know. If it were, birds would be on the radio.',
      ],
    },
    {
      title: 'Counting', after: 6, say: [
        'He came to a class. In the good shirt. I put him in the back row, next to the tie.',
        { me: 'And?' },
        'No feeling for rhythm at all. None. Thirty-four years on the water, and he counts like a taxi.',
        { '*': 'She is wearing the bells. She has wound something round one of them. It is a bit of blue ribbon.' },
        'I said to him: again on Friday. He said: I will be back in five minutes. I threw a shoe at him.',
      ],
    },
  ],
};

/** What they say when there is nothing new, or he has already had today's. */
export const SMALL_TALK: Readonly<Record<LocalId, readonly string[]>> = {
  naseem: ['Somebody has asked me for a love letter in the form of a spreadsheet. I am doing my best.', 'The bread smells good today. It smells good every day. That is how one gets this shape.', 'Two electricity complaints and a proposal. It is a good Monday. It is not? Then it is a good whatever it is.', 'I am writing to the municipality about the wires. The letter is now older than some of the wires.'],
  harpal: ['The wind is from the river. You can see it in the yellow ones, they are the most honest.', 'A child has asked me whether they are alive. I said, on Sundays.', 'Red goes first. Then the ones with ears. Nobody knows why.', 'You see the arch? In the evening it looks as if somebody had left the oven on.'],
  thapar: ['Somebody has bought the atlas from 1974. He wants to go to Yugoslavia. I have not said anything.', 'Shh. She is on the last page. Let her finish, then I will ask for the money.', 'A young lady has just paid forty rupees for a book with a pressed flower in it. She did not know about the flower. I did.', 'They all photograph the shop. If each of them bought one book, I would have to buy a second sheet.'],
  arun: ['Two people are out there who came for the photographs. They have stopped taking them. That is usually when it starts.', 'The light is good for another ten minutes. After that it is also good, but different.', 'Somebody has lost a shoe in the lake. It is the fourth. All of them are left ones.', 'Sit down, if you like. The jetty does not cost anything.'],
  meera: ['Your knees are apologising. Tell them to stop it.', 'Listen. That is the drummer’s cousin. He is always a little ahead. He was born in the eighth month.', 'The twins have quarrelled. They will dance beautifully today.', 'You can tell from the feet who has had a letter.'],
};

export const STEPS = 6;
const mark = (step: number): string => 'letter:' + step;
/** How far the letter has come: 0 is unopened in its box, 6 is two people on a bench. */
export const letterStep = (state: SimState): number => Array.from({ length: STEPS }, (_, i) => STEPS - i).find(step => foundIt(state, mark(step))) ?? 0;

export const heardFrom = ({ life }: SimState, id: LocalId): number => life.outings.heard[id] ?? 0;
export const talkedToday = ({ life, day }: SimState, id: LocalId): boolean => life.outings.heardOn[id] === day;

/** Chapters come in order, except that one which has to wait for the letter lets the next one past. */
function nextIndex(state: SimState, id: LocalId): number {
  const step = letterStep(state);
  return CHAPTERS[id].findIndex((chapter, i) => !foundIt(state, `told:${id}:${i}`) && step >= (chapter.after ?? 0));
}

export function chapterFor(state: SimState, id: LocalId): Chapter | null {
  const index = nextIndex(state, id);
  if (index < 0 || (talkedToday(state, id) && !urgent(state, id, index))) return null;
  return CHAPTERS[id][index];
}

/** Whoever holds the next piece of the letter does not make him come back tomorrow for it. */
const urgent = (state: SimState, id: LocalId, index: number): boolean => CHAPTERS[id][index].step !== undefined && letterStep(state) > 0;

export function hear(state: SimState, id: LocalId): SimState {
  const index = nextIndex(state, id);
  if (index < 0) return state;
  const { step } = CHAPTERS[id][index];
  const { heard, heardOn } = state.life.outings;
  let next = patchOutings(find(state, `told:${id}:${index}`), {
    heard: { ...heard, [id]: heardFrom(state, id) + 1 }, heardOn: { ...heardOn, [id]: state.day },
  });
  if (step) next = find(next, mark(step));
  return applyEffects(next, { fun: step ? 14 : 8, xp: { charm: step ? 24 : 10 }, stats: { chats: 1 } });
}

/** From the evening after Meera has read it. */
export function reunion(state: SimState): 'waiting' | 'now' | 'done' | null {
  const step = letterStep(state);
  if (step < 5) return null;
  if (step > 5) return 'done';
  const hour = state.minuteOfDay / 60;
  return state.day > (state.life.outings.heardOn.meera ?? 0) && hour >= 17 && hour < 22.5 ? 'now' : 'waiting';
}

export const REUNION: readonly Beat[] = [
  { '*': 'The bench by the canal. A man with a white beard, in his good shirt. All the buttons are on. A woman in blue. Between them, on a string, a balloon.' },
  { me: 'I only wanted to see whether it had arrived.' },
  { '*': 'Arun looks up. He opens his mouth, and then he only moves over a little on the bench, so that there would be room.' },
  { '*': 'Meera says: “You are the delivery.” She says it as if it were a rank.' },
  { '*': 'The lights go on at the arch. Nobody has told them to look, and all three of us look.' },
  { me: 'I should go. I have a train.' },
  { '*': 'She ties something to my wrist. It is the balloon. “We have each other’s number now,” she says. “You take it. It wants to go somewhere.”' },
];

export const reunite = (state: SimState): SimState =>
  applyEffects(markDone(find(state, mark(6)), 'reunion'), { fun: 40, mood: 'happy', xp: { charm: 80 }, stats: { storyScenes: 1 } });

/** What to do next about the letter, for the objectives, and where. */
export function errand(state: SimState): { text: string; place: TripId } | null {
  const step = letterStep(state);
  if (step === 0 || step === STEPS) return null;
  const teller = LOCAL_IDS.find(id => CHAPTERS[id].some(chapter => chapter.step === step))!;
  const next = LOCAL_IDS.find(id => CHAPTERS[id].some(chapter => chapter.step === step + 1));
  const text = CHAPTERS[teller].find(chapter => chapter.step === step)!.next!;
  return { text, place: next ? LOCALS[next].place : 'indiagate' };
}
