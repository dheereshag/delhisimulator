import type { SimState } from '../../types.ts';
import { advanceMinutes } from '../../simulation.ts';
import { applyEffects, type Effects } from '../effects.ts';
import { HOUSES } from './houses.ts';
import { didToday, hasRead, keepRead, memberOf, once, patchGym } from './membership.ts';

export const PEOPLE = {
  hari: 'Hari', meenakshi: 'Meenakshi', bunty: 'Bunty', tanvi: 'Tanvi', kunal: 'Kunal', vicky: 'Vicky', farah: 'Farah',
  zoya: 'Zoya', harish: 'Harish', leela: 'Dr Nair', joseph: 'Joseph', shoes: 'Anaya',
} as const;
export type PersonId = keyof typeof PEOPLE;

export interface Reply {
  text: string;
  /** What they say to it. */
  back: string;
  effects?: Effects;
  minutes?: number;
  manners?: number;
  /** Something he now has or knows, kept with the small print. */
  keeps?: string;
}
export interface Scene { needs?: (state: SimState) => boolean; says: string; replies: readonly Reply[] }

const sets = ({ life: { gym } }: SimState): number => Object.values(gym.clean).reduce((sum, n) => sum + n, 0);
const visits = (house: keyof typeof HOUSES) => (state: SimState): number => state.life.gym.visits[house] ?? 0;
const scenesOf = (state: SimState, person: PersonId): number => state.life.gym.scenes[person] ?? 0;

const nod = (text: string, back: string, manners = 1): Reply => ({ text, back, manners, effects: { fun: 3 } });

/** In order, one a day. Nobody tells everything the first time. */
export const SCENES: Partial<Record<PersonId, readonly Scene[]>> = {
  hari: [
    { says: 'You look at the bar as if it might be rude. This one was a balcony. Third floor, facing the drain. Now it is useful.', replies: [
      nod('And the bench?', 'School gate. It still wants to swing.'), nod('Is it safe?', 'I have welded for forty years. I have ten fingers. Count them. I will wait.'),
    ] },
    { needs: state => sets(state) >= 3 && visits('popular')(state) >= 2, says: 'You are going to ask why I always stop at ten. Everybody asks. They think I cannot count.', replies: [
      { text: 'Can you?', back: 'My wife counted for me. Every evening, sitting on that wall. I never stopped by myself, so she stopped me, at ten. Then she laughed. It has been four years. I get to ten and I wait for it.', effects: { fun: 4, xp: { charm: 4 } }, manners: 5 },
      { text: 'I like tens', back: 'So did she. My wife. She sat on that wall and counted, and at ten she laughed. Four years now. I still get to ten and wait.', effects: { fun: 4, xp: { charm: 4 } }, manners: 5 },
    ] },
    { needs: state => sets(state) >= 10 && visits('popular')(state) >= 5, says: 'Stand there. I am going to lift, and you do not have to say anything. Seven. Eight. Nine. Ten.', replies: [
      { text: 'Eleven', back: 'Eleven. … Twelve. … She would say I was showing off. She would be right. Go and train. There is iron in my eye.', effects: { fun: 16, xp: { fitness: 20, charm: 10 }, mood: 'happy' }, manners: 15 },
      { text: 'Say nothing', back: 'Ten. Yes. That is where it stops. Thank you for standing there. Some other day, perhaps you will count.', effects: { fun: 6 }, manners: 5 },
    ] },
  ],
  meenakshi: [
    { says: 'That was nine. You told him ten. I taught mathematics for thirty-one years, so please do not look at me like that.', replies: [
      nod('Nine, then', 'Good. An honest nine is worth more than a hopeful ten.', 3), nod('It felt like ten', 'It always does. That is what the tenth one is for.'),
    ] },
    { needs: state => visits('popular')(state) >= 2, says: 'There is a hill with 412 steps. My sister and I climb it every spring. Last year we stopped at 260 and said that the view was good. It was a view of a car park.', replies: [
      nod('So you lift', 'So I lift. A step is a squat that goes somewhere.', 2), nod('Is there a lift?', 'There is a rope car. My sister suggested it. We did not speak until Thursday.'),
    ] },
    { needs: state => visits('popular')(state) >= 3, says: 'Put ten more on, please. Five on each side. My son telephones at eight, and I would like to be finished before he worries.', replies: [
      { text: 'Load it for her · 5 min', back: 'Thank you. Now watch my back and tell me if it bends. … It did not. I know. I wanted you to see it.', minutes: 5, effects: { fun: 6, xp: { smarts: 5 } }, manners: 6 },
      nod('Are you sure?', 'I have checked the arithmetic. Have you?'),
    ] },
    { needs: state => scenesOf(state, 'meenakshi') >= 3 && state.day - (state.life.gym.did['talk:meenakshi'] ?? 0) >= 7, says: '412. I counted every one. My sister counted 411, so we have to go again. Here, these are from the shop at the top. There was a shop at the top.', replies: [
      { text: 'Take one', back: 'Take two. You held the plates.', effects: { hp: 6, fun: 14, xp: { smarts: 10 }, mood: 'happy' }, manners: 6 },
      { text: 'What was the view like?', back: 'We were too tired to look. We looked at each other. Take a sweet.', effects: { hp: 6, fun: 14, xp: { charm: 10 }, mood: 'happy' }, manners: 6 },
    ] },
  ],
  bunty: [
    { says: 'New people ask me how long I have been trying to lose it. I am not the before photo. I am the photo.', replies: [
      nod('How much do you bench?', 'One hundred and forty. I also make the best lentils in west Delhi. People only ever ask one of the two.', 2), nod('It is a good photo', 'Frame it.', 3),
    ] },
    { needs: state => sets(state) >= 2, says: 'I cook for six hundred people at a time. Do you know what a pot for six hundred weighs? Nobody has ever asked if I can lift it. They just say, Bunty, the pot.', replies: [
      nod('What does it weigh?', 'A hundred and ten, with the lid. The lid is ceremonial.', 2), nod('Bunty, the pot', 'You will fit in here.', 2),
    ] },
    { needs: state => sets(state) >= 8, says: 'My doctor says my heart is excellent. He says it with surprise, every time. One day I would like him to say it as if it were news about a heart.', replies: [
      { text: 'Good news about a heart', back: 'See? It is not difficult. Come here. Eggs. I am paying, and I peel them as well.', effects: { hp: 5, fun: 10 }, manners: 5 },
      { text: 'Doctors', back: 'He is a good man. He has eaten my lentils. Come, have an egg, I am paying.', effects: { hp: 5, fun: 8 }, manners: 3 },
    ] },
  ],
  tanvi: [
    { says: 'Kunal will ask what you want to look like. I ask what you want to be able to do.', replies: [
      nod('Carry a gas cylinder upstairs', 'That is a squat, a deadlift and a neighbour who holds the door. We can do that.', 2), nod('Not be tired by four o’clock', 'That is walking, sleeping and lunch. I can help with one of them.', 2), nod('I do not know yet', 'Best answer today. Start light and find out.', 3),
    ] },
    { needs: state => visits('fittown')(state) >= 2, says: 'About the big tub on the desk. I am supposed to recommend it. I took a spoon of it home and put it in the oven.', replies: [
      { text: 'What happened?', back: 'It rose. It is flour. With a picture of a bull. Eat eggs, eat lentils. You did not hear it from me, but do say it loudly near the desk.', keeps: 'flour', effects: { fun: 8, xp: { smarts: 5 } }, manners: 3 },
      { text: 'Was it good?', back: 'As a flatbread, excellent. As protein, it is flour. With a picture of a bull. Eat eggs.', keeps: 'flour', effects: { fun: 8, xp: { smarts: 5 } }, manners: 3 },
    ] },
    { needs: state => sets(state) >= 8, says: 'I was second in the district once. Clean and jerk. The girl who won was simply better. We write to each other. She drives a crane now.', replies: [
      { text: 'Do you miss it?', back: 'I miss the quiet, just before. And then I come in at two, when it is only the women’s hours, and somebody lifts her own weight for the first time. It is the same quiet.', effects: { fun: 12, xp: { charm: 8 } }, manners: 5 },
      { text: 'Second is good', back: 'Second is very good. It took me nine years to say so. Now go and put a bit more on that bar.', effects: { fun: 12, xp: { fitness: 12 } }, manners: 5 },
    ] },
  ],
  vicky: [
    { says: 'Arms on Monday. Arms on Tuesday. On Wednesday I rest the arms by looking at them.', replies: [
      nod('And legs?', 'Legs are under a table most of the day. Who is going to see them?'), nod('They are good arms', 'They are, aren’t they? The left one is called Tuesday.', 2),
    ] },
    { needs: state => visits('fittown')(state) >= 2, says: 'Can I say something? I am a bit scared of the squat rack. I went down once and stayed there. I told everybody I was stretching.', replies: [
      { text: 'I will stand behind you', back: 'With the phone off? … All right. Ask me when you have a moment. Before I have a moment.', keeps: 'vicky', effects: { fun: 6 }, manners: 5 },
      { text: 'Everybody has been down there', back: 'Everybody? Even her? … Fine. Stand behind me some time. No filming.', keeps: 'vicky', effects: { fun: 6, xp: { charm: 4 } }, manners: 5 },
    ] },
    { needs: state => scenesOf(state, 'vicky') >= 2 && (state.life.gym.clean.vicky ?? 0) >= 3, says: 'My legs and I have been introduced. We walked home together. I took the stairs down backwards, but I took them.', replies: [
      nod('And the video?', 'There is no video. I keep wanting to tell people, and then I just know it instead. Is that normal?', 6), nod('What are they called?', 'Wednesday and Thursday. The week is filling up.', 6),
    ] },
  ],
  leela: [
    { says: 'Sorry. I am not good at talking at this hour. Eleven hours on my feet, and I come here to walk. Do not tell my patients.', replies: [
      nod('I could not sleep', 'Then you are in the right place. Nobody here can. It is quite restful.', 2), nod('I will tell nobody', 'Good. The belt goes nowhere. After tonight, that is exactly how far I want to go.', 3),
    ] },
    { needs: state => scenesOf(state, 'leela') >= 1, says: 'We did not lose anybody tonight. It does not happen every night. I wanted to say it to somebody who would not ask me questions.', replies: [
      { text: 'Walk next to her · 10 min', back: 'Thank you. That was the right number of words.', minutes: 10, effects: { fun: 10, energy: 4 }, manners: 6 },
      { text: 'Nod', back: 'Yes. Exactly that.', effects: { fun: 8 }, manners: 6 },
    ] },
  ],
  harish: [
    { says: 'Good evening. Your card, please. Thank you. I guard the door from ten to six, and between one person and the next I am a candidate for the civil service.', replies: [
      nod('How is it going?', 'I failed by four marks. Then by two. On that evidence I pass this year. Ask me a question some time, the book is open.', 2), nod('Do you ever sleep?', 'From nine until three. I dream in multiple choice.'),
    ] },
    { needs: state => (state.life.gym.scenes.asked ?? 0) >= 6, says: 'The list came out at midnight. I read it at the desk, standing up. My number is on it. I looked three times. Then I let four people in without asking for a card.', replies: [
      { text: 'Congratulations, sir', back: 'Sir. … Nobody has ever said that in this direction. You asked me the one about the train. It came up. It really came up.', effects: { fun: 20, xp: { smarts: 25, charm: 10 }, mood: 'happy' }, manners: 15 },
      { text: 'Shake his hand', back: 'You asked me the one about the train. It came up. I nearly laughed in the hall. I will still be on the door until spring. They have not found anybody who likes nights.', effects: { fun: 20, xp: { smarts: 25, charm: 10 }, mood: 'happy' }, manners: 15 },
    ] },
  ],
  joseph: [
    { says: 'I bake. The ovens are warm at half past five, and the dough wants somebody who is already awake. This is me getting already awake.', replies: [
      nod('What do you bake?', 'Two hundred white and forty brown. The forty are for people who come here.', 2), nod('Good morning, then', 'Is it? I never know which one to say. Good.', 2),
    ] },
    { needs: state => scenesOf(state, 'joseph') >= 1, says: 'Wait. I have the first one with me. It is ugly. The first one is always ugly, so we eat it ourselves.', replies: [
      { text: 'Break it in half', back: 'Now it is two good ones.', effects: { hp: 5, fun: 10 }, manners: 4 },
    ] },
  ],
};

/** What they say when there is nothing in particular to say. */
export const LINES: Record<PersonId, readonly string[]> = {
  hari: ['The radio knows one station. The station knows four songs.', 'Rust is only iron that has been left alone too long. Come more often.', 'Rest is part of it. I weld a joint and then I leave it. Same thing.'],
  meenakshi: ['Your third one was crooked. The other seven were lovely.', 'My son thinks I am at the library.', 'Breathe out on the way up. In on the way down. The rest is decoration.'],
  bunty: ['Plates go back where they live. They get lonely.', 'After this, a wedding. Eight hundred. The groom is eating salad.', 'Somebody asked if I was the trainer’s father. He is older than me.'],
  tanvi: ['Slower down than up. That is the whole secret, and it is free.', 'If it hurts in a joint, stop. If it hurts in your pride, carry on.', 'Two until five is women’s hours. It is the best three hours we have.'],
  kunal: ['We have an offer today. We had it yesterday as well, but today you are here.', 'The mirrors are slim. I mean that they are thin mirrors.', 'A hundred machines! Some are in the plural.'],
  vicky: ['Can you see it? From there? What about from there?', 'I would do legs, but these are new trousers.', 'My phone is full. It is all this arm.'],
  farah: ['She has headphones in. It is a complete sentence.'],
  zoya: ['Welcome. The water is water.', 'Everything is in the contract.', 'We do not have offers. We have a price.'],
  harish: ['The camera sees everything. I see the camera.', 'Three in the morning is the honest hour. Nobody comes to be seen.', 'If you leave before six, sleep is still a plan.'],
  leela: ['I am only walking. If I stop, I will have to think of dinner.', 'Drink some water. That was not advice, it was a reflex.'],
  joseph: ['Dough and shoulders. Warm them slowly.', 'You smell nothing yet. Wait until six.'],
  shoes: ['These are not for running. These are for before running.', 'Could you stand a little to the left? No, out of it. Thank you.', 'I have been here since ten. I have not been warm yet.'],
};

/** What is next with somebody today, if there is anything. */
export function sceneWith(state: SimState, person: PersonId): Scene | null {
  if (didToday(state, `talk:${person}`)) return null;
  const scene = SCENES[person]?.[scenesOf(state, person)];
  return scene && (scene.needs?.(state) ?? true) ? scene : null;
}

export const mannersBy = (state: SimState, points: number): SimState =>
  patchGym(state, { manners: Math.max(0, Math.min(100, state.life.gym.manners + points)) });

/** The same small decency counts once a day. */
export const kindly = (state: SimState, id: string, points: number): SimState => didToday(state, id) ? state : once(mannersBy(state, points), id);

export function say(state: SimState, person: PersonId, { effects = {}, minutes = 0, manners = 0, keeps }: Reply): SimState {
  const { scenes } = state.life.gym;
  const later = minutes ? advanceMinutes(state, minutes) : state;
  const next = once(patchGym(mannersBy(applyEffects(later, effects), manners), { scenes: { ...scenes, [person]: scenesOf(state, person) + 1 } }), `talk:${person}`);
  return keeps ? keepRead(next, keeps) : next;
}

/** Hari gets past ten once somebody has helped him to. */
export const pastTen = (state: SimState): boolean => scenesOf(state, 'hari') >= 3;

/** People who are decent get a hand on the bar without asking. */
export const FRIEND_OF_THE_HOUSE = 60;
export const saved = (state: SimState): boolean => state.life.gym.manners >= FRIEND_OF_THE_HOUSE;

/** Dr Nair writes letters the way other people open doors. */
export const wantsLetter = (state: SimState): boolean => scenesOf(state, 'leela') >= 2 && !hasRead(state, 'letter') && memberOf(state, 'twentyfour') !== undefined;

// --- The book on the night desk ---

export interface Question { asks: string; answers: readonly [right: string, ...wrong: string[]] }

export const QUESTIONS: readonly Question[] = [
  { asks: 'A train 120 metres long passes a pole in six seconds. How fast is it going?', answers: ['20 metres a second', '12 metres a second', 'It is a pole. It does not care'] },
  { asks: 'Which planet has the shortest year?', answers: ['Mercury', 'Venus', 'Mars'] },
  { asks: 'Two, six, twelve, twenty. What comes next?', answers: ['Thirty', 'Twenty-eight', 'Another twenty'] },
  { asks: 'Fifteen percent of 240?', answers: ['36', '24', '60'] },
  { asks: 'What is a quorum?', answers: ['The fewest people a meeting needs', 'A meeting that never ends', 'The person who writes it down'] },
  { asks: 'Water boils on top of a high mountain. Is it hotter or cooler than at home?', answers: ['Cooler', 'Hotter', 'The same, but with a view'] },
  { asks: 'Which organ of the body is the largest?', answers: ['The skin', 'The liver', 'The ego'] },
  { asks: 'Who was the first woman to win a Nobel Prize?', answers: ['Marie Curie', 'Mother Teresa', 'Pearl Buck'] },
];

export const questionOf = (state: SimState): Question => QUESTIONS[(state.life.gym.scenes.asked ?? 0) % QUESTIONS.length];
export const mayAsk = (state: SimState): boolean => scenesOf(state, 'harish') === 1 && !didToday(state, 'quiz');

export function quiz(state: SimState, right: boolean): SimState {
  const { scenes } = state.life.gym;
  const next = applyEffects(state, right ? { fun: 5, xp: { smarts: 8 } } : { fun: 3, xp: { smarts: 3 } });
  return once(patchGym(next, { scenes: { ...scenes, asked: (scenes.asked ?? 0) + 1 } }), 'quiz');
}
