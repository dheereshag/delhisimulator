import { admit } from '../../../life/enclave.ts';
import { vouch } from '../../../life/enclave/club.ts';
import { stage } from '../../../life/enclave/stories.ts';
import { keep, respectBy } from '../../../life/lane.ts';
import type { Beat } from './types.ts';

/** The same jacket, on both sides of a door. */
export const labelStory: readonly Beat[] = [
  {
    who: 'qadir', next: 'Qadir brings his jackets to the staff entrance on Tuesdays and Fridays, soon after one',
    says: ['You! Good. Take the other end of this rail. If it squeaks, we are honest men.', 'Slowly past the hatch. These six have never been rained on, and I would like to say the same tomorrow.'],
    work: { verb: 'balance', seconds: 6 },
    after: ['There. Walk in with me, and nobody asks you anything. A man holding clothes is furniture.', 'Have a look at the shop while I count buttons. I am not allowed in by the front.'],
    then: state => admit(state, 'jackets'), gain: { cash: 60, xp: { charm: 4 } },
  },
  {
    who: 'ambika', next: 'See where Qadir’s jackets go: Valerian, the black shop with the brass door',
    says: [
      'Do touch it. Linen, forty hours by hand. Fourteen thousand.', '> There is a chalk mark inside. I know that chalk.', 'Our atelier is very discreet.', '> Your atelier is called Qadir, and he works under one bulb.',
      'He is paid seven hundred a jacket. He has never complained.', '> Did you ever ask him?', 'He is terribly polite. So I have always assumed that he was happy.',
    ],
    gain: { xp: { smarts: 5 } },
  },
  {
    who: 'qadir', next: 'Qadir should know what his jacket costs. He is at the staff entrance on Tuesdays and Fridays',
    says: ['You have the face of a man with a price in his mouth.'],
    ask: {
      title: 'Qadir puts down his needle', options: [
        { label: 'It sells for fourteen thousand.', says: ['Fourteen.', 'For that I would have done the lining properly.', 'I did do the lining properly.'], gain: { xp: { charm: 5 } } },
        { label: 'What is it worth to you?', says: ['Forty hours. Two candles. One quarrel with my wife about candles.', 'Nobody has asked me in that order before. How much do they ask?', '> Fourteen thousand.', 'Then it was a very good quarrel.'], gain: { xp: { charm: 9 } } },
      ],
    },
  },
  {
    who: 'ambika', next: 'Ambika has a customer with a question. Ask her at Valerian',
    says: ['A customer wants to meet the hand that cut her sleeve. She says it is the first jacket that has ever forgiven her shoulders.', 'I have told her Milan.'],
    ask: {
      title: 'Ambika is folding something that is already folded', options: [
        { label: 'Tell her the truth. She already likes it.', says: ['And if she asks why it was a secret?', '> Then you can tell me too.', 'I started with one sewing machine, in a corridor. One forgets the corridor first.', 'A label, then. With his name. We shall see who minds.'], gain: { xp: { charm: 10 } } },
        { label: 'Milan has an address now. It is a lane.', says: ['That is either the end of my shop or the best line anybody has ever sold me.', 'A label. His name. On trial.'], gain: { xp: { smarts: 8 } } },
      ],
    },
  },
  {
    who: 'qadir', next: 'Tell Qadir about the label, at the staff entrance',
    says: ['My name. On the inside. Where people sweat.', 'My hand is shaking, look. Forty years it has not. You read the letters out, and I will sew them.'],
    work: { verb: 'calls', count: 5, memory: true },
    after: ['CUT BY QADIR, LANE NO. 9.', 'It is a little crooked. Leave it. So am I.', 'And you: come to me for a suit. Same cloth, same hands, no doorman. Six and a half thousand, and you hold the pins.'],
    gain: { xp: { charm: 8 } },
  },
  {
    who: 'ambika', next: 'Find out how the label sold, at Valerian',
    says: [
      'All six went in two days. A man came back to ask whether he could have the crooked label.', 'I pay him four thousand a jacket now. He bargained me down from four and a half, because he said it was rude.',
      'qadir: I came by the front. The man opened the door. I said thank you, and he said, sir.', 'qadir: Forty years I have only seen my work from the back.',
      '> How does it look?', 'qadir: Expensive. Is that how it always looked?',
    ],
    then: state => vouch(keep(respectBy(state, 6), 'label'), 'ambika'), gain: { mood: 'happy', fun: 12, cash: 1500, xp: { charm: 12 } },
    news: { title: 'Cut by Qadir, Lane No. 9', text: 'He has put one label in his own window. The lane goes to look at it in the evenings.' },
  },
];

/** From the evening he sewed his name in, he takes orders from people who live next door. */
export const sewsForHim = (state: Parameters<typeof stage>[0]): boolean => stage(state, 'label') >= 5;
