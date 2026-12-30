import type { MoodId, Pitch, Tactic } from '../../life/treats/bazaar.ts';

export const COACH = {
  first: 'You stand like a chair with one short leg. Good. A chair can be repaired. Shoes off. Look at how he stands, and he will tell you what he is about to do.',
  hello: [
    'I heard you coming. You walk on your heels, like a landlord.', 'Muscles are for photographs. Wrestling is for the feet.', 'My nephew says he is unbeaten. He says it very loudly.',
    'You are late. I had not told you a time. You are still late.', 'Milk first or wrestling first? Trick question. Wrestling, then milk.', 'A man asked me for abs. I sent him to buy onions.',
  ],
  champion: ['There is nobody left here for you. They come early now, to leave before you.', 'Children ask me which one you are. I say: the polite one.'],
  today: 'You hear the drum? That is for you. Eleven villages. Do not look at the crowd. They cannot help you.',
  sore: 'You cannot lift your arms to greet me. Go home. The earth will be here tomorrow.',
  tired: 'Your eyes are asleep already. Send the rest of you after them.',
  won: ['He did not see it coming. You did. That is the whole sport.', 'Again tomorrow. He will have thought about it. So should you.'],
  lost: ['The ground is a good teacher. It repeats everything.', 'I fell for nine years. Then one day somebody else did.', 'You answered before he asked the question.'],
  learning: ['You are starting to see it. Next time you will know a little before he does.', 'He does the same three things every time. You have now met all three, from below.', 'Your eyes are ahead of your legs now. That is the right order.'],
  left: 'Leaving? The earth does not mind. I mind a little.',
  milk: 'Carry the milk to him. The one who won always carries the milk.',
  all: 'All six. I have to sit down. No, I have something in my eye. It is earth.',
  swung: ['My father swung those. His father made them. You did not drop them. Good.', 'Now you know where your shoulders are.'],
  dropped: ['Heavy, no? They are only twelve kilos. The rest is opinion.', 'Nobody holds them on the first day. On the second they hold you.'],
  between: ['One mouthful of water. Spit it out. Breathe. The next one is bigger, so he falls further.', 'The last one signs autographs. He has never signed one lying down.'],
  close: 'You got further than I did at your age. Do not tell my nephew.',
  out: 'Out in the first round. I was, too, nine times. Next year.',
  cup: 'Thirty years I kept a nail in that wall. It was for this.',
} as const;

export const TEMPLE = {
  shoes: ['Leave them with me. Everybody’s look the same from here.', 'Row four. Next to a judge and a plumber.', 'I polish them a little. You will not notice until Tuesday.'],
  known: 'Row four, as always. I kept it.',
  back: 'Your shoes. They waited.',
  forgot: 'He came after me with my shoes. He was not even out of breath.',
  first: 'My shoes are off and there is a cloth over my hair. Nobody asked who I was.',
  bare: 'Shoes first, at the rack. And something on the head.',
  water: {
    dawn: ['The water is the colour of the sky before anybody has used it.', 'Somebody is singing inside, not loudly. It does not need to be louder.', 'An old man washes his hands, slowly, like a letter he is writing.'],
    day: ['The whole building stands on its head in the water, and is not bothered.', 'A fish came up, looked, and went back. It had seen enough of me.', 'The marble is warm. The ring road is right there, and I cannot hear it.'],
    dusk: ['The dome goes gold, then pink, then it is only white again.', 'People come here straight from work. They put the bag down first.', 'I had a list of worries. I have got as far as the second.'],
    night: ['The lamps are in the water too. Twice as many, and none of them on the bill.', 'It is late, and the door is open. It does not have a lock, somebody told me.'],
  },
  upFrom: ['I got up lighter. I cannot say by how much.', 'Nothing has changed. It is easier to carry.'],
  meal: ['Everybody sits on the same mat. A man with a gold watch passed me the bread.', 'Lentils, bread, water. She asked if I wanted more before I knew that I did.', 'The boy beside me counted my bread. I counted his. We were both doing well.', 'I ate next to a bus driver. We did not talk. It was good company.'],
  broke: 'I had nothing in my pocket. Nobody looked at my pocket.',
  noMeal: 'The next meal is at noon, and then at seven. If you cannot wait, there is always bread.',
  helped: ['Nine hundred people ate today. I know, because I did their plates.', 'My hands smell of onions. It is a good smell when it is for somebody.', 'She said the lentils stick if you think of something else. I did not think of anything else.'],
  names: ['Come in, come in.', 'Ah, you came again.', 'Aman. Sit, there is room next to Harnek.', 'Aman, eat first. The pots will wait for you.'],
} as const;

export const GARDEN = {
  laugh: ['In!', 'Bigger!', 'Hold it…', 'All of it!', 'Arms up!', 'Once more!'],
  late: ['You laughed alone. That is allowed.', 'Too early! Somebody tell him the joke first.'],
  after: ['It was fake for one minute. Then Mr. Bhalla could not stop, and nor could I.', 'Seven retired men and I have laughed at nothing. I feel looked after.', 'I have a meeting later. I will think of Mr. Bhalla in it.'],
  wandered: 'I left before the punchline. There is no punchline, so nobody minded.',
  tooFew: 'They looked at me with pity, and then they laughed at that.',
  read: ['I read until my tea would have been cold.', 'One chapter a day. It is a promise to myself, and I keep some of those.'],
  readAlready: 'One chapter a day. The postman can wait until tomorrow. He is good at it.',
  done: 'The last page has a stamp on it, and under the stamp it says: now you write one.',
  taken: 'Both ends of the bench are taken by newspapers with legs.',
  ducks: ['The brown one is in charge. The white one does not know.', 'They have a queue. It is better than the one at my bank.', 'One of them followed me with its eyes. I owe a duck.'],
  poor: 'Grain is ten rupees, and the ducks do not give credit.',
  nap: ['I closed my eyes for a minute. Somebody has put a leaf on my face, or a tree did.', 'I dreamt I was at work. Then I woke up under a tree. Correct order.', 'Slept like a government file.'],
  awake: { rain: 'Under a tree in the rain is just rain with bigger drops.', hot: 'Even the shade is sweating.', cold: 'The grass is colder than I am.', dark: 'After dark this tree belongs to the bats.', done: 'I have already slept here today. The crow is starting to talk.' },
  music: ['An old song. I do not know the words, and my foot does.', 'She stopped in the middle to tune a string. Nobody left.', 'Two people on the grass are pretending not to hold hands. The song is helping.'],
  tip: 'That is for the string I broke on Friday. Any requests? We know four.',
  sketch: ['It looks like it, if you know what it is.', 'A crow looked at my drawing and then at the real one. It stayed with the real one.', 'My lines are not straight, but nor is the wall.', 'I sat still for half an hour and only my hand moved.'],
} as const;

export const PARK = {
  alone: 'Nobody is looking. The board says twelve. It does not say from when.',
  wet: 'The seat is a small lake.',
  swing: ['Uncle, one turn. We are counting.', 'You can have mine, but you have to jump.', 'My mother says grown-ups break it. Have you broken one?'],
  best: 'They have drawn a line in the sand where you landed. It has your name on it, spelled wrong.',
  seesaw: ['She is seven and she was in charge the whole time.', 'I went up. I stayed up. She was eating a biscuit down there.', 'Physics is on my side and I still lost.'],
  ball: ['Uncle! Ball! Ball!', 'Here! Here! Uncle, HERE!'],
  kicked: ['Straight into his arms. I nodded, as if that was normal.', 'It went over all of them. They have declared it a goal.', 'My shoe went nearly as far as the ball.'],
  story: ['Tell one. A new one. With a middle.', 'Not a princess again.', 'We have time until my mother has said it five times.'],
  tired: 'We have heard so many today. Tomorrow. And bring the elephant.',
  heard: ['We know this one! He falls into the well!', 'You told it better last time.'],
} as const;

export const SELLERS: Record<Pitch, { name: string; hello: string; none: string }> = {
  clothes: { name: 'Iqbal', hello: 'All cotton. The ones that are not cotton are also cotton.', none: 'You have every colour. Come back when somebody invents another one.' },
  old: { name: 'Uncle Sweater', hello: 'None of this is old. It is experienced.', none: 'You have cleaned me out. My wife will want to meet you.' },
  season: { name: 'Mr. Tandon', hello: 'Whatever the weather does, I was ready first.', none: 'You have everything for this weather. Now you only need the weather.' },
};

/** What there is to see, and what he says. Never which one it is. */
export const MOOD_SIGNS: Record<MoodId, readonly [sign: string, words: string][]> = {
  proud: [['He smooths a corner of it with two fingers.', 'I choose every piece myself. Every one.'], ['He holds it up to the light, for himself.', 'Look at that. Just look.']],
  tired: [['He is sitting on a box, rubbing his neck.', 'Since four in the morning. What do you want for it?'], ['He looks at the bags he still has to pack.', 'If I carry it home again, I will cry.']],
  lonely: [['He has moved a second stool next to his own.', 'You are not from here either, no?'], ['He looks at his phone. Nobody has called it.', 'My son is in Canada. It is night there.']],
  sly: [['He looks at your shoes, and then at the sky.', 'Last piece. The very last. There were two.'], ['His hand is lying over one spot of it.', 'Perfect condition. Do not look too closely, it is shy.']],
  hurried: [['He is already looking at the woman behind you.', 'Yes? Yes? Tell me, tell me.'], ['He has three people waiting and one pen.', 'Fast, brother, fast.']],
};

export const TACTIC_LABELS: Record<Tactic, string> = {
  praise: 'Say how well it is made', flaw: 'Point at the small hole', sit: 'Sit down and ask how he is', cash: 'Put the notes on the table', walk: 'Start to walk away',
};

export const WENT: Record<Tactic, Record<'well' | 'so-so' | 'badly', string>> = {
  praise: { well: 'You have eyes! Nobody has eyes any more.', 'so-so': 'Yes, yes. It is nice.', badly: 'So nice? Then why am I selling it so cheap?' },
  flaw: { well: 'What hole? Oh. That hole. All right, all right.', 'so-so': 'It is for air.', badly: 'A hole? In my work? My father is hearing this.' },
  sit: { well: 'He cooks for himself now, imagine. Take it for less. Who is counting?', 'so-so': 'I am fine. How are you? Good. So.', badly: 'Not now, I have no hands and no time.' },
  cash: { well: 'Real notes. Do you know how light those are to carry? Done.', 'so-so': 'Money I have seen before.', badly: 'Put it away. We have not finished.' },
  walk: { well: 'Wait! Wait. Come back. Take it, take it.', 'so-so': 'Come, come. Do not be like that.', badly: 'Go, then. Everybody goes.' },
};
