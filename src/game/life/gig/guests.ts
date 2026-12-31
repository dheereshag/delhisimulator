import type { CastId } from '../../art/gig/cast.ts';
import type { Beat, Reply } from './regulars.ts';
import type { DishId } from './goods.ts';

export interface Guest extends Beat {
  name: string;
  face: CastId;
  /** Only for these. Without a list, anything will do. */
  dishes?: readonly DishId[];
  tip: number;
}

function guest(name: string, face: CastId, tip: number, say: string, warm: string, warmReply: string, cheeky: string, cheekyReply: string, dishes?: readonly DishId[]): Guest {
  return { name, face, tip, say, dishes, options: [{ tone: 'warm', label: warm, reply: warmReply }, { tone: 'cheeky', label: cheeky, reply: cheekyReply }] };
}

/** People met once. Everyone still gets a name and a last word. */
export const GUESTS: readonly Guest[] = [
  guest('Mr. Chopra', 'uncle', 12, 'The app said eleven minutes. I put the water on, I laid the table, I called my mother. Eleven minutes.',
    'The app has never met the traffic light.', 'It should. They’d get along. Neither of them listens.', 'Did your mother pick up?', 'She’s still talking. She says hello.'),
  guest('Rukmini', 'mother', 18, 'Quietly. The baby has slept for the first time since the monsoon.',
    '(Hand it over like a bomb.)', '(She mouths: thank you. She means it.)', '(Whisper) Happy monsoon.', '(She laughs into her sleeve. The baby sleeps on.)'),
  guest('Deepak and Dhruv', 'lad', 14, 'We’ve been arguing for an hour. Is it a side dish or a main dish? You decide. Your word is final.',
    'It’s a main dish if you’re hungry.', 'That’s … annoyingly wise. Dhruv, get the big plates.', 'It’s evidence now.', 'He’s right. We should eat the evidence.'),
  guest('Mrs. Bhatia', 'aunty', 20, 'Twelve guests. I told them I cooked. Give it to me through the kitchen window and you never saw me.',
    'Smells home-made to me.', 'Oh, you’re good. Take this, and forget the window.', 'My compliments to the chef.', 'She’s very humble. She’s also putting it in her own pots.', ['chole', 'biryani', 'momos', 'soup', 'jalebi']),
  guest('Sameer', 'coder', 9, 'I ordered this for a date. She’s here. She’s ordered also. We’ve both ordered the same thing from the same place.',
    'Sounds like it’s going well.', 'It is? It is! I’m going back in.', 'I’ll bring the second one slowly.', 'Take an hour. Take two.'),
  guest('Office No. 4', 'clerk', 10, 'Is that for Finance? Say it’s for Finance. Finance never gets anything.',
    'It’s for Finance.', 'He said it. You all heard him. Finance!', 'I’ll need that in triplicate.', 'Finally, somebody who understands us.'),
  guest('Tara', 'tara', 12, 'You’re my first visitor in this flat. I moved in this morning. The fork is in a box called BATHROOM.',
    'Welcome to Uttam Nagar.', 'Oh. Thank you. I was waiting for someone to say that.', 'Check the box called FRAGILE.', 'That’s where I put the hammer.'),
  guest('Mr. Verghese', 'uncle', 15, 'My wife has gone to her sister’s for a week. On day one I ordered in. On day two I also ordered in. This is day three.',
    'There’s always rice.', 'You say that as if I know which jar is the rice.', 'Four days to go, sir.', 'She called. She knows. She could hear the wrapper.'),
  guest('The night editor', 'clerk', 11, 'I’ve written “sources say” nine times today. I’m going to eat this and then I’m going to be a source.',
    'What do sources say?', 'Sources say it’s hot. Sources are very pleased.', 'Off the record, there’s extra chutney.', 'I’m running it on page one.'),
  guest('Meenakshi', 'dancer', 14, 'Hold on, I’m on stage in ten minutes and I can’t bend in this costume. Can you put it in my hand? Lower. Thank you.',
    'Good luck out there.', 'The feet know it. It’s only the rest of me that’s nervous.', 'Will the bells fit in the bag?', 'Hundred and eight of them. They’ve already eaten.'),
  guest('The new tenant', 'lad', 8, 'Did the landlord see you? He counts visitors. Then he counts water.',
    'I came round the back.', 'You’re a professional. In another life you were a cat.', 'I told him I’m the plumber.', 'Oh no. Now he’ll want you to look at the tank.'),
  guest('Rehana', 'tara', 13, 'I’ve typed your thank-you message four times. It keeps changing “thanks” to “tanks”.',
    'Tanks are fine too.', 'Then many tanks. All the tanks.', 'I’ll park them outside.', 'Mind the bicycle.'),
  guest('Karim the drummer', 'musician', 16, 'Wait. Your scooter, at the corner. It misfires in seven. Do it again, I’ll get the drums.',
    'It does that on its own.', 'The best ones do. Dha, dhin, phut. Beautiful.', 'It’s available for weddings.', 'Bring it on the twelfth. I’m serious.'),
  guest('Pooja', 'tara', 12, 'It’s for the whole team. We shipped it. We don’t know what we shipped. But it’s shipped.',
    'Congratulations.', 'Thank you! You’re the first person outside who’s said that. Or inside.', 'Is it on fire yet?', 'A little. That’s why we ordered now.'),
  guest('Bittoo', 'lad', 10, 'I said near the big tree. You found it! Do you know how many riders have retired at that tree?',
    'It really is a big tree.', 'Isn’t it? My grandfather parked under it. The car’s still there, I think.', 'They should put it on the pin.', 'The tree has more visitors than the pin.'),
  guest('Aunty from 2B', 'aunty', 17, 'So thin. Does nobody feed you? You carry food all day and it doesn’t rub off?',
    'I eat, aunty. I promise.', 'Hm. Take this banana. Not for the bag. For you. Now.', 'It’s aerodynamic, aunty.', 'Aero-what? Eat the banana.'),
  guest('Night watch, block C', 'guard', 9, 'We’ve collected forty rupees each. This is the most important thing this block has decided all year.',
    'Who chose the dish?', 'There was a vote. There was a recount.', 'I hope it was unanimous.', 'Ramesh abstained. Ramesh gets no onion.'),
  guest('Prof. Sen', 'professor', 13, 'I’m marking ninety answer sheets on the French Revolution. One of them just says “sorry”.',
    'Did you give it marks?', 'Two. For honesty. More than Louis got.', 'Let them eat this, then.', 'Oh, very good. Two marks for you also.'),
  guest('Zubin', 'coder', 11, 'My gym trainer lives upstairs. If he comes down, this is yours and we’ve never met.',
    'Enjoy my dinner, then.', 'You’re a hero. He can hear a wrapper from three floors.', 'It’s mostly protein. Emotionally.', 'I’m going to tell him that. He’ll cry.'),
  guest('Little Ananya', 'girl', 8, 'Mummy says say thank you. Papa says ask if it’s hot. I want to know if you have a horn.',
    'You can press it once.', '…… That is the BEST horn.', 'Yes, and it’s very shy.', 'Then I’ll whisper at it.'),
  guest('Lt. Rawat', 'soldier', 16, 'Fourteen months at a post where the nearest delivery was a mule. I’ve ordered this three times today just to hear the bell.',
    'Welcome home.', 'Thank you. … Ring it once more before you go?', 'Was the mule on time?', 'Better than on time. He never once called to ask where I was.'),
  guest('Mrs. Lobo', 'aunty', 19, 'It’s my wedding anniversary. Forty-four years. He’s in there setting the table wrong. I’m going to say it’s perfect.',
    'Happy anniversary, ma’am.', 'Take a sweet. Take two. One’s from him, he doesn’t know it yet.', 'Forty-four years of wrong forks.', 'And one right one. Go on, go on.'),
  guest('The groom', 'towel', 22, 'Is that it? Is that THE coat? I’m getting married in this in an hour and until now I was getting married in a towel.',
    'You’ll look wonderful.', 'I’ll look DRESSED. That’s all I’ve prayed for.', 'The towel had character.', 'My mother said the same thing, but angrier.', ['sherwani']),
  guest('Kiaan and his mother', 'mother', 15, 'Is he okay? Is he scared? Did he see the metro? Kiaan has been standing at the window since lunch.',
    'He was very brave.', 'His name is Rocket. We decided before we met him.', 'He asked for the window seat.', 'He can have the whole window. There’s a castle.', ['goldfish']),
  guest('Grandpa Mathew', 'uncle', 12, 'My heart tablets. The girl at the shop put a smiley on the packet. Is that a side effect?',
    'It means get well soon.', 'Hm. In my day we had to imagine that. Thank you for hurrying, son.', 'Twice a day, after food.', 'You sound like my son. He’s in Perth. He also hurries.', ['medicine']),
  guest('Nikhil', 'coder', 13, 'You brought it back to life! Four hundred pictures of my dog were in there. And one of my family.',
    'What’s the dog’s name?', 'Manager. Because he does nothing and we all look at him.', 'I looked. He’s got better hair than you.', 'Everyone says that. My barber says that.', ['mobile']),
  guest('The bakery class', 'girl', 14, 'Three dozen! It’s our first cake. Teacher says you can’t make a cake without them. We tried. You can’t.',
    'Good luck with the cake.', 'If it rises, we’re naming it after you.', 'Count them again tomorrow.', 'We’re going to need more eggs. I can tell.', ['eggs']),
];

/** The customer's line when it went badly, and three ways of taking it. */
export const UPSET = {
  late: [
    'I was hungry when I ordered this. Now I’m only curious.',
    'I’ve been watching your little scooter on the map. It stopped. I aged. It started again.',
    'We ate. We had to. There was a biscuit and there were four of us.',
    'It’s all right. I’ve been to bed and got up again.',
  ],
  broken: [
    'This was food. Now it’s a bag with something on its mind.',
    'Is there a lid? Was there ever a lid?',
    'I see it came by the scenic route. All of it. At the same time.',
    'I’ll need a spoon for this. And I’d ordered something flat.',
  ],
} as const;

export const APOLOGIES: readonly Reply[] = [
  { tone: 'warm', label: 'That’s my fault. I’m sorry.', reply: 'Hm. Nobody says that any more. … All right. It’s all right.' },
  { tone: 'cheeky', label: 'I aimed for the road. The road moved.', reply: 'That road has been moving since 1998. Fine. You’re forgiven, the road isn’t.' },
];

export const REFUND = 30;
export const REFUND_REPLY = 'No, no, keep … well. All right. That’s decent of you. I’ll say so in the app.';
