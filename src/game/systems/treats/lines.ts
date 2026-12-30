import type { Shut, StallId } from '../../life/treats/food.ts';

export interface Voice {
  /** Said over the menu, one after another as he keeps coming back. */
  hello: readonly string[];
  after: readonly string[];
  /** For somebody who has eaten here fifteen times. */
  regular: string;
  hot: string;
  shut: Record<Exclude<Shut, 'rain'>, string>;
}

export const VOICES: Record<StallId, Voice> = {
  chole: {
    hello: [
      'This pot has not been empty since 1974. We only add.', 'My brother has the same stall across the river. The same, only worse.', 'Bread takes one minute. Good bread takes one minute and forty years.',
      'You are thin. I say it to everybody. It is always good for business.', 'My brother called. He asked for the recipe. I told him: water.', 'There is a chickpea in here older than you. Treat it with respect.',
    ],
    after: ['The bread sighed when I touched it. So did I.', 'I will need to be rolled home, like a gas cylinder.', 'Half a century in one bowl. I tasted at least thirty years of it.'],
    regular: 'Sit. For you I go to the bottom of the pot. 1981 is down there.',
    hot: 'Water does not help. Bread helps. Time helps.',
    shut: { away: 'GONE TO MY BROTHER’S STALL TO COMPLAIN. BACK TOMORROW.', early: 'At eleven. The chickpeas are still thinking.', late: 'The pot is resting. It has had a long century.' },
  },
  momo: {
    hello: [
      'Red chutney? Sign here. I am joking. But eat slowly.', 'Seven people cried today. One of them had not ordered yet.', 'Steamed is for health. Fried is for the truth.',
      'My mother says I put too little chilli. My mother is not allowed near the stall.', 'A man proposed here yesterday. She said yes, but only after the soup.', 'Nineteen today. Two were policemen. Very moving.',
    ],
    after: ['That red chutney reminded me of everyone I owe money.', 'Eight momos. I remember each of them.', 'I burnt my tongue, and I would do it again. I did it again.'],
    regular: 'You do not cry any more. I miss it, honestly.',
    hot: 'And that is number twelve. Tissue is on the left, under the calendar.',
    shut: { away: 'HOME FOR MY SISTER’S EXAMS. SHE IS WRITING THEM. I AM COOKING.', early: 'Twelve. They have to be folded. There are six hundred.', late: 'Finished. No, really finished this time.' },
  },
  golgappa: {
    hello: [
      'I taught mathematics for thirty-one years. Then I looked for something people would come back for.', 'Six puffs, one mouth. The problem solves itself.', 'A quarter of all people say it is too hot. All of them have a second plate. Explain that.',
      'Open wide. The angle is ninety degrees. I will not mark you down for eighty.', 'Two of my students are now ministers. I apologise.', 'Every plate has six. The seventh is free. That is called a limit, and nobody has reached it.',
    ],
    after: ['All in at once, or it is on your shirt. A rule for life, probably.', 'It broke exactly where it should. The Professor nodded.', 'Six was the right number. Six is always the right number, and then he asks.'],
    regular: 'Full marks. In thirty-one years I gave that twice.',
    hot: 'Breathe through the nose. Now carry the one.',
    shut: { away: 'CLASS IS CANCELLED. REVISE.', early: 'Half past three. The water is still being argued with.', late: 'The bell has gone. Homework: think about what you ate.' },
  },
  kulfi: {
    hello: [
      'Nobody has ever been angry holding one of these. I have looked.', 'In summer they queue. In winter they come alone, and those are my favourites.', 'It melts from the outside, like a person. Start anywhere.',
      'My bell is older than the metro. It is also more punctual.', 'A boy asked for one with no milk, no sugar and no ice. I gave him the stick.', 'Heartbreak is the one with rose. I do not ask. You just say rose.',
    ],
    after: ['I ate it in a circle, so that no side was hurt.', 'For four minutes nothing in this city was urgent.', 'It ran down to my elbow. I regret nothing except the elbow.'],
    regular: 'I heard your steps and took the lid off. Do not make me explain that.',
    hot: '',
    shut: { away: 'THE ICE HAS GONE TO A WEDDING. SO HAVE I.', early: 'Half past twelve. It is still milk. It does not know yet.', late: 'Everything left is a puddle. A very good puddle.' },
  },
  jalebi: {
    hello: [
      'Three turns and a tail. My son says four turns. My son is wrong.', 'He made four turns while I was looking at you. Did you see? Did you SEE?', 'Hot ones on the left. On the left, always. The right is for relatives.',
      'We are not speaking today. Please tell him the syrup is ready.', 'He says people come for the fourth turn. Ask anybody. Not him.', 'Fine. I tried it with four. We will not discuss it.',
    ],
    after: ['My fingers are now one finger.', 'Three turns. I counted. The son watched me count.', 'So hot, so sweet, so bad for me. Next question.'],
    regular: 'You decide it. Three or four? No. Do not. He is listening.',
    hot: '',
    shut: { away: 'CLOSED. FATHER AND SON BOTH RIGHT.', early: 'Four o’clock. The oil has to become serious first.', late: 'The pan is off. Come tomorrow. Bring an opinion.' },
  },
  paan: {
    hello: [
      'The government will fall by Friday. Sweet, or on fire?', 'It did not fall. It is falling. These things take time, like digestion.', 'Rain by Thursday. If not Thursday, then the other Thursday.',
      'I told the whole street the metro would come here. I said it in 1989. Who is laughing now?', 'You have dinner in you, I can see it from here. This goes on top, like a stamp.', 'Friday. I never said which Friday.',
    ],
    after: ['It tasted like a garden, and then like perfume, and then like a decision.', 'My mouth is a wedding. I cannot speak until the guests have left.', 'Dinner is now official.'],
    regular: 'I see great things for you. Also a parking ticket.',
    hot: '',
    shut: { away: 'AWAY. I KNEW THIS WOULD HAPPEN.', early: 'At five. Nobody has eaten yet. What would it sit on?', late: 'Closed. I predicted you would come.' },
  },
};

export const ON_FIRE = ['It goes out when you shut your mouth. That is the whole trick, and nobody tells you beforehand.', 'For one second I was a dragon in a clean shirt.'];
export const BURNT = ['I can hear colours.', 'My ears are ringing. Somebody is asking if I am all right. I think it is me.', 'I asked for this. That is what hurts.'];
export const REGRET = ['The fifth was courage. The ninth was a mistake. The rest was arithmetic.', 'I am going to stand here, very still, and make no promises.', 'My stomach has asked for a meeting.'];
export const STUFFED = ['I am no longer eating. I am storing.', 'There was no room. I made some. I should not have.'];
export const RAIN = 'In the rain? The water is spicy enough without help from above.';
export const BROKE = 'Look for free. Smelling is also free, until I find out how to stop it.';
export const WAITING = ['They all looked at their phones, and then at my place in the queue.', 'The man in front wanted to know what everything was. Everything.', 'I practised my order. Then I ordered something else.'];
export const LEGEND = 'The Professor has painted your name on the cart. He spelled it right, and underlined it like a mark.';
