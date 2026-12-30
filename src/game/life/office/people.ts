import type { CompanyId } from '../../companies.ts';
import type { Look } from '../../art/people.ts';
import type { SimState } from '../../types.ts';
import { befriend, friendOf, POINTS_PER_HEART, type FriendId } from '../social.ts';
import { patchOffice } from './state.ts';

/** Ways of saying a thing. Every boss has a favourite, in interviews, in meetings and when he asks for a Friday. */
export const MANNERS = {
  honest: 'Honest', exact: 'Exact', bold: 'Bold', funny: 'Funny', smooth: 'Smooth',
} as const;
export type Manner = keyof typeof MANNERS;

export interface Boss {
  name: string;
  /** What each manner is worth with this person, -2 to 2. */
  taste: Partial<Record<Manner, number>>;
  look: Look;
  /** What the corridor says about getting on with them. */
  tip: string;
}

export const BOSSES: Record<CompanyId, Boss> = {
  base: { name: 'Mr. Khurana', taste: { smooth: 2, honest: 1, bold: -1, exact: 0, funny: 0 }, tip: 'Compliment the calendar first', look: { shirt: '#e8e6df', pants: '#23262f', jacket: '#2b3145', tie: '#a5382f', hair: '#8b8784', glasses: true, skin: '#7d4e33' } },
  chai: { name: 'Tanvi', taste: { bold: 2, funny: 1, honest: 1, exact: 0, smooth: -2 }, tip: 'Say it fast and mean it', look: { shirt: '#f0b04a', pants: '#2b2f3a', longHair: true, skin: '#a87048' } },
  metro: { name: 'Dr. Sen', taste: { exact: 2, honest: 1, funny: 0, bold: -1, smooth: -2 }, tip: 'Bring a number. Then the error bar', look: { shirt: '#d9dfe6', pants: '#3a3f55', jacket: '#54657a', hair: '#a19b96', glasses: true, moustache: true, skin: '#96623e' } },
  sector: { name: 'Ms. Rathore', taste: { exact: 2, honest: 2, bold: 0, funny: -1, smooth: -2 }, tip: 'Short sentences. Already on time', look: { shirt: '#ffb22e', pants: '#313544', longHair: true, skin: '#7d4e33' } },
  bharat: { name: 'Wasim', taste: { funny: 2, honest: 2, bold: 1, exact: -1, smooth: -1 }, tip: 'Ask what is for dinner', look: { shirt: '#8c3a34', pants: '#3b3a40', moustache: true, skin: '#cb9a72' } },
  kettle: { name: 'Mr. D’Souza', taste: { smooth: 2, funny: 1, exact: 0, honest: 1, bold: -2 }, tip: 'He has never been in a hurry. Neither are you', look: { shirt: '#e9dfc4', pants: '#5b5244', jacket: '#7b6a4c', tie: '#3f6b4f', hair: '#c9c4bd', glasses: true, skin: '#643d29' } },
  northgate: { name: 'Mr. Chaudhry', taste: { exact: 2, smooth: 1, honest: 0, bold: -1, funny: -2 }, tip: 'Never joke about interest', look: { shirt: '#f1efe8', pants: '#1f2430', jacket: '#1f2430', tie: '#8a6b2c', hair: '#5a5552', skin: '#b97f56' } },
  limitless: { name: 'Ricky', taste: { bold: 2, smooth: 2, funny: 1, honest: -2, exact: -2 }, tip: 'Say “vision”. Do not say “invoice”', look: { shirt: '#ff7ab0', pants: '#e8e6df', jacket: '#fbfbf6', glasses: true, skin: '#dcb491' } },
  papaya: { name: 'Kabir', taste: { funny: 2, bold: 1, honest: 1, exact: 0, smooth: -2 }, tip: 'Lose to him at table football. Barely', look: { shirt: '#3fae8c', pants: '#37314f', hair: '#694629', skin: '#4a2d20' } },
  atlas: { name: 'Ms. Iyer', taste: { exact: 2, bold: 2, smooth: 0, honest: 0, funny: -1 }, tip: 'Three points. Never two, never four', look: { shirt: '#f1efe8', pants: '#2a2f45', jacket: '#39436a', longHair: true, glasses: true, skin: '#643d29' } },
  sunrise: { name: 'Farida', taste: { honest: 2, exact: 1, funny: 1, bold: 0, smooth: -2 }, tip: 'Tell her what went wrong before she finds it', look: { shirt: '#e2c04c', pants: '#59493a', longHair: true, hair: '#3f281f', skin: '#cb9a72' } },
  evening: { name: 'Gloria', taste: { funny: 1, honest: 2, smooth: 1, exact: 0, bold: -1 }, tip: 'Good evening, whatever the time is', look: { shirt: '#6a5aa8', pants: '#26242f', longHair: true, skin: '#96623e' } },
};

/** Human resources, everywhere, always. */
export const NANDINI = { name: 'Nandini, human resources', look: { shirt: '#d9c7e8', pants: '#3a2f45', jacket: '#7c4f7f', longHair: true, skin: '#a87048' } as Look };

export interface Colleague {
  id: string;
  name: string;
  job: string;
  look: Look;
  /** Small talk, in turns. */
  chat: readonly [string, string];
  /** Three pieces of a story, told over lunch as they get to know him. The last one leads somewhere. */
  beats: readonly [string, string, string];
}

const c = (id: string, name: string, job: string, look: Look, chat: Colleague['chat'], beats: Colleague['beats']): Colleague => ({ id, name, job, look, chat, beats });

/** Three to a company. At Skyline Tower the five people at the desks are friends of their own; see life/social.ts. */
export const COLLEAGUES: Record<Exclude<CompanyId, 'base'>, readonly Colleague[]> = {
  chai: [
    c('meher', 'Meher', 'checkout', { shirt: '#c9483f', pants: '#2e2a38', longHair: true, skin: '#cb9a72' },
      ['I fixed the coupon bug. Now it is a coupon feature.', 'If it works, do not look at it.'],
      ['I bake at night. Tanvi thinks I am on call. I am. For bread.', 'I sold eleven loaves from the pantry window. The guard took a cut. In bread.', 'I found a shop to rent. Two years here paid for one oven. Come to the opening. Bring an appetite, not advice.']),
    c('dev', 'Dev', 'deliveries', { shirt: '#5a86b0', pants: '#3a3a42', glasses: true, skin: '#96623e' },
      ['Launch is Friday. It has been Friday since March.', 'My plant died of stand-ups.'],
      ['I have a twin. He works for the competition. We share a bathroom.', 'We agreed never to talk about work. It is very quiet at home.', 'Both companies launched the same button on the same day. Nobody said anything. We had cake.']),
    c('zoya', 'Zoya', 'design', { shirt: '#7f64a8', pants: '#34507a', longHair: true, hair: '#93401f', skin: '#dcb491' },
      ['It is not orange. It is “morning”.', 'He asked me to make the logo bigger. I made everything else smaller.'],
      ['I draw the people who drink our tea. From the bus. They do not know they are famous.', 'A gallery wrote back. They want twelve. I have nine and a photograph of you.', 'You are number twelve. You are holding a cup and looking late. Somebody bought you.']),
  ],
  metro: [
    c('ira', 'Ira', 'surveys', { shirt: '#59b8b0', pants: '#153956', longHair: true, skin: '#7d4e33' },
      ['I asked four hundred people if they fill in surveys. Six answered.', 'The average passenger has 1.9 legs. We are looking into it.'],
      ['I count people for a living and I live alone. Do not make a chart of that.', 'There is a man at gate three who reads the same page every morning. I have a hypothesis.', 'The page is a photograph. He asked if I would like to see the other pages. My sample size is one. I like the sample.']),
    c('omkar', 'Omkar', 'maps', { shirt: '#d6c9a8', pants: '#44403c', skin: '#4a2d20' },
      ['The map is right. The city is late.', 'I put north at the top once. There were complaints.'],
      ['My grandfather drew bus routes by hand. He never owned a watch.', 'I found his map of 1968. One line on it never existed. He used to walk it with my grandmother.', 'I put it on the new map. Very thin, one pixel, no label. Dr. Sen saw it and said nothing for a whole minute.']),
    c('pearl', 'Pearl', 'peer review', { shirt: '#e9a0b8', pants: '#26242f', glasses: true, longHair: true, skin: '#b97f56' },
      ['I have three comments. Two are about the font.', 'Correlation, Aman. Say it with me.'],
      ['I reject my own shopping lists.', 'I wrote a novel. I reviewed it. Not accepted.', 'I sent it anyway, without the reviewer’s comments. They are printing it. There is a mistake on page nine and I have decided to love it.']),
  ],
  sector: [
    c('harjit', 'Harjit', 'loading bay', { shirt: '#4b8b5c', pants: '#3b3a40', moustache: true, cap: '#d08a2e', skin: '#a87048' },
      ['Heavy things at the bottom. It is also advice.', 'Seven forty. You are early. Are you ill?'],
      ['I used to drive. Delhi to Kochi, four days, one cassette.', 'I know every word on that cassette. My wife knows every word and hates it.', 'Our son learned it on the guitar for our anniversary. Side B as well. She cried. She says at the guitar.']),
    c('ruksana', 'Ruksana', 'routes', { shirt: '#d9a432', pants: '#313544', longHair: true, skin: '#cb9a72' },
      ['The straight road is never the short one.', 'Truck six is not lost. Truck six is exploring.'],
      ['I plan routes for forty trucks and I have never left the state.', 'Harjit says I should ride along once. The sea is at the end of route nine.', 'I went. Fourteen hours in a truck full of ketchup. Then the sea. I stood in it with my badge on.']),
    c('toby', 'Toby', 'forklift', { shirt: '#c8a03c', pants: '#2f3540', skin: '#643d29' },
      ['She is not a forklift. She is called Margaret.', 'I can lift an egg with it. Two tonnes, one egg.'],
      ['There is a forklift championship. In a town with one hotel.', 'I need somebody to hold the egg while I practise. You have calm hands.', 'Second place. The man who won uses both levers at once. The egg is on my desk. It has a name now as well.']),
  ],
  bharat: [
    c('sameer', 'Sameer', 'dispatch', { shirt: '#3f8f9a', pants: '#2c3354', skin: '#b97f56' },
      ['The queue is a living thing. Feed it or it bites.', 'I dream in order numbers. Last night 4471 forgave me.'],
      ['I am studying to be a nurse. Mornings. That is why I took the late shift.', 'I practised a bandage on Wasim. He would not take it off for the whole evening.', 'I passed. My last shift is in a month. A man fainted in bay two and I knew what to do, and nobody clapped, and it was perfect.']),
    c('lata', 'Lata', 'radio desk', { shirt: '#d05a7a', pants: '#3b2f45', longHair: true, skin: '#643d29' },
      ['Bay four, bay four, your lunch is at the radio.', 'I know forty drivers by their coughs.'],
      ['I read the news on the radio once. For one day. The other girl had a cold.', 'The drivers ask me for the traffic now. They could look at the phone. They ask me.', 'The city station rang. They heard about the voice that gets trucks home. Two hours a night. I am keeping my Tuesdays here.']),
    c('george', 'George', 'night guard and accounts', { shirt: '#5d7a4f', pants: '#59493a', hair: '#a19b96', moustache: true, skin: '#7d4e33' },
      ['Sign here. And here. And smile, it is for the file.', 'I guard the money and I count it. It behaves.'],
      ['I was a school teacher for thirty years. Mathematics. Everybody is still afraid of me.', 'Wasim was in my class. He copied. He copied from the wrong boy.', 'They named the school’s new library after me. While I am alive! I had to correct the plaque.']),
  ],
  kettle: [
    c('beryl', 'Beryl', 'umbrella claims', { shirt: '#c7b8d8', pants: '#5b5244', longHair: true, hair: '#c9c4bd', glasses: true, skin: '#cb9a72' },
      ['Umbrella left in a taxi. Fourth this week. I send a card.', 'Tea is at three. So is everything else.'],
      ['Forty-one years. I came in for a week, to help with the filing.', 'There is one claim I never closed. A yellow umbrella, 1979. He was so polite.', 'He came in. White hair, still polite. I had it in the cupboard. We have been to the cinema twice.']),
    c('arjun', 'Arjun', 'stamps', { shirt: '#8a9a5e', pants: '#4d4a44', skin: '#96623e' },
      ['Red for no. Blue for yes. Green has been on order since May.', 'I stamped my own holiday form. It is still being looked at.'],
      ['I race snails. It suits the hours.', 'Mr. D’Souza asked for a tip on the third race. He won eleven rupees. He is a changed man.', 'We have a company snail now. She has a badge. She is on time more often than you are.']),
    c('mrs-paul', 'Mrs. Paul', 'archive', { shirt: '#7a3550', pants: '#23262f', longHair: true, hair: '#77726d', skin: '#4a2d20' },
      ['Do not run in the archive. Nobody has, but it is a rule.', 'Your chair belonged to a Mr. Lobo. He would have liked you.'],
      ['Every file here is somebody’s worst Tuesday.', 'I read them at lunch. People lose the strangest things and miss them the same way.', 'I started writing back to them. Just a line. Forty replies so far. One man sent mangoes.']),
  ],
  northgate: [
    c('vivaan', 'Vivaan', 'credit', { shirt: '#e8e6df', pants: '#1f2430', tie: '#2f5fa0', skin: '#dcb491' },
      ['I turned down a loan for a boat. The man lives in a flat.', 'We do not say “no”. We say “not on this occasion”.'],
      ['I am a magician. At weekends. Children’s parties, mostly.', 'Mr. Chaudhry asked where his pen was. It was a reflex. I gave it back from behind his ear.', 'He has asked me to do the annual dinner. With the pen. He practises his surprised face in the lift.']),
    c('shanta', 'Shanta', 'front desk', { shirt: '#f1efe8', pants: '#23262f', jacket: '#2f4a63', longHair: true, skin: '#7d4e33' },
      ['Badge, please. I know who you are. Badge, please.', 'That tie is doing its best.'],
      ['I have a list of everybody who said thank you. It fits on one card.', 'You are on it twice. Do not let it go to your head.', 'The chairman read my card. He is not on it. He came down four floors to fix that.']),
    c('imtiaz', 'Imtiaz', 'fraud', { shirt: '#cfd6df', pants: '#2b2f3a', glasses: true, skin: '#a87048' },
      ['Your cousin has won a lottery. Your cousin has not.', 'I trust everyone. I check anyway.'],
      ['A prince writes to me every month. The same one. We talk about cricket now.', 'He is a student, two streets from here. Eighteen. He spells better than our lawyers.', 'He starts on Monday. On our side. He found four holes before lunch.']),
  ],
  limitless: [
    c('skye', 'Skye', 'chief of vibes', { shirt: '#9be0d0', pants: '#f1efe8', longHair: true, hair: '#c79a55', skin: '#cb9a72' },
      ['We do not have a printer. We have a feeling.', 'Did you get paid? Just asking. In general.'],
      ['Before this I ran a real shop. It had a till.', 'The coffee machine went back today. Ricky says it is on a journey.', 'Two men came to measure the slide. I kept the till, you know. In my mother’s garage. Just in case.']),
    c('neel', 'Neel', 'growth', { shirt: '#e8743b', pants: '#2f3540', skin: '#96623e' },
      ['We grew nine hundred percent. From one to ten. One is my aunt.', 'Is your chair also rented?'],
      ['I asked what we sell. Everybody clapped.', 'I found the investors’ number. It is a pizza place. They were very nice about it.', 'I have applied at the pizza place. They have a product.']),
    c('dolly', 'Dolly', 'reception', { shirt: '#f0c04a', pants: '#3b2f45', longHair: true, skin: '#643d29' },
      ['He is in a meeting. He is under the desk.', 'There is a man here about the rent. I said Thursday.'],
      ['I answer the phone “Limitless”. They say “Is that so”.', 'I write down everything that arrives and everything that leaves. More leaves.', 'Here, a copy of my list. If the door is locked one morning, the labour office will want it. You will want it.']),
  ],
  papaya: [
    c('juno', 'Juno', 'horses', { shirt: '#b25aa0', pants: '#26242f', longHair: true, skin: '#a87048' },
      ['The horse is no longer upside down. The rider is.', 'Rubbing out the sun fixed the frame rate.'],
      ['I hid something in level four. Nobody has found it in three years.', 'Eleven people play this game every night. I read their names. One is called GrandadFour.', 'GrandadFour found it. It was a bench. He wrote that he sits there after work. So we built him a lake.']),
    c('ravi-p', 'Ravi', 'sound', { shirt: '#474a57', pants: '#3b4252', skin: '#643d29' },
      ['Quiet please. I am recording a cucumber.', 'That scream is me. All of them are me.'],
      ['I record this city. Before it changes its mind.', 'I have the last tram bell, a kettle from a closed café, my father locking his shop.', 'I put the shop door in the game. My mother played for one minute and heard him come home.']),
    c('bo', 'Bo', 'testing', { shirt: '#e0c04a', pants: '#34507a', glasses: true, skin: '#dcb491' },
      ['I walked into a wall for six hours. The wall won.', 'It crashes if you are polite to the wizard.'],
      ['I break things. It used to be a problem.', 'My little brother says I play games for money. My father says I play games.', 'My father came by. I showed him the list: 1,204 things that work because of me. He took a photo of it.']),
  ],
  atlas: [
    c('leela', 'Leela', 'slides', { shirt: '#d8504c', pants: '#23262f', longHair: true, skin: '#b97f56' },
      ['Everything is a triangle if you are brave.', 'I have been to nine countries. I have seen nine meeting rooms.'],
      ['In Zurich I bought a cowbell. It is the only thing on my desk that tells the truth.', 'I ring it in my head when somebody says “synergy”. Yesterday I rang it aloud.', 'They promoted me. For candour. The bell has its own chair at the meetings.']),
    c('harold', 'Harold', 'spreadsheets', { shirt: '#cfd6df', pants: '#3a3a42', tie: '#6a5aa8', hair: '#8b8784', glasses: true, skin: '#cb9a72' },
      ['Row 9,000 is where the feelings are.', 'My suitcase has more miles than my shoes.'],
      ['I was home for eleven days last year. My daughter drew me as an aeroplane.', 'I said no to Frankfurt. I said it out loud. Nothing fell down.', 'I coach her football team on Thursdays. We lose. I have never been so well rested.']),
    c('nisha', 'Nisha', 'travel desk', { shirt: '#e0a03a', pants: '#2b3145', longHair: true, skin: '#7d4e33' },
      ['Aisle or window? There is only middle.', 'Your visa photo is legally a face.'],
      ['I book four hundred flights a year. I am afraid of flying.', 'I practise at the airport. I get as far as the bookshop.', 'I went to Jaipur. By air! Forty minutes. I held the hand of a stranger. He is also a client now.']),
  ],
  sunrise: [
    c('hari', 'Hari', 'roofs', { shirt: '#5a86b0', pants: '#59493a', cap: '#f0c04a', skin: '#4a2d20' },
      ['Best office in Delhi. No ceiling.', 'A pigeon has built on panel six. We are working around her.'],
      ['My village had light for two hours a day. I did my homework fast.', 'I sent them eleven old panels. The school runs a fan now. One fan. They write to me about the fan.', 'They invited me to switch on the street lamp. One lamp. The whole village stood under it until midnight.']),
    c('mina', 'Mina', 'batteries', { shirt: '#7fae5a', pants: '#2b2f3a', longHair: true, skin: '#cb9a72' },
      ['Do not lick anything in this room.', 'It is fully charged. I am not.'],
      ['My mother thinks I sell torches.', 'I took her up on a roof. She asked the sun if it was being paid.', 'She has sold nine systems to her prayer group. Farida wants to hire her. She wants my desk.']),
    c('coco', 'Coco', 'permits', { shirt: '#c04a3c', pants: '#44403c', longHair: true, skin: '#96623e' },
      ['Form twelve needs form eleven. Form eleven has retired.', 'I bring sweets to the Permit House. For the honest ones. It confuses the others.'],
      ['One file took me two years. I know the messenger’s children by name.', 'I asked for the rule in writing. The rule did not exist. I framed the letter.', 'They changed the form. Because of us. It has one page now. I nearly missed it.']),
  ],
  evening: [
    c('alan', 'Alan', 'phones', { shirt: '#6f97b5', pants: '#3b4252', skin: '#a87048' },
      ['We are all called Alan. I am actually called Alan.', 'Have you tried turning it off? No, madam, the machine.'],
      ['An old lady in Ohio rings every night. Nothing is broken.', 'She has a cat, a garden and a son who is busy. I know the cat’s diet.', 'She rang to say the son visited. Then she asked how I was. In four years nobody had asked. I told her.']),
    c('tess', 'Tess', 'night training', { shirt: '#d9705a', pants: '#26242f', longHair: true, skin: '#643d29' },
      ['Smile. They can hear it. They can also hear chewing.', 'My day starts when the birds stop.'],
      ['I learned eleven accents for this job. My mother has asked me to pick one.', 'The local theatre needed a voice. I played the storm. And the ship. And the widow.', 'We open on Sunday night. My night off. There are two rows. Sit in the first and look rescued.']),
    c('joy', 'Joy', 'complaints', { shirt: '#4b8b5c', pants: '#2f3540', longHair: true, glasses: true, skin: '#dcb491' },
      ['Somebody shouted at me in capitals. By voice.', 'I put them on hold with the nice song.'],
      ['I keep the apologies. The real ones, that people ring back to make.', 'There are thirty-one. I play them on bad days.', 'You are on it, you know. The day you took my angry man so I could go home. Number thirty-two.']),
  ],
};

export const BASE_FRIENDS = ['priya', 'rohit', 'neha', 'imran', 'kavya'] as const satisfies readonly FriendId[];
const isFriend = (id: string): id is typeof BASE_FRIENDS[number] => (BASE_FRIENDS as readonly string[]).includes(id);

export const colleaguesAt = (company: CompanyId): readonly Colleague[] => company === 'base' ? [] : COLLEAGUES[company];

export const colleague = (id: string): Colleague | undefined => Object.values(COLLEAGUES).flat().find((one) => one.id === id);

const NAMES: Record<typeof BASE_FRIENDS[number], string> = { priya: 'Priya', rohit: 'Rohit', neha: 'Neha', imran: 'Imran', kavya: 'Kavya' };
export const nameOf = (id: string): string => isFriend(id) ? NAMES[id] : colleague(id)?.name ?? id;

/** The people he shares a room with. */
export const roommates = (company: CompanyId): string[] => company === 'base' ? [...BASE_FRIENDS] : COLLEAGUES[company].map(({ id }) => id);

/** 0 to 10, on the same scale as friends elsewhere. */
export const warmth = (state: SimState, id: string): number =>
  Math.min(10, Math.floor((isFriend(id) ? friendOf(state, id).points : state.life.office.people[id] ?? 0) / POINTS_PER_HEART));

export function warm(state: SimState, id: string, points: number): SimState {
  if (isFriend(id) || id === 'boss') return befriend(state, id, points);
  const before = state.life.office.people[id] ?? 0;
  return patchOffice(state, { people: { ...state.life.office.people, [id]: Math.max(0, Math.min(1000, before + points)) } });
}

/** Tells the next part of their story, if he knows them well enough to hear it. */
export function nextBeat(state: SimState, id: string): string | null {
  const told = state.life.office.beats[id] ?? 0;
  const beat = colleague(id)?.beats[told];
  return beat && warmth(state, id) >= told ? beat : null;
}

export const tellBeat = (state: SimState, id: string): SimState =>
  patchOffice(state, { beats: { ...state.life.office.beats, [id]: (state.life.office.beats[id] ?? 0) + 1 } });
