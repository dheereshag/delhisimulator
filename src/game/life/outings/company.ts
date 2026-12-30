import type { Neighbour } from '../../art/friends.ts';
import { festivalOn } from '../../calendar.ts';
import { formatClock, isSunday } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { befriend, friendOf, hearts } from '../social.ts';
import { doneToday } from './days.ts';
import { patchOutings, type TripId } from './places.ts';

/** Hearts before somebody gives up an afternoon for him. */
export const COMES_AT = 3;

/** What each of them says on arriving, and once more after a while. */
type Remarks = Readonly<Record<TripId, readonly [string, string]>>;

export const REMARKS: Readonly<Record<Neighbour, Remarks>> = {
  priya: {
    chandni: ['Eleven hundred years of wires, and it is still up. Mine falls over when somebody changes the font.', 'I have been awake for two hours and nobody has asked me to join a call. What is this place?'],
    indiagate: ['Grass. I had read about it.', 'If I fall asleep on this lawn, then leave me here. I mean that technically.'],
    cp: ['I came here for an interview once. I walked round the circle three times. It is a circle. Nobody warns you.', 'Do not tell me what time it is. I am trying something.'],
    hauzkhas: ['It is so quiet that I can hear my own to-do list.', 'I am going to sit here and not optimise anything.'],
    dillihaat: ['Everything here has been made by somebody with hands. My whole life’s work fits on a stick.', 'I have bought a very small elephant. I do not want to discuss it.'],
  },
  rohit: {
    chandni: ['Look at that rickshaw man. That is footwork! That is a natural opener!', 'I have eaten four. As captain, I had to know what the team would be facing.'],
    indiagate: ['Flat, dry, short boundary on the canal side. Whose ground is this? Whom do I have to ask?', 'Those kids need a wicketkeeper. I am only saying it. I am already going. I am staying. All right.'],
    cp: ['These columns are exactly one pitch apart. I have paced it out. Twice.', 'I sold a policy here once. To myself. It is a long story and it is not over.'],
    hauzkhas: ['How long does it take to run round that? Somebody has to ask it.', 'The deer are looking at my run-up. They have notes.'],
    dillihaat: ['I do not dance. I warm up to music.', 'My mother would like that. My mother would like that as well. I need a second salary.'],
  },
  neha: {
    chandni: ['The best kite string in Delhi used to come from this lane. Do not touch anything. Do not say “kite”.', 'That building breaks nine regulations. I love it. I would defend it.'],
    indiagate: ['Wind from the west, four knots, no trees. And I have left the kites at home. I may cry.', 'Technically, one may not sit on the grass. Move over.'],
    cp: ['Everybody who signs anything important has an office behind one of these columns. One day there will be a very small brass plate. NEHA. That is all.', 'Give me the book. I only want to see how it ends. ...It was the landlord. It always is.'],
    hauzkhas: ['Six hundred years, and nobody has got planning permission for the café.', 'I have not thought about the exam for eleven minutes. Now I have. That was your fault, you looked at me.'],
    dillihaat: ['Thirty rupees to come in. On what basis? ...It is very nice. I withdraw the question.', 'Do not bargain for me. I will do it. It is not about the money. It has never been about the money.'],
  },
  imran: {
    chandni: ['My mother’s whole kitchen comes from this street. She can smell on me which shop I went to.', 'No order has ever been delivered in this lane. We only throw it in the right direction.'],
    indiagate: ['I ride round this forty times a week. I had never seen the front of it.', 'My shoulders have come down. You did that. Do not let anybody tell you that you did not.'],
    cp: ['Here you get two stars if you use the lift. Today I am going to stand in it, and go up, and come down.', 'Four hundred people in this circle, and none of them has asked me where their soup is.'],
    hauzkhas: ['Listen. No horns. ...I do not trust it.', 'My mother has asked whether you eat enough. I said that I would look. Eat something, so that I am not lying.'],
    dillihaat: ['There are eleven states’ dinners in here, and not one of them has to be somewhere in thirty minutes.', 'I am having mine sitting down. On a chair. With a plate. Take a picture.'],
  },
  kavya: {
    chandni: ['Stop. The man with the sack. The blue door. The cat. ...It has gone. It was very good.', 'There is so much here that I have put the camera away. One should not eat with both hands.'],
    indiagate: ['Everybody photographs the arch. Turn round. Look at them all with their arms up. As though it were robbing them.', 'In four minutes the light is going to do something. Do not talk. ...There.'],
    cp: ['Between the third and the fourth column. Go through it. No, normally. You have forgotten how that goes. Yes. That.', 'I like the white here best where it has given up being white.'],
    hauzkhas: ['Two forts. The one that is upside down has better light.', 'That man has been painting the same tree for a year. I have photographed him painting it since March. One day somebody will write about me, and then we shall be complete.'],
    dillihaat: ['Too many colours. I shall have to take it in black and white, and be polite about it.', 'Did you see the potter’s left hand? The right one is showing off. The left one is doing it.'],
  },
  uncle: {
    chandni: ['I had this round for two years. There is a house here that has three number sevens. They have never once had the wrong post. They read it all, and then they pass it on.', 'In 1978 a goat ate a registered letter at that corner. There was an inquiry.'],
    indiagate: ['My father’s cousin is up there. Third row, from the left. I say good morning to him when I pass.', 'Let us sit. On the shady side. I have told you about the shady side.'],
    cp: ['That is where the head office was. I came here for my long-service medal. They had spelt it “long-servile”.', 'One could post a letter here at noon, and it would be across the river by four. Now it is there before one has thought about it.'],
    hauzkhas: ['Nobody lives here. So no letters. I find that restful, and a little rude.', 'That duck has been following us. I respect that. It has a route.'],
    dillihaat: ['A stamp from every state. I mean the food. It is the same principle.', 'I have a thing about baskets. My wife knew it. She used to say: three is enough, Mishra.'],
  },
  aunty: {
    chandni: ['Hold your wallet. Hold my bag. Hold the wallet with the hand that is holding the bag.', 'That is not saffron. I have not said anything. But that is not saffron.'],
    indiagate: ['Do not sit on the grass, it is damp. ...Move over.', 'Look at that child with the ice cream. On that shirt. I am not going to say anything. MADAM. THE SHIRT.'],
    cp: ['I bought my wedding shoes here. From that shop. It was already too expensive then.', 'Forty rupees for a photocopy of a menu. I am going to say something. You can go and stand over there.'],
    hauzkhas: ['Somebody should sweep that.', 'My husband proposed to me on that bench. Or on one like it. He said, “The rent is reasonable.” ...Do not look at me like that. It was very nice.'],
    dillihaat: ['Six hundred for a cushion! For six hundred I can get you a cushion with a man on it.', 'You see how they have swept it? Before eight. I asked.'],
  },
  chai_tapri: {
    chandni: ['The tea here is good. I am telling you that once.', 'That kettle is a hundred years old. Look at how it stands. It has never once apologised.'],
    indiagate: ['Thirty tea sellers on this lawn. I have nodded to all of them. We have an agreement.', 'It is odd, being the one who sits.'],
    cp: ['A hundred and eighty rupees. For tea. With a leaf drawn on it. The leaf was good.', 'Who is at the stall? Nobody is at the stall. I do not want to talk about it. ...It is quite nice.'],
    hauzkhas: ['My father wanted to see this. He never had a Tuesday free.', 'You need not fill it up, you know. The quiet. It is not a glass.'],
    dillihaat: ['Clay cups. Made here, thrown away here. That is a whole life. I find it very clean.', 'I have asked the man about his ginger. He told me. I am going to have to think about everything again.'],
  },
  general_store: {
    chandni: ['Wholesale! Do you smell it? That is wholesale!', 'I have not bought anything. This is a sample. This is also a sample. That is a sack.'],
    indiagate: ['How much does he want for the ice cream? And what does he pay? ...I must sit down.', 'Nobody here owes me anything. I keep looking at people, and there is nothing.'],
    cp: ['Rent in this circle is per breath. Breathe out slowly.', 'He has three hundred shirts on the shelf, and not one string to tie them up with. String! It is always the string.'],
    hauzkhas: ['It is a very large property for one tomb.', 'The ducks are being given proper bread. I sell that bread. They do not know what it costs.'],
    dillihaat: ['“Fixed price.” Ha. HA. Watch.', 'I shall take one for the shop. Not to sell. For the shop.'],
  },
  mobile_shop: {
    chandni: ['There is one street here that is only screws. ONLY SCREWS. I need a moment.', 'He repaired it with a fork. I have seen it with my own eyes. We are all amateurs.'],
    indiagate: ['Four hundred people, and every one of them is holding it upside down so that the speaker is covered.', 'Those flying lights have an eleven-rupee circuit. It is a beautiful circuit.'],
    cp: ['Down there, in the underground market, is where telephones go when they die. And then they do not die.', 'I could have a shop here. I would have to sell the shop to pay for the sign.'],
    hauzkhas: ['One bar. Half a bar. None. ...Oh. That is quite pleasant.', 'A boat has no parts. What do they do when it breaks? They wait? They just WAIT?'],
    dillihaat: ['That puppet has six strings and does everything. My phone has a billion switches and cannot find my mother.', 'I am going to make one of those. Without instructions. Pray for the kitchen.'],
  },
  boss: {
    chandni: ['I have not been here since I was a boy. I was four foot tall, and it was exactly as loud.', 'I would like it noted that I have eaten with my hands. In a tie.'],
    indiagate: ['I have scheduled this. It says “offsite”.', 'Is this what people do? On a day? They just... are here?'],
    cp: ['Our first office was up there. Four desks and a pigeon. It was the best team that I have ever had. The pigeon was punctual.', 'Let us walk round once more. There is no agenda. I have looked.'],
    hauzkhas: ['I notice that nobody is steering that boat. It seems to be going quite well.', 'That is a very good fern. Do you mind if I... I shall be one minute. It is a professional matter.'],
    dillihaat: ['Somebody has made this whole thing by himself. With no approvals.', 'I have been asked to dance. I said I would circle back. ...I think that I am going to circle back.'],
  },
};

/** What they say about something he has just done, well or badly. */
export const VERDICTS: Readonly<Record<Neighbour, readonly [well: string, badly: string]>> = {
  priya: ['That ran without errors. I am a little jealous.', 'It worked in testing.'], rohit: ['SHOT! ...Sorry. Habit.', 'We go again. That is all. We go again.'],
  neha: ['I have no objection. Write it down, it is rare.', 'I will say that you tried. Under oath.'], imran: ['Five stars. And I never give five stars.', 'Happens. Two cars ahead next time.'],
  kavya: ['You had your real face on. All the way through.', 'It was wonderful. No, it was dreadful. But it was wonderful.'], uncle: ['Delivered. By hand. In good condition.', 'Returned to sender. It happens to the best.'],
  aunty: ['Hm. ...I have seen worse. I have not seen much better.', 'Wipe your face. Nobody saw. Everybody saw, but wipe your face.'], chai_tapri: ['Good.', 'It is only the first glass.'],
  general_store: ['That was worth more than you paid for it. Do not tell them.', 'Well. That one we write off.'], mobile_shop: ['You did that without a manual!', 'Switch yourself off and on again.'],
  boss: ['Exceeds expectations. That is a real category, I have never used it.', 'Let us call it a learning. That is what I call everything.'],
};

export const comes = (state: SimState, id: Neighbour): boolean => friendOf(state, id).met && hearts(state, id) >= COMES_AT;

/** Which of the two remarks is still to come, or null. */
export function remark(state: SimState): { text: string; key: string } | null {
  const { trip } = state.life.outings;
  if (!trip?.friend) return null;
  const lines = REMARKS[trip.friend as Neighbour]?.[trip.place as TripId] ?? [];
  const at = lines.findIndex((_, i) => !trip.said.includes('r' + i));
  return at < 0 ? null : { text: lines[at], key: 'r' + at };
}

export function said(state: SimState, key: string): SimState {
  const { trip } = state.life.outings;
  return trip ? patchOutings(state, { trip: { ...trip, said: [...trip.said, key] } }) : state;
}

/** A day out is worth more than a conversation, once a day. */
export function shareDay(state: SimState): SimState {
  const { trip } = state.life.outings;
  if (!trip?.friend || trip.said.includes('home')) return state;
  return befriend(said(state, 'home'), trip.friend as Neighbour, 30);
}

/** Weekday hours in which they can get away. On Sundays and festivals everybody can. */
const FREE: Readonly<Partial<Record<Neighbour, readonly [from: number, to: number]>>> = {
  priya: [0, 24], kavya: [0, 24], uncle: [9, 19], aunty: [10, 16], neha: [15, 24], rohit: [17, 24],
};

/** Why they are not coming today, or null when they have already found their shoes. */
export function excuse(state: SimState, id: Neighbour): string | null {
  if (doneToday(state, 'with:' + id)) return 'has been out with you today';
  if (isSunday(state.day) || festivalOn(state.day)) return null;
  const hours = FREE[id];
  if (!hours) return 'works, except on Sundays';
  const hour = state.minuteOfDay / 60;
  return hour >= hours[0] && hour < hours[1] ? null : `is free from ${formatClock(hours[0] * 60)}`;
}
