import type { SimState } from '../../types.ts';
import { dayRoll } from '../../weather.ts';
import { applyEffects } from '../effects.ts';
import { befriend, friendOf, message, patchSocial, setFriend, FRIENDS, type FriendId } from '../social.ts';
import { stat } from '../stats.ts';
import { FRIEND_IDS, isFamily } from './index.ts';
import { byName, isBirthday } from './talk.ts';

// --- The serial ---

/** Told on the telephone, one piece a day. Everything in it happened, says Mum. */
export const EPISODES = [
  'Now listen. In the night Mrs. Pandey’s big brass pot disappeared. The WEDDING pot. It holds forty litres. How do you lose forty litres?',
  'The pot. So: it was still there at milking time. The postman saw it. He even greeted it, he says. He greets everything.',
  'Mrs. Pandey says that somebody carried it off. I said, “Carried? You need three men for that.” Then she looked at your father. He is one man at most.',
  'There are scratches on the road! Two long ones, side by side, going towards the well. Your father has found them. Now he wears his hat indoors.',
  'The well was searched. They let down the Pandeys’ youngest on a rope. He came up with a slipper from 1998 and a very good mood.',
  'The slipper was mine. I had always said that somebody took it. Nobody wanted to believe me. I have put it on the wall.',
  'So, the pot. The teacher has drawn a map, with arrows. There are more arrows on it than we have houses. She suspects “an outsider”. The nearest outsider is the bus driver.',
  'The bus driver was questioned, at the stop, through the window. He said, “I have a bus. What do I want with a pot?” Everybody found that very convincing. That made him suspicious.',
  'Now it is getting interesting. In the night somebody heard it. The pot. It hums when there is wind in it, you see. Yours truly heard it as well. From BEHIND the school.',
  'Your father and I went to look. At night, with the torch. We held hands because of the ditch. It was quite nice, in fact. We did not find any pot.',
  'Mrs. Pandey now cooks in small pots. Eleven of them, all at once. She runs up and down like a drummer. She has got thinner. She says that it suits her.',
  'Guddi has put up a poster. MISSING, it says, and under it a drawing of the pot. It looks so sad. Three people have cried. One of them has brought a pot. It was the wrong one.',
  'Something has happened! The goat came home with soot on her nose. Our goat. On the NOSE. She will not say anything.',
  'We followed the goat. All of us. The teacher as well, with the map. She walked quite slowly, for the look of it. Past the school, down to the old brick kiln. And there it stood.',
  'In the pot there were seven puppies. SEVEN. And their mother. It was dry in there, and round, and out of the wind. Somebody had put in a blanket. It was a good one, with a B on it. It was the bus driver’s.',
  'He had found her on the road, in the rain, so heavy that she could not walk. He had taken the first thing that was big enough. He had wanted to bring it back, but then one of them had opened its eyes.',
  'And Mrs. Pandey? She stood there. Everybody waited. Then she said, “Well, one can’t cook in THAT any more,” and she sat down on the ground in her good sari.',
  'Six of them have homes by now. The bus driver has got one, it rides along at the front. The teacher has got one. It has eaten the map. Mrs. Pandey has taken two. She has told nobody. Everybody knows.',
  'And the seventh? Your father says that we do not need a dog. He said it out by the well, to the dog. She is called Slipper.',
  'The wedding was yesterday. They cooked in eleven pots. In the big one there were flowers, and in the flowers sat Slipper. So. That was that. ...Wait until I tell you what has happened with the postman.',
] as const;

/** Nothing left of the serial, but a call is still a call. */
const AFTERWARDS = [
  'Slipper has learned to ring the school bell. We have had four breaks today.', 'Your father has been to the barber. We are not talking about it.',
  'The well is up by two fingers. He showed me which two.', 'Mrs. Pandey has sent over a plate. It was not even empty before. I am worried.', 'The bus was on time. People stood there and did not know what to do.',
] as const;

export const episode = (state: SimState): string => {
  const { episode: next } = state.life.social;
  return EPISODES[next] ?? AFTERWARDS[(next - EPISODES.length) % AFTERWARDS.length];
};

export const calledToday = ({ day, life: { social } }: SimState): boolean => social.calledOn === day;

/** Once a day a call home does more for him than most meals. */
export const hangUp = (state: SimState): SimState => calledToday(state) ? state
  : applyEffects(patchSocial(state, { calledOn: state.day, episode: state.life.social.episode + 1 }), { fun: 10, energy: 3 });

// --- Money ---

export const SUMS = [500, 1000, 2000] as const;
const WARMTH = 0.02;

export function sendHome(state: SimState, amount: number): SimState {
  if (state.balanceInr < amount) return state;
  const sent = applyEffects(patchSocial(state, { sentOn: state.day }), { cash: -amount, stats: { sentHome: amount }, fun: 4 });
  return befriend(sent, 'mom', amount * WARMTH);
}

interface News { at: number; about: string; from: FriendId; text: string }

/** What becomes of the money he sends, by how much there has been in all. He hears of it the next day. */
export const NEWS: readonly News[] = [
  { at: 500, about: 'The gas bottle', from: 'mom', text: 'It has come. You should not have. I have put it in the tin. No, not in the tin. I have paid the gas. Your father has lit the ring twice, just to look.' },
  { at: 2000, about: 'A new pressure cooker', from: 'mom', text: 'There is a new pressure cooker! The old one always spat at your father. This one whistles so politely that nobody dares to go in.' },
  { at: 4000, about: 'Guddi’s entrance fee', from: 'guddi', text: 'mum has paid my exam fee. she said it was “from the tin”. there is nothing in the tin. i have looked. it says YOUR NAME on the receipt. i am going to draw you so well' },
  { at: 7000, about: 'Tiles for the roof', from: 'mom', text: 'They have put up the tiles. Forty-one new ones. Your father says that you can see from the road which ones they are. He has walked out to the road three times today to look.' },
  { at: 7000, about: 'The first dry night', from: 'guddi', text: 'it rained all night and NOTHING came in. it was so quiet that nobody could sleep. mum has put the pot under there anyway. in case it is lonely' },
  { at: 12000, about: 'Spectacles', from: 'mom', text: 'Your father has got spectacles. He did not want any. Now he has read the newspaper aloud, all of it, with the advertisements. Then he read out your letter. I had thought that he had read it.' },
  { at: 18000, about: 'Guddi’s course', from: 'guddi', text: 'THE COURSE. the whole FIRST YEAR. they rang me from the office to ask who [your name] was. i said my brother. they said “you must be close”. i said no he is three hundred kilometres away. then i cried on a lady called Reception' },
  { at: 26000, about: 'A lamp at the bridge', from: 'mom', text: 'I must confess something to you. It was not for us, this time. There has never been a light down at the bridge, where the bus stops. Now there is one. When you come, you will see where to put your feet.' },
];

/** Everything he has brought about at home, for the phone. */
export const doneAtHome = (state: SimState): News[] => NEWS.slice(0, state.life.social.news);

function newsFrom(state: SimState): SimState {
  const { news, sentOn } = state.life.social;
  const next = NEWS[news];
  if (!next || sentOn >= state.day || stat(state, 'sentHome') < next.at) return state;
  return patchSocial(message(state, FRIENDS[next.from], byName(state, next.text)), { news: news + 1 });
}

// --- What comes by itself ---

const CHAOS = [
  'do you think that a comma is lonely', 'dad has sat on the good font', 'the goat is on the roof. nobody is worried except the roof',
  'found a sign that says NO SIGNS. i have to lie down', 'mum asked what a “meme” is so i showed her one of her. she has it as her background now', 'what are you wearing. never mind. i can imagine',
  'i have drawn the lane from your description. is it really that thin. are YOU that thin', 'there is a bug on the letter Q in the library and it is an improvement',
  'dont panic but i have cut my own hair. ok panic', 'you left a sock here. it has been promoted. it is on the wall', 'send me a photo of something blue. dont ask', 'the blue was perfect. dont ask',
  'mrs pandey has said “how nice” to ME. what did i DO', 'i have told everybody at school that you live in a tower. do NOT send a picture of the lane',
] as const;
const CHAOS_SHARE = 0.4;
const WEEK = 7;
const MISSED = [
  'I am not ringing, I am only writing. The peas are good this year. That was all.', 'You are busy, I know. I told your father. He said, “He is busy.” We have both said it now.',
  'There was a train in my soap opera today and I thought of you. You need not ring back. I only wanted to have told somebody.',
] as const;

const lastNote = (state: SimState, kind: string): number => state.life.social.notes[kind] ?? 0;
const noted = (state: SimState, kind: string): SimState => patchSocial(state, { notes: { ...state.life.social.notes, [kind]: state.day } });

/** Guddi sends what goes through her head. */
function chaos(state: SimState): SimState {
  if (state.day < 2 || dayRoll(state.day, 811) > CHAOS_SHARE) return state;
  const count = state.life.social.chosen.chaos ?? 0;
  return patchSocial(message(state, FRIENDS.guddi, CHAOS[count % CHAOS.length]), { chosen: { ...state.life.social.chosen, chaos: count + 1 } });
}

/** A week without a word is noticed. It is not held against him. */
function missed(state: SimState): SimState {
  const quiet = state.day - Math.max(1, state.life.social.calledOn, lastNote(state, 'missed'));
  return quiet < WEEK ? state : noted(message(state, FRIENDS.mom, MISSED[Math.floor(state.day / WEEK) % MISSED.length]), 'missed');
}

/** Somebody always knows whose birthday it is. */
function birthdays(state: SimState): SimState {
  const who = FRIEND_IDS.find(id => isBirthday(id, state.day) && (isFamily(id) || friendOf(state, id).met));
  if (!who) return state;
  const [from, text] = who === 'mom' ? [FRIENDS.guddi, 'it is mums birthday. TODAY. i am telling you this as your lawyer']
    : who === 'guddi' ? [FRIENDS.mom, 'Your sister is nineteen today. She has been awake since five and says that it does not matter to her at all.']
      : [who === 'uncle' ? FRIENDS.chai_tapri : FRIENDS.uncle, `It is ${FRIENDS[who]}’s birthday today. You did not hear that from me.`];
  return message(state, from, text);
}

const MORNING = 8 * 60;

/** The post of a new day. Runs once, from eight in the morning. */
export function morningPost(state: SimState): SimState {
  if (state.minuteOfDay < MORNING || lastNote(state, 'post') === state.day) return state;
  return [newsFrom, birthdays, missed, chaos].reduce((now, letter) => letter(now), noted(state, 'post'));
}

const WELCOME = 'Have you eaten? This is your mother. Guddi has put me into your telephone under “Contacts”. Something has happened to Mrs. Pandey’s pot. Ring me, I can’t write it down.';
const ALWAYS_LOVED = 150;

/** Family are never strangers. */
export function acquainted(state: SimState): SimState {
  if (friendOf(state, 'mom').met) return state;
  const known = FRIEND_IDS.filter(isFamily).reduce((now, id) => setFriend(now, id, { met: true, points: Math.max(ALWAYS_LOVED, friendOf(now, id).points) }), state);
  return message(known, FRIENDS.mom, WELCOME);
}
