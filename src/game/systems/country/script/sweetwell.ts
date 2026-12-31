import { seasonOf } from '../../../calendar.ts';
import { did, farmOf } from '../../../life/farm.ts';
import { has } from '../../../life/farm/house.ts';
import { mended } from '../../../life/farm/road.ts';
import { potsFor, tide } from '../../../life/farm/water.ts';
import type { SimState } from '../../../types.ts';
import type { Script } from './types.ts';

const owner = (state: SimState): boolean => farmOf(state).beasts.buffalo > 0;
const early = ({ minuteOfDay }: SimState): boolean => minuteOfDay < 540;
const heard = (who: string, chapter: number) => (state: SimState): boolean => (farmOf(state).people[who]?.chapter ?? 0) >= chapter;
const seasonIs = (id: string) => ({ day }: SimState): boolean => seasonOf(day).id === id;

export const sweetwell: Script = {
  salma: {
    hello: 'You are early or you are lost. Early people hold a can.',
    lines: [
      { when: mended, says: 'Forty kilometres an hour with a full tank, and nothing came out of the lid. I drove it twice. The second time was for me.' },
      { when: state => owner(state) && early(state), says: 'How is Madam? Mine kicked the vet. I have never respected her more.' },
    ],
    idle: ['Milk goes off in four hours. People take longer, but it is the same idea.', 'Every hole in that road costs me a litre. I have a name for each litre.', 'Three hundred litres a day, eleven women, and one refrigerator that thinks it is an aeroplane.'],
    story: [
      {
        says: 'They told me to buy a sewing machine with the loan. I bought a cold tank. The bank manager came to look at it. He is still telling people that he had the idea.',
        replies: [{ label: 'Eleven women, you said', says: 'Eleven shares. When one of us has a wedding, ten of us milk. When all of us have a wedding, God help the buffaloes.', effects: { fun: 6 } }, { label: 'Did you pay it back?', says: 'In nineteen months. He sent me a calendar. I sent him a cheese.', effects: { fun: 6 } }],
      },
      {
        says: 'There is a truck that stops every Thursday to ask the way to Jaipur. He has been driving to Jaipur for nine years.',
        replies: [{ label: 'Perhaps he likes the directions', says: 'I give them slightly differently every time. He writes them down.', effects: { fun: 8 } }, { label: 'What do you tell him?', says: 'Straight on. It is a highway. Last week I drew him a map, with a cow on it.', effects: { fun: 8 } }],
      },
      {
        when: heard('balli', 2), says: 'He lent me a book of poems. It smells of diesel and cardamom. I have read it three times, and I run a dairy, I do not have time to read anything three times.',
        replies: [{ label: 'Lend him one of yours', says: 'I have “Diseases of Cattle”. There are some beautiful passages.', effects: { fun: 10 } }, { label: 'Tell him that', says: 'I will tell him that page forty is loose. He will know what I mean.', effects: { fun: 10 } }],
      },
      {
        when: state => has(state, 'garden') && heard('balli', 3)(state), says: 'We are getting married, he and I. He asked in the form of a delivery note. I signed for it. Now we need a place that both villages can walk to. And you have a garden, and lights.',
        replies: [{ label: 'It is yours for the night', says: 'I knew it. I have already told eleven women. Come and talk to me when you are ready to be shouted at about chairs.', effects: { fun: 16, mood: 'happy' } }],
      },
    ],
  },
  pooja: {
    hello: 'Stand there. No, lower. Bend your knees. Good. I just wanted to see if you would.',
    lines: [{ when: seasonIs('winter'), says: 'The earth in the pit is so cold that you get up faster. Best training there is.' }],
    idle: ['Fifty-seven kilos. Forty of it is legs and the rest is my grandmother.', 'The boys’ team gets almonds. We get advice. I would like to try the almonds.', 'Everybody asks who will marry a wrestler. Whoever I let stand up again.'],
    story: [
      {
        says: 'My aunt was the first girl in this pit. They stood round it with their backs turned, so as not to look. She won with nobody watching. I would have charged for tickets.',
        replies: [{ label: 'And now?', says: 'Now they look. Some of them bring a stool.', effects: { fun: 7 } }, { label: 'Where is she now?', says: 'Coaching the police. If a constable ever runs you down, that is my aunt.', effects: { fun: 7 } }],
      },
      {
        says: 'State trials are at the end of the season. The bus fare is four hundred, and my father says yes with his mouth and no with his eyebrows.',
        replies: [
          { label: 'Lend her the fare · ₹400', says: 'I am going to pay this back in public. In front of people. You will be embarrassed.', effects: { cash: -400, fun: 10 }, does: state => did(state, 'lent-fare') },
          { label: 'Practise the eyebrows with her', says: 'Higher? Like this? Ha. No. That is my grandmother. All right, that might actually work.', effects: { fun: 8 } },
        ],
      },
      {
        says: 'Second place. I lost to a girl from the next district who trains on a real mat. I shook her hand and asked where to buy a mat.',
        replies: [{ label: 'Second in the whole state', says: 'I know. I have said it to the mirror. It sounds better in here than I thought that it would.', effects: { fun: 12, mood: 'happy' } }, { label: 'And next year?', says: 'Next year people will ask me where to buy a mat.', effects: { fun: 12 } }],
      },
    ],
  },
  phoolwati: {
    hello: 'Come here, I cannot see you from there. No. I cannot see you from here either. Sit, then.',
    lines: [
      { when: state => potsFor(state, 'phoolwati') >= 3, says: 'My knees have asked me who the boy with the water is. I said, that is no boy, that is my knees.' },
      { when: mended, says: 'They took me for a drive on it. I did not spill my tea. I held it out in front of me the whole way, so that everyone could see.' },
      { when: ({ day }) => tide(day) === 'low', says: 'She is down to the last ring. She does it every summer. She goes down to see where the rain is, and then she comes back with it.' },
      { when: ({ day }) => seasonOf(day).id === 'monsoon' && tide(day) !== 'low', says: 'The well is up to the third ring. In 1978 it came up to here and brought us a fish.' },
    ],
    idle: ['Shout something into the well. It keeps what it likes.', 'They want to put a lid on it. I said, put a lid on yourself.', 'I came here as a bride of twenty on a bullock cart. The road was better.'],
    story: [
      {
        says: 'That well has never dried. Sixty-one years I have looked. People think that I sit here because I am old. I sit here because it was my first friend in this place, and it is rude to stop visiting.',
        replies: [{ label: 'What did you talk about?', says: 'My mother-in-law, mostly. It is a deep well.', effects: { fun: 8 } }, { label: 'Look into it together', says: 'There. Do you see? Two of us. For a long time there was only one down there.', effects: { fun: 8 } }],
      },
      {
        says: 'My husband could not swim. He dug the last three metres himself, and he could not swim. I told him so every day at noon. From up here.',
        replies: [{ label: 'Was he afraid?', says: 'Terrified. He sang. If I sit still I can still tell which stones he was singing at.', effects: { fun: 6 } }, { label: 'He sounds stubborn', says: 'He was a donkey. I would give the well to have him back for one lunch. Do not tell the well.', effects: { fun: 6 } }],
      },
    ],
  },
  meena: {
    hello: 'Mind the bricks. They are still warm. So am I.',
    lines: [{ when: state => farmOf(state).house.work !== null, says: 'Your wall is straight. I checked it against the horizon, and the horizon is a little out.' }],
    idle: ['A good brick rings. Listen. That one is a liar.', 'Suresh knows a man for everything. I am the man for most of it.', 'We follow the work. Rohini has been to seven schools. She can say “new girl” in four languages.'],
    story: [
      {
        when: state => farmOf(state).house.built >= 1, says: 'My daughter wants to paint the board with the name of your house. She is eight. She does letters very well, except for one.',
        replies: [{ label: 'Which one?', says: 'It changes.', effects: { fun: 8 } }, { label: 'The job is hers', says: 'She will want paying. She said two mangoes, but she is open to talks.', effects: { fun: 9 } }],
      },
      {
        when: state => has(state, 'room'), says: 'You know what is strange? I have built forty-one houses. Yours is the first one where somebody asked me to come in afterwards.',
        replies: [{ label: 'Come for tea whenever you pass', says: 'We will not be passing. We have taken the room behind the school. Rohini is staying in this one. Three years, at least. I wanted to see your face when I said it.', effects: { fun: 14, mood: 'happy' } }],
      },
    ],
  },
  suresh: {
    hello: 'You need a wall? A roof? A man who knows about pumps? He is my cousin.',
    lines: [{ when: state => farmOf(state).house.work?.late ?? false, says: 'The bricks are on their way. They have been on their way since this morning. It is a philosophical position.' }],
    idle: ['Concrete is like a guest. It wants water for a week, and it must not be left alone in the sun.', 'I said Thursday. I did not say which.'],
    story: [],
  },
  balli: {
    hello: 'Sit, brother. Four hundred kilometres today, and nobody to complain to except the horn.',
    lines: [{ when: ({ minuteOfDay }) => minuteOfDay > 20 * 60, says: 'I sleep on the roof of the truck. Every star that you people have switched off in the city is still on out here.' }],
    idle: ['It says HORN PLEASE on the back. In nine years nobody has once said please.', 'The lentils here have been on that fire since before the highway. It is the same pot. Nobody has seen the bottom.', 'I carried pianos last month. Five of them. It was the most musical pothole of my life.'],
    story: [
      {
        says: 'Do you know how to get from here to Jaipur? No, no, I know the road. I only like to know how other people would put it.',
        replies: [{ label: 'Ask at the dairy in Sweetwell', says: 'I have. Every Thursday. She has never given me the same answer twice, and I have been late to Jaipur nine times.', effects: { fun: 8 } }, { label: 'Straight on', says: 'You see, that has no poetry in it.', effects: { fun: 6 } }],
      },
      {
        says: 'I write a little. On the backs of delivery notes. Sixteen tonnes of cement on one side, and on the other side, well.',
        replies: [{ label: 'Read me one', says: '“The road is long because you are not on it.” It is not finished. Neither is the road.', effects: { fun: 9 } }, { label: 'Give her the book, not the note', says: 'A book. Yes. A book is only a loan. Nobody was ever refused a loan of a book.', effects: { fun: 10 } }],
      },
      {
        when: heard('salma', 3), says: 'She gave the book back. She has corrected two of the poems. In pencil. She was right about both.',
        replies: [{ label: 'Ask her, Balli', says: 'I have filled in the delivery note. “One driver, used, some rust. Sign here.” Is it too much?', effects: { fun: 12 } }, { label: 'That is the best review you will ever get', says: 'I know. I have had it laminated.', effects: { fun: 10 } }],
      },
    ],
  },
  bittu: {
    hello: 'Brother. Look at me. I look at you and I see a man with a veranda.',
    lines: [{ when: state => farmOf(state).plot.dealer === 'refunded', says: 'You could simply have asked. You did ask. You could have asked more quietly.' }],
    idle: ['Land is the one thing that they are not making any more. I have checked with the factory.', 'Everything here is legal. Some of it is only a bit early.'],
    story: [],
  },
  farmer1: { hello: 'Good earth. You could eat it. My son did.', lines: [], idle: ['A hoe has no settings. That is why it still works.', 'Rain by Friday, or not.'], story: [] },
  farmer2: { hello: 'I am looking at it.', lines: [], idle: ['It is coming along.', 'I am still looking at it.', 'You cannot hurry them. You can only be seen to care.'], story: [] },
  woman1: { hello: 'Two buckets balance. One makes you walk in a circle.', lines: [], idle: ['They have promised us taps. I like the walk. Do not tell them that I like the walk.'], story: [] },
  woman2: { hello: 'Smell this. That is a tomato. Now you know what you have been eating.', lines: [], idle: ['The trick is to look disappointed before he tells you the price.'], story: [] },
  boy1: { hello: 'Is that your scooter? Does it go? My tyre goes.', lines: [], idle: ['I am in front. He is only ahead.', 'We had a hoop, but it was boring. A tyre has a past.'], story: [] },
  boy2: { hello: 'He cheats. He leans.', lines: [], idle: ['Tomorrow it is my tyre.', 'I am not losing. I am letting it cool down.'], story: [] },
  girl1: { hello: 'This is Minister. He eats paper.', lines: [], idle: ['He ate my homework. He really did. Master Harpal wants it back.'], story: [] },
  trader1: { hello: 'Sell or stand back. The ring is for hands.', lines: [], idle: ['I came late, so it is cheap. That is how time works.'], story: [] },
  trader2: { hello: 'I am not asleep.', lines: [], idle: ['I am thinking of a number.'], story: [] },
  trader3: { hello: 'With the weather, the diesel and my wife’s brother, I am already losing money by standing here.', lines: [], idle: ['The calculator says no. I also say no. That is two of us.'], story: [] },
};
