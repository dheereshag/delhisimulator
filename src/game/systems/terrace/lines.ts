import type { SeasonId } from '../../calendar.ts';
import type { Neighbour } from '../../life/rooftop.ts';
import type { Sky } from '../../weather.ts';

/** What the terrace looks like at the moment somebody sits down on it. */
export interface Scene { minute: number; season: SeasonId; sky: Sky; day: number; clear: number }

interface Thought { when?: (scene: Scene) => boolean; words: string }

const hour = (from: number, to: number) => ({ minute }: Scene): boolean => minute >= from * 60 && minute < to * 60;
const night = ({ minute }: Scene): boolean => minute >= 1170 || minute < 300;

/** Things that come to mind on a plastic chair. The first that fit are told first. */
export const THOUGHTS: readonly Thought[] = [
  { when: hour(5, 7), words: 'Milk, newspaper, pressure cooker. In that order, every day, in every house.' },
  { when: hour(5, 8), words: 'Before seven this city is almost polite.' },
  { when: hour(7, 10), words: 'Everybody is late. From here it looks like a festival.' },
  { when: hour(11, 16), words: 'Only the tanks and me. Neither of us is full.' },
  { when: hour(12, 16), words: 'Somebody down there is selling something. I cannot tell what. Nobody ever could.' },
  { when: hour(16, 18.4), words: 'Kites. Not one of them has a manager.' },
  { when: hour(17, 18.2), words: 'The sun goes down behind flats that are nearly ready. They have been nearly ready since I came.' },
  { when: hour(17.4, 18.6), words: 'Same sun as at home. It just works harder here.' },
  { when: hour(18.2, 20), words: 'One by one the kitchens light up. Four of them are making the same lentils.' },
  { when: night, words: 'Every window is somebody who also said it was only for two years.' },
  { when: night, words: 'From up here you cannot see a single rent agreement.' },
  { when: scene => night(scene) && scene.clear > 0.55, words: 'Stars. Actual ones. I counted sixteen and then lost my place.' },
  { when: scene => night(scene) && scene.clear < 0.3, words: 'That one is a star. No, it is landing.' },
  { when: ({ sky }) => sky.smog > 0.55, words: 'The old tower was here yesterday. It will come back when the wind does.' },
  { when: ({ sky }) => sky.fog > 0.5, words: 'Fog. They have switched the city off to save electricity.' },
  { when: ({ sky }) => sky.puddles > 0.4 && sky.rain < 0.05, words: 'After rain you can see all the way to the ridge. The ridge looks surprised too.' },
  { when: ({ season }) => season === 'summer', words: 'Too hot to think. I recommend it.' },
  { when: ({ season }) => season === 'winter', words: 'Winter sun. The only heater Aunty does not charge for.' },
  { when: ({ season }) => season === 'monsoon', words: 'It smells of wet cement and somebody frying something wonderful.' },
  { words: 'Papa would have fixed that parapet by now. He would have made me hold the bucket.' },
  { words: 'Mum asks if I have friends here. I should bring her up and show her.' },
  { words: 'Nobody needs anything from me for ten minutes. I keep checking.' },
  { words: 'That tank has been dripping since I moved in. It is the most regular thing in my life.' },
  { words: 'I came for one year and a laptop. The laptop has given up first.' },
];

export const NOTICED = {
  train: ['The metro. Nine hundred people looking at nine hundred phones.', 'Last coach is full. The one after it is a lie.', 'If I lean out I can see who is getting a seat. Nobody.'],
  plane: ['Somebody up there has a window seat and no idea about us.', 'One day. With a window. And a proper bag.'],
  enough: 'All right. That is enough city for one day.',
} as const;

/** Said across the lane, a new one every day. */
export const CHATS: Record<Neighbour, readonly string[]> = {
  neha: [
    '"You live here? I thought that roof belonged to the pickles."',
    '"My father calls this wasting time. He used to waste it on the same spot."',
    '"At work I say circle back. Up here things actually circle back."',
    '"Look left, breathe out, then pull. My grandmother taught me. She was ruthless."',
    '"They offered me a job in Bangalore. Better money, no roof. I am thinking. Slowly."',
    '"When I am sad I come up and cut somebody. In kites, I mean."',
    '"You have become better, you know. Not at kites. At standing still."',
    '"If you ever leave that building, tell me first. I will need a new target."',
  ],
  sharma: [
    '"Forty-two went out, forty-two came back. Can your company say that?"',
    '"This one is called Minister. Eats everything, delivers nothing."',
    '"Thirty-four years in the electricity board. My own house has cuts. That is integrity."',
    '"They always come home. My son is in Toronto. But the birds, they come home."',
    '"You whistle like a kettle. Lower. Like you are not asking."',
    '"Cotton line only, son. My white one still limps on cold days."',
  ],
  pappu: [
    '"Mister, what is seven times eight? No reason."',
    '"I am not on the wall. The wall is under me."',
    '"When I grow up I will be a pilot. Or a kite. Whichever has less maths."',
    '"Mummy says you are an example. She did not say of what."',
    '"Mister, my tooth fell out. I threw it on your roof for luck. Did it land?"',
  ],
};

export const DISH = [
  '"It came! It came! No. Gone."',
  '"Left. My left. The television’s left."',
  '"Now there are two of everybody. Leave it, they look healthy."',
  '"Do not move! Stay like that! For one hour!"',
] as const;

export const PICKLES = [
  'Mango, lime, chilli. The sun is doing all the work and Aunty takes the credit.',
  '“I can hear you looking at them.” That was from two floors down.',
  'I have turned them towards the sun. I touched only the lids. In court I will say only the lids.',
] as const;

export const CAT = ['He owns the building. Aunty only collects.', 'Warm, orange, unemployed. I have never envied anybody more.', 'He opened one eye. That is a promotion.'] as const;

/** After beating each flyer on the ladder for the first time, lowest first. The last one gets more than a line. */
export const WINS = [
  'I have beaten a nine-year-old. I will be mentioning it at work.',
  'Two boys, one kite, and now a legal dispute about whose fault it was.',
  'Mr Sharma saluted. I think he was also shading his eyes, but I am taking the salute.',
  'She is writing something down. I have become a data point.',
  'Eleven people saw that live. Twelve, he says. His mother joined.',
  'Two feet of tiger, going slowly over the metro line. Even I clapped.',
  'I have cut my landlady’s kite. There are things a lease does not cover.',
  'I did not look left. I looked left once, and that was a lie.',
  'He folded his hands at me. Fifty-one years. I folded mine so fast I dropped the spool.',
] as const;

export const LOSSES = [
  'again. I need a better kite, or a better wrist.',
  'did not even stop chewing.',
  'waved. A nice wave. I would have preferred an insult.',
  'had already turned to the next roof.',
] as const;
