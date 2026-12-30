import type { TripId } from '../../life/outings/places.ts';

export interface Line { stops: readonly [string, string]; end: string; /** Under the ground from the second stop on. */ deep: boolean }
export const LINES: Readonly<Record<TripId, Line>> = {
  chandni: { stops: ['RAJOURI GARDEN', 'CONNAUGHT PLACE'], end: 'OLD DELHI', deep: true },
  indiagate: { stops: ['TILAK NAGAR', 'CONNAUGHT PLACE'], end: 'INDIA GATE', deep: true },
  cp: { stops: ['TILAK NAGAR', 'RAJOURI GARDEN'], end: 'CONNAUGHT PLACE', deep: true },
  hauzkhas: { stops: ['PALAM', 'VASANT VIHAR'], end: 'LAKE FORT', deep: false },
  dillihaat: { stops: ['RAJOURI GARDEN', 'CONNAUGHT PLACE'], end: 'CRAFT MARKET', deep: true },
};
export const HOME_STOP = 'UTTAM NAGAR';

/** What the ceiling has to say. */
export const CEILING = [
  'Please mind the gap. There is no gap. We are all standing in it.', 'Do not sit on the floor of the train. The floor is for standing people.', 'If you see something unusual, please look at it for less long.', 'Kindly allow passengers to alight. Kindly. Allow. Thank you.',
  'Playing music in the train is not allowed. Yes, that is also music.', 'Doors will open on the left. Your left. The other left.',
] as const;

/** Two people, not talking to him. */
export const HEARD: readonly (readonly [string, string])[] = [
  ['He said that he was five minutes away.', 'Was he?', ], ['I have joined a gym.', 'How is it?'], ['I told her that I am not ready for a commitment.', 'She asked whether you wanted a bag, Rohit.'],
  ['We have named the baby after my grandfather.', 'And after the wifi?'], ['The doctor says I should walk more.', 'So why are we sitting?'], ['Do you know anybody who understands tax?', 'My uncle. He is in prison.'],
  ['My son lives in Canada now.', 'Does he eat?'], ['I have been on this train since Monday.', 'It is Monday.'], ['She has read my message.', 'She may be a slow writer.'], ['I am giving up sugar.', 'Is that a sweet?'],
  ['The new boss wants us to be a family.', 'Does he know my family?'], ['I got off at the wrong station once.', 'And?', ], ['Mangoes are at two hundred.', 'Then we shall look at them.'],
];
/** The third sentence of the few talks that have one. */
export const THEN: Readonly<Record<number, string>> = { 0: 'He was at home. In the bath.', 1: 'It is very far away.', 11: 'I married her.' };

export interface Sight { look: string; frames: readonly number[]; words: string }
/** Things on roofs. They are there for three seconds, and then they are a story. */
export const SIGHTS: readonly Sight[] = [
  { look: 'cow-white', frames: [0, 1], words: 'There is a cow on the third floor. There are no stairs that a cow would like.' }, { look: 'peacock', frames: [0, 1], words: 'A peacock, on a water tank, with everything open. For nobody. For me.' },
  { look: 'boy', frames: [13, 0], words: 'Cricket on a roof. Four floors down there is a boy whose whole job is the ball.' }, { look: 'uncle', frames: [13, 13, 0], words: 'An old man is waving to every train. I waved back. He pointed at me. We have a thing now.' },
  { look: 'sareeRed', frames: [14, 0], words: 'She was dancing alone between the washing. She saw us. She did not stop.' }, { look: 'monkey', frames: [0, 1, 2], words: 'A monkey in somebody’s armchair, reading somebody’s newspaper. The right way up.' },
  { look: 'dog-cream', frames: [0, 1], words: 'A dog on a roof has barked at the train and the train has left. It wins every six minutes.' }, { look: 'jogger', frames: [13, 9, 10], words: 'He runs in circles on a roof of eight metres. He must know both of his neighbours very well.' },
];
/** Under the ground there is only one thing to see. */
export const MIRROR = 'In the black glass there is a man in my shirt. He looks as if he knew where he was going.';

export const STUMBLES = ['Sorry! That was physics.', 'I am so sorry. Was that your foot? It was also mine.', 'We have met now. I am Aman.', 'Sorry. I am usually vertical.'] as const;
export const TRODDEN = ['Hold on to something. Not me.', 'It is all right. I have another one.', 'Son, there is a pole.', 'First time?'] as const;
export const THANKS = { gave: 'Live long, son. And eat something.', asked: 'She has a seat. He has his headphones round his neck and a red ear.' } as const;
export const FRIENDLY = ['I always count the water tanks. I have never got past sixty.', 'Look at nobody. Read the map. That is how you survive the metro.', 'If we get separated, I am the one who is lost.', 'Last time I missed the stop because of a book. It was not even good.'] as const;
