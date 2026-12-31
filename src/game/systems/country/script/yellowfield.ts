import { seasonOf } from '../../../calendar.ts';
import { farmOf, everDid, mine } from '../../../life/farm.ts';
import { has } from '../../../life/farm/house.ts';
import { mended, roadPast, roadStep } from '../../../life/farm/road.ts';
import { raining } from '../../../weather.ts';
import { potsFor, tide } from '../../../life/farm/water.ts';
import type { SimState } from '../../../types.ts';
import type { Script } from './types.ts';

const wet = ({ day, minuteOfDay }: SimState): boolean => raining(day, minuteOfDay);
const winter = ({ day }: SimState): boolean => seasonOf(day).id === 'winter';
const summer = ({ day }: SimState): boolean => seasonOf(day).id === 'summer';
const always = (): boolean => true;
const ploughed = (state: SimState): boolean => everDid(state, 'plough');

export const yellowfield: Script = {
  dharampal: {
    hello: 'You are standing like a man who has come to see a field. They are the green things.',
    lines: [
      { when: wet, says: 'Rain. Sit. Nobody in the history of this village has got anything done by standing in it.' },
      { when: winter, says: 'In winter I count my toes in the morning. Ten today. A good start.' },
      { when: mended, says: 'I walked to the end of the new road and back. Then I did it again, in case it was a mistake.' },
    ],
    idle: [
      'I have been to the city. It was full.', 'My knees say Thursday. My phone says Sunday. We will see which of them is a farmer.', 'You people pay to run on a belt. Come at five, I will show you a buffalo that has got loose.',
      'The peanuts we play for are always the same peanuts. That is what makes it serious.',
    ],
    story: [
      {
        when: ploughed, says: 'I watched you plough. My grandson plays a game on his phone where you plough. He is also bad at it.',
        replies: [{ label: 'The tractor pulls to the left', says: 'She has pulled to the left for thirty-one years. You are supposed to pull to the right. That is called a marriage.' }, { label: 'Teach me', says: 'Look at the far tree and not at the wheel. That is the whole lesson. I charge nothing, because my father charged me nothing, and he shouted more.', effects: { fun: 4 } }],
      },
      {
        says: 'My son Vikas works in Toronto. He sends me the weather there. Every day. Minus eleven. I send him ours.',
        replies: [{ label: 'He misses it here', says: 'He has never said so. He has only asked me for a photograph of the gate, four times.' }, { label: 'What do you want to tell him?', says: 'That the mango tree has finally fruited. I cannot find how to say it so that it is only about a tree.' }],
      },
      {
        says: 'Take a photograph of me. Standing up. For Vikas. I want to look like a man whose back does not hurt.',
        replies: [{ label: 'Take three and send the worst', says: 'This one, where I am laughing? Hm. Yes. He will think the pond has dried up at last.', effects: { fun: 8 } }, { label: 'Stand by the gate', says: 'Ah. You listen, for a city man. By the gate, then. A little to the left. The hinge is broken, he will want to see that.', effects: { fun: 10 } }],
      },
      {
        when: mine, says: 'Vikas telephoned. He asked who is on the land now. I said, a boy who ploughs like a snake and stays for tea. He was quiet. Then he said good.',
        replies: [{ label: 'Tell him there is a bed here for him', says: 'I told him already. I said you had offered. I knew you would, so I saved you the trouble.', effects: { fun: 12, mood: 'happy' } }, { label: 'I am getting straighter', says: 'You are. I have started to miss the bends.', effects: { fun: 10 } }],
      },
    ],
  },
  bimla: {
    hello: 'If you are selling water filters, no. If you are from the ministry, sit. If you are lost, everybody is, it is the road.',
    lines: [
      { when: state => roadStep(state) === 'unasked', says: 'Fourteen kilometres of highway and then us. The highway ends where the votes do.' },
      { when: mended, says: 'Two buses a day now. I have asked for a third, so that they do not think we are satisfied.' },
    ],
    idle: [
      'The seat was reserved for a woman, so my husband’s friends chose me. They thought I would only sign. I read first. It has been a hard four years for them.', 'I have one printer, two forms and nine hundred people. You would be surprised what a stapler can do.',
      'Somebody has complained about the peacocks. In writing. I have asked the peacocks for a reply.',
    ],
    story: [
      {
        says: 'Every form wants the name of my father or my husband. Forty years. Last week I crossed it out and wrote my own. It was accepted. I have been in a good mood since Tuesday.',
        replies: [{ label: 'Did anybody notice?', says: 'The computer did. It asked twice. I also answered twice.', effects: { fun: 5 } }, { label: 'Frame it', says: 'I did. It hangs in the kitchen, above the husband.', effects: { fun: 6 } }],
      },
      {
        says: 'They have sent a computer for the school. There is no socket in the school. I asked for a socket. They have sent another computer.',
        replies: [{ label: 'Ask for a third. Then sell two', says: 'I like you. You will never work for the government.', effects: { fun: 6 } }, { label: 'I can wire a socket', says: 'Then do it on Sunday, when nobody is there to inspect it.', effects: { fun: 8, energy: -4 } }],
      },
      {
        when: state => roadPast(state, 'tape'), says: 'Elections in the spring. Tony has a cousin who has suddenly begun to love the village.',
        replies: [{ label: 'You will win', says: 'I do not have to win. I have to have been here. But yes, I will win.', effects: { fun: 8 } }, { label: 'What does the cousin promise?', says: 'A road. I said, we have one of those, he can come and look at it.', effects: { fun: 8 } }],
      },
    ],
  },
  munni: {
    hello: 'You drove through number eleven. I heard it. Do you want it on your record?',
    lines: [
      { when: wet, says: 'In the rain you cannot tell how deep they are. That is why I measured them in May.' },
      { when: mended, says: 'There are no holes. I sit here from four to seven and there are no holes. I have started counting buses.' },
    ],
    idle: ['Master Harpal says a scientist writes things down even when nobody asks. Nobody asks.', 'Number four has frogs now. I have put them down as residents.', 'When I am big I will be an engineer. Not that kind.'],
    story: [
      {
        says: 'My ruler is thirty centimetres. Number three is deeper than my ruler. So I wrote “deeper than science”.',
        replies: [{ label: 'Try a longer stick', says: 'Grandma has one. She says I may use it if I do not measure her.', effects: { fun: 6 } }, { label: 'That is a good entry', says: 'I know. I put two lines under it.', effects: { fun: 6 } }],
      },
      {
        says: 'Ambulances take forty minutes from the turn. I timed one. It was for my grandfather. He was all right. That one was.',
        replies: [{ label: 'So that is why you count them', says: 'Somebody has to know how many. Otherwise they say, it is only a bad road.' }, { label: 'Say nothing, and sit down with her', says: 'You can hold the ruler if you like.', effects: { fun: 4 } }],
      },
      {
        when: mended, says: 'I tried to do the register today. I wrote the date and then there was nothing to write. It looked very nice.',
        replies: [{ label: 'What will you count now?', says: 'Birds. They are harder, they do not stay where you wrote them.', effects: { fun: 10, mood: 'happy' } }, { label: 'Keep the book', says: 'I am going to. In case they forget what it was like. People forget very fast when it is smooth.', effects: { fun: 10 } }],
      },
    ],
  },
  harpal: {
    hello: 'Young man. Which is it, “less holes” or “fewer holes”? Think. The whole village is waiting.',
    lines: [{ when: ({ day }) => tide(day) === 'low', says: 'The well is low. When I was a boy you could touch the water with a school ruler. In August. I did not mention August to the inspector.' }, { when: mended, says: 'The children arrive on time now. I had grown used to those ten minutes. I read an entire Russian in them.' }],
    idle: ['I taught Bimla, Salma, Lalit and Tony. You cannot win them all.', 'I correct the notices on the council door. In red. They have begun to thank me, which has spoilt it.', 'The blackboard is older than the teacher, and the teacher is held together with chalk.'],
    story: [
      {
        says: 'Forty-one years. Do you know what I have to show for it? Two judges, one pilot and a man who sells me tomatoes and counts out the change correctly.',
        replies: [{ label: 'The tomatoes are the best one', says: 'Ha. Yes. I have never been cheated on tomatoes. That is education.', effects: { fun: 6 } }, { label: 'And Tony', says: 'And Tony. He could divide very well, that boy. I did not ask by whom.', effects: { fun: 7 } }],
      },
      {
        says: 'I write to every pupil on their fortieth birthday. This year there were sixty. The post office thinks I am running for something.',
        replies: [{ label: 'Do they write back?', says: 'Eleven did. One sent a photograph of his own class. I have it in this pocket. No, the other one.', effects: { fun: 8 } }, { label: 'Will you write to me?', says: 'When you are forty. I shall be ninety-four. We both have something to look forward to.', effects: { fun: 9 } }],
      },
    ],
  },
  girdhari: {
    hello: 'Welcome. Shoes there. No, not there, that is where the monkey takes them from.',
    lines: [{ when: summer, says: 'In this heat the floor burns, so everybody prays quickly and with great feeling.' }],
    idle: ['Yusuf has the ladder. It is his week. My half is the top half, if anybody asks.', 'People come before exams and after weddings. Never the other way round.', 'We gave out sweet rice yesterday. A man came four times, in two hats.'],
    story: [
      {
        says: 'Our grandfathers built one wall between them, to save bricks. They saved forty rupees. We have been looking after it together ever since, which has cost a great deal more.',
        replies: [{ label: 'And the ladder?', says: 'Bought in 1974. Half each. We have sometimes stopped speaking, but never in a week when somebody’s roof was leaking.', effects: { fun: 6 } }, { label: 'Who paints it?', says: 'He does his side, I do mine. On the top we met in the middle and could not agree, so the top is grey.', effects: { fun: 6 } }],
      },
      {
        says: 'On feast days his kitchen feeds my queue, and on mine I feed his. We tried to work out once who owes whom. It took four hours. We were hungry again by the end.',
        replies: [{ label: 'So who owes whom?', says: 'He owes me one pot. A big one. I mention it every year, so that he will never return it.', effects: { fun: 8 } }],
      },
    ],
  },
  yusuf: {
    hello: 'Peace on you, and on your scooter, which is suffering. Water is there, in the clay pot.',
    lines: [{ when: winter, says: 'Fog. This morning I greeted a cow by name. The wrong name. She was offended.' }],
    idle: ['Girdhari says that his half of the ladder is the top half. Then what is he standing on?', 'I mend clocks as well. In this village it is a hobby. Nobody has ever been in a hurry to collect one.', 'My grandson is learning computers. He fixed my phone. Now it is in Spanish.'],
    story: [
      {
        says: 'Girdhari had his eye operation in the winter. I read him the newspaper for nine days. I left out the sad parts. By the end he thought that the country was doing extremely well.',
        replies: [{ label: 'Did you ever tell him?', says: 'No. He told me afterwards that he had been listening to the radio the whole time.', effects: { fun: 9 } }, { label: 'Nine days is a long time', says: 'We are sixty-eight. It went by like a short argument.', effects: { fun: 7 } }],
      },
      {
        says: 'When the minister comes they ask us to stand together for the photograph. We stand together every day. On that day we do it with our chins up.',
        replies: [{ label: 'Do you mind it?', says: 'I mind that they never stay for lunch. You could learn something at lunch.', effects: { fun: 6 } }],
      },
    ],
  },
  lalit: {
    hello: 'Welcome to Lalit Stores. Soap, salt, rope, and all four bars of signal if you stand on that stool.',
    lines: [{ when: mended, says: 'A delivery van came yesterday. By road. I gave the driver a biscuit. I may have cried, it was dusty.' }],
    idle: ['A film company came to look at the village. They said it was not village enough.', 'I sell petrol in cola bottles and cola in cola bottles. So far there has been only one mistake.', 'The tower is on my roof. They pay me eleven hundred a month, and I have not slept without a hum since 2016.'],
    story: [
      {
        says: 'I have started a video channel. “Lalit Explains”. So far I have explained rope.',
        replies: [{ label: 'How many people watched it?', says: 'Nine. Two of them were me. But one was in Peru.', effects: { fun: 6 } }, { label: 'Explain a bad road', says: 'That one I would need to film in several parts. It is a series.', effects: { fun: 7 } }],
      },
      {
        when: state => roadPast(state, 'tar'), says: 'The film of the minister’s car. Four hundred thousand people. My rope video now has eleven thousand. They came for the scandal and stayed for the knots.',
        replies: [{ label: 'You are famous', says: 'A man in Brazil asked me about a bowline. I have never been so happy.', effects: { fun: 10 } }],
      },
    ],
  },
  kamla: {
    hello: 'You are looking at my onions. Everybody does. They pay by the kilo.',
    lines: [
      { when: ({ day }) => tide(day) === 'low', says: 'Nine pulls for one bucket. In the rains it was five. My arms can tell you the month.' },
      { when: state => potsFor(state, 'kamla') >= 3, says: 'The onions ask after you. They say, where is the one with the bucket?' },
      { when: state => farmOf(state).plot.line === 'moved', says: 'Half a strip. I hope that it grows something you like.' },
      { when: state => has(state, 'garden'), says: 'Your lights keep my hens awake. They have started laying at midnight. Leave them on.' },
    ],
    idle: ['Onions do not ask how you are. That is what I like about them.', 'I have six acres on paper, four in the field and none in my name. Write that down for your friend with the register.', 'Do not flood me. I have only one pair of shoes, and I am wearing neither.'],
    story: [
      {
        when: state => farmOf(state).plot.line === 'tree' || farmOf(state).plot.line === 'left', says: 'You left the stone where it was. In thirty years you are the first man at that fence who counted, came up short and then said good morning.',
        replies: [{ label: 'Half a strip is not worth a neighbour', says: 'My husband moved it. The year before he died, at night, with the good crowbar. I have been waiting for somebody to be angry. I had an answer ready and everything.', effects: { fun: 6 } }, { label: 'Your onions were there first', says: 'They were. They will be pleased to hear it.', effects: { fun: 6 } }],
      },
      {
        says: 'Your water comes over every time. No, no. This week I have stopped moving my bucket. The onions near your ditch are the size of my fist.',
        replies: [{ label: 'So I am good at this', says: 'You are terrible at it. It is only that you are terrible in the right direction.', effects: { fun: 9 } }],
      },
      {
        when: state => has(state, 'room'), says: 'Here. Six onions. On a string, because a house needs something hanging in it before anybody believes that people live there.',
        replies: [{ label: 'Hang them by the door', says: 'By the kitchen. By the door is for people who want to be asked about it. Well. All right. By the door.', effects: { fun: 12, groceries: 1, mood: 'happy' } }],
      },
    ],
  },
  jagdish: {
    hello: 'If anybody asks, I am in the office. You can see my coat from here. Nearly.',
    lines: [{ when: always, says: 'Eleven villages, one accountant and a bicycle. On paper I am in four places at the moment.' }],
    idle: ['The land does not lie. People write the register, and they do.', 'I had a chair with arms once. It was transferred.'],
    story: [],
  },
  rathi: {
    hello: 'Public works. Whatever it is, it is in progress.',
    lines: [{ when: mended, says: 'I went and measured it myself. Three times. Four metres. I had forgotten what the number looks like in the wild.' }],
    idle: ['I built a bridge once. In 2009. A real one, it is still up. Some evenings I drive over it.', 'Do you know how many files make a road? Forty-one. The road itself is optional.'],
    story: [],
  },
  tony: {
    hello: 'Tony. Good Roads. You have probably driven on my work. Well. Over it.',
    lines: [{ when: mended, says: 'I always said that this village deserves a road. I said it three times, on three invoices.' }],
    idle: ['Rain is a natural disaster. My roads are washed away by nature.', 'People see a hole. I see a renewal.', 'Try one of these sweets. No reason. I am a warm person.'],
    story: [],
  },
};
