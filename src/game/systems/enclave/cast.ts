import { POSE } from '../../art/landmarks/folk.ts';
import type { Spot } from '../../art/enclave/plan.ts';
import { isJacketDay, isOpenDay } from '../../life/enclave.ts';
import { finished, playsInLane, stage } from '../../life/enclave/stories.ts';
import type { SimState } from '../../types.ts';
import type { Facing } from './figure.ts';
import type { Who } from './stories/types.ts';

/** Where somebody is for part of the day. */
export interface Post extends Spot { from: number; to: number; pose?: number; face?: Facing; when?: (state: SimState) => boolean }

interface Person {
  name: string;
  /** Out on the avenue. People in shops are listed with their shops. */
  posts?: readonly Post[];
  /** What they say when there is nothing to do or tell, one a day and then the next. */
  chatter: readonly string[];
}

const { sit, bend } = POSE;
const [ALWAYS, DAY] = [[0, 1440], [390, 1260]] as const;
const always = { from: ALWAYS[0], to: ALWAYS[1] };
const daytime = { from: DAY[0], to: DAY[1] };
const chairs = (state: SimState): boolean => finished(state, 'union');
const noChairs = (state: SimState): boolean => !chairs(state);

/** Breaks are at midday and before supper, standing up, until they are not. */
const onBreak = (x: number, y: number, seat: Spot): Post[] => [[740, 860], [1010, 1080]].flatMap(([from, to]) => [
  { from, to, x, y, when: noChairs }, { from, to, ...seat, pose: sit, when: chairs },
]);

export const CAST: Record<Who, Person> = {
  mahipal: {
    name: 'Mahipal Singh, guard', posts: [{ ...always, x: 100, y: 207, face: 'left' }],
    chatter: ['I read shoes. Faces can be rehearsed.', 'A gentleman once told me that he was nobody. He was let in at once. Nobody here ever admits it.', 'I live two streets from you. I take my cap off at the corner, and then I am a person.', 'In the army I guarded a bridge. The bridge said thank you more often.'],
  },
  rukmini: {
    name: 'Rukmini, staff entrance', posts: [{ ...daytime, x: 66, y: 357 }],
    chatter: ['In, out, name, reason. I have forty thousand reasons in these books. Hunger is most of them.', 'Two gates. The dust does not know which one to use, so it uses both.', 'You may lean. It is not in the rules, so it is not against them.'],
  },
  hemlata: {
    name: 'Hemlata', posts: onBreak(262, 356, { x: 218, y: 356 }),
    chatter: ['I clean eleven rooms. Four people live in them, and three of those rooms have never met a person.', 'They pay on time here. I say it because it is true. The rest I say because it is also true.', 'My daughter wants to be a judge. I said, start with your brother.'],
  },
  savita: {
    name: 'Savita', posts: onBreak(282, 360, { x: 226, y: 356 }),
    chatter: ['Today we polished the taps. Nobody has used the taps. They are shining for themselves.', 'Kevin has a coat for rain and a coat for looking at rain.'],
  },
  joyce: {
    name: 'Joyce', posts: [...onBreak(244, 361, { x: 232, y: 357 }), { from: 930, to: 1010, x: 664, y: 344, when: state => !playsInLane(state) }],
    chatter: ['He asked for a brother for his birthday. They bought him a second machine.', 'I send money home, and pictures of the fountain. My mother asks who drinks from it.'],
  },
  bashir: {
    name: 'Bashir', posts: [{ from: 480, to: 1290, x: 1146, y: 204 }],
    chatter: ['Number 3 sold his boat. He has told everybody that he lent it.', 'The fountain is turned off for one hour on Wednesdays, and thirty families ask each other whether they have heard something.', 'I have never been lost, only early.', 'If you want to know what a house is like, ask when the driver eats.'],
  },
  pearls: {
    name: 'Mrs. Talwar, and Kevin', posts: [{ from: 480, to: 740, x: 446, y: 322 }, { from: 960, to: 1130, x: 446, y: 322 }],
    chatter: ['Kevin does not eat after six. Nobody ordered it. He believes in it.', 'He was the last of his litter, and so was I. We do not discuss it.', 'Is that a real dog in your lane? I mean, does he do it by himself?'],
  },
  arnav: {
    name: 'Arnav', posts: [{ from: 930, to: 1110, x: 636, y: 352, when: state => state.day % 7 !== 0 && !playsInLane(state) }, { from: 600, to: 1110, x: 636, y: 352, when: state => state.day % 7 === 0 && stage(state, 'cricket') !== 3 }],
    chatter: ['The machine bowls at a hundred and ten. It never gets tired, and it never says anything.', 'I have a coach for my left elbow.'],
  },
  rohan: {
    name: 'Rohan, founder', posts: [{ from: 560, to: 1140, x: 508, y: 206, pose: sit }],
    chatter: ['I am pre-revenue. My landlord calls it something else.', 'The coffee here is five hundred. I make it last until the battery goes.'],
  },
  sen: {
    name: 'Dr. Sen', posts: [{ from: 1050, to: 1140, x: 1398, y: 206 }],
    chatter: ['Four more minutes. Then I shall go in and be delightful.', 'I like this kerb. It has never asked me for a second opinion.'],
  },
  irfan: {
    name: 'Irfan, valet', posts: [{ from: 600, to: 1380, x: 980, y: 205 }],
    chatter: ['I have driven every great car in the world. Forty metres.', 'A gentleman asked me what I drive at home. I said, a bargain.', 'You learn a man from his seat. The short ones sit high, and the unhappy ones sit close.'],
  },
  lakhan: {
    name: 'Lakhan, caddie', posts: [{ from: 390, to: 1110, x: 1436, y: 330 }],
    chatter: ['Twenty-six years I have carried the clubs. I know every blade by name, and none of them has heard my swing.', 'The ball does not know what the shoes cost. It is the only one here.'],
  },
  devi: {
    name: 'Devi, at the stable', posts: [{ from: 390, to: 1110, x: 1684, y: 326 }],
    chatter: ['His name is Tax Refund. He came eleven years late, and everybody had stopped expecting him.', 'He bites one person a year. This year is still free.'],
  },
  qadir: {
    name: 'Qadir', posts: [{ from: 800, to: 910, x: 34, y: 364, when: ({ day }) => isJacketDay(day) }],
    chatter: ['Do not lean on the jackets. Lean on me, I am already creased.', 'This cloth is so good that I wash my hands before I think about it.'],
  },
  ambika: { name: 'Ambika Rao', chatter: ['We do not have sizes. We have opinions.', 'Black is not a colour. It is a payment plan.', 'You may touch everything. The linen likes to be asked.'] },
  shirin: {
    name: 'Mrs. Shirin Vaid', posts: [{ from: 480, to: 600, x: 1206, y: 199 }, { from: 1050, to: 1140, x: 1206, y: 199 }],
    chatter: ['Rain by evening. Mr. Pinto has closed his petals. He was the same with letters.', 'I say good morning to a hundred people before breakfast. It is a great help with number one hundred and one.', 'One cannot hurry an orchid. My husband tried it with me.'],
  },
  rebello: { name: 'Mr. Rebello, secretary', chatter: ['The clock is right twice a day, which is better than the committee.', 'There is a jacket behind the door for gentlemen who arrived as themselves.', 'We are not exclusive. We are merely full.'] },
  gavel: { name: 'Tara Gavel', chatter: ['There were sons. They went into cement. I kept the hammer.', 'A thing is worth what two people want. If one person wants it, it is only furniture.', 'Do sit still. It is cheaper.'] },
  nina: { name: 'Nina Gavel', chatter: ['Mother sells things. I find out what they were.', 'That one is genuine. It is not good, but it is genuinely not good.'] },
  nandini: { name: 'Nandini, baker', chatter: ['The loaf in the middle is called Fitzgerald. He is all crust.', 'We open at eight. I start at two. That is what the price is.', 'My mother says that it is flour and water. She is right, and it took me nine years.'] },
  percival: { name: 'Percival, head waiter', chatter: ['Would sir care to see the menu? It has no prices on it. That is the price.', 'We have eleven spoons. One of them is only there to be the wrong one.'] },
  ines: { name: 'Ines, at the spa', chatter: ['Breathe in. That one was included.', 'People come in here with a phone under each ear.'] },
  sol: { name: 'Sol, at the bar', chatter: ['Nothing up here has alcohol in it, and nobody has ever noticed. It is the height.', 'The view is free. The chair facing it is not.'] },
  shopgirl: { name: 'Celia, shoes', chatter: ['We say pre-loved for scratched, and archive for old, and I say nothing about the socks.', 'These are stitched by hand. Whose hand, they never tell us either.'] },
  watchman: { name: 'Mr. Lobo, watches', chatter: ['Nobody buys a watch to know the time, sir. They buy it to be asked.', 'It loses one second in a hundred years. I shall not be here to apologise.'] },
  copyist: { name: 'Pappu, original copies', chatter: ['Mine last as long as the fashion does. Who is cheating whom?'] },
  // Guests from the lane come on open days, and are the only ones who read the signs on the plants.
  kanta: {
    name: 'Kanta', posts: [{ from: 620, to: 1010, x: 862, y: 406, pose: sit, when: ({ day }) => isOpenDay(day) }],
    chatter: ['It is all very clean. Who lives here?', 'Forty chairs, and nobody has offered me one. I have taken this one.'],
  },
  pinky: {
    name: 'Pinky', posts: [{ from: 600, to: 930, x: 902, y: 386, when: ({ day }) => isOpenDay(day) }],
    chatter: ['There are four benches and nobody has written on any of them. Is that allowed?'],
  },
  shabnam: {
    name: 'Shabnam', posts: [{ from: 600, to: 1140, x: 534, y: 206, when: state => stage(state, 'startup') === 3 }],
    chatter: ['I came to see whether he really has a desk. He has a coffee.'],
  },
};

export const GARDENER: readonly Post[] = [{ from: 330, to: 700, x: 1270, y: 356, pose: bend }, { from: 900, to: 1050, x: 1356, y: 372, pose: bend }];

export const postOf = (posts: readonly Post[] | undefined, state: SimState): Post | null =>
  posts?.find(({ from, to, when }) => state.minuteOfDay >= from && state.minuteOfDay < to && (when?.(state) ?? true)) ?? null;
