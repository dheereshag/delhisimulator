import type { Kind } from '../flowers.ts';

/** What somebody thinks of a flower: their own one, everything else, and a bunch with a string round it. */
export interface Taste {
  loves?: Kind;
  love?: string;
  thanks: string;
  /** Said instead of taking it. He keeps the flower. */
  refuses?: true;
}

/** By the id each of them has in their own part of the game. */
export const TASTES: Readonly<Record<string, Taste>> = {
  // His friends
  aunty: { loves: 'hibiscus', love: 'A red hibiscus. My mother grew these in an oil tin. Rent is still on the first.', thanks: 'For me? Did you break something? Show me what you broke.' },
  chai_tapri: { loves: 'marigold', love: 'This one goes on the kettle. Today the kettle is getting married.', thanks: 'A flower for a man who smells of ginger. Finally, a fair exchange.' },
  general_store: { loves: 'jasmine', love: 'My wife wore this. I shall put it by the scales, and be soft with the change until six.', thanks: 'I have no shelf for flowers. I shall put it in shampoo.' },
  mobile_shop: { loves: 'sunflower', love: 'Brother, it turns to the light by itself. No battery. How do they do it?', thanks: 'I will put it in my cover photo and say that a customer cried.' },
  uncle: { loves: 'rose', love: 'In 1974 I grew one like this on a balcony. Two judges came. I do not discuss who won.', thanks: 'Which municipal bed is this from? Do not tell me. I shall have to write a letter.' },
  priya: { loves: 'lantana', love: 'This grows out of a wall by the bus stop. I have been on its side for years.', thanks: 'It is going next to my plastic cactus. They can both pretend.' },
  rohit: { loves: 'sunflower', love: 'This is a sight screen with petals. I shall bat in front of it.', thanks: 'Is somebody watching? No? Then thank you. It is actually nice.' },
  neha: { loves: 'hibiscus', love: 'Did you know that it closes tonight? No meeting has ever done that.', thanks: 'I will put it in the glass with the pens. The pens need an example.' },
  imran: { loves: 'jasmine', love: 'My sister will say that I bought it for somebody. Let her work.', thanks: 'Can you cook it? No? Then it is really a present.' },
  kavya: { loves: 'jasmine', love: 'Quick, stand there, hold it, do not smile. That is the picture.', thanks: 'The light on this is good. The light on you is also fine.' },
  boss: { refuses: true, thanks: 'What is this, a resignation? Put it back in your pocket. We never saw it.' },
  // The lane
  kanta: { loves: 'marigold', love: 'It goes on the tap. If the tap feels respected, perhaps it will come at five.', thanks: 'Flowers! And who is going to carry the bucket, the flower?' },
  qadir: { loves: 'rose', love: 'This is a true red. I have been sold eleven reds this year, and not one of them was.', thanks: 'A buttonhole. For this I must first make you a jacket with a buttonhole.' },
  ramphal: { loves: 'lantana', love: 'She must not eat this one. So I shall wear it, and she will be jealous.', thanks: 'Thank you. Hold it higher. Higher. She has seen it.' },
  harbans: { loves: 'marigold', love: 'On the first day of route 47A there was one of these on the wheel. Exactly here.', thanks: 'Flowers travel free. That was my rule, and nobody ever read it.' },
  shabnam: { loves: 'sunflower', love: 'It is always facing the charger. I understand this flower.', thanks: 'Nothing to repair. I do not know what to do with my hands.' },
  pinky: { loves: 'bougainvillea', love: 'Pink! It is a team colour now. You are twelfth man.', thanks: 'Can I hit it? Only once. Fine, then I am keeping it.' },
  baldev: { loves: 'jasmine', love: 'There is a page in Ghalib that has been waiting for this since 1986.', thanks: 'Paper is nine a kilo. This I cannot weigh, it would be an insult to both.' },
  lovely: { loves: 'jasmine', love: 'In the hair, a little to the left. Now charge me ninety, I would pay it.', thanks: 'So he brings me a flower with those eyebrows. Sit down when you have time.' },
  ashok: { loves: 'marigold', love: 'Hold it so that my brother can see it from his window. A bit longer.', thanks: 'Did you give Alok one? Bigger or smaller?' },
  alok: { loves: 'marigold', love: 'Beautiful. Did you go to my brother’s door first? No? Then it is twice as beautiful.', thanks: 'Ashok has one? Then I need two. But thank you.' },
  leela: { loves: 'jasmine', love: 'It opens at night, like me. Finally, a colleague.', thanks: 'I shall put it by bed nine. She has had no visitors since Sunday.' },
  firoz: { loves: 'marigold', love: 'It is going on the mirror. The lady who counts my instalments will think that I am doing well.', thanks: 'It can ride in front. Seven seats now.' },
  omprakash: { loves: 'jasmine', love: 'I smell this at three every night and never found out whose it was. So it can be caught.', thanks: 'A thief takes flowers. You bring them. I shall write that down as an incident.' },
  presser: { loves: 'hibiscus', love: 'Leave it with me and I will press it. That is a joke. Also an offer.', thanks: 'No creases. Who did this one?' },
  barber: { loves: 'marigold', love: 'It is going behind the mirror, so everybody gets two. For the same price.', thanks: 'Good. Now the one chair and the one style have one flower.' },
  rekha: { loves: 'sunflower', love: 'That is my helmet. My helmet has a flower on it now. If anybody laughs, he digs.', thanks: 'The board says no plants. I did not write the board.' },
  gudiya: { loves: 'bougainvillea', love: 'It is made of paper! It grew paper! I am telling everybody.', thanks: 'I will give it water and it will be a tree, and you can sit under it, but not on Sundays.' },
  sonu: { loves: 'sunflower', love: 'It is bigger than my face. Look. Now you cannot see if I am out.', thanks: 'Is it for my mother? Or can it be for me?' },
  // Orchid Enclave
  mahipal: { refuses: true, thanks: 'On duty I may hold a stick and a register. With a flower I am a wedding guest. Walk on, sir.' },
  rukmini: { loves: 'marigold', love: 'In: one marigold. Reason: none. That is the first good entry this week.', thanks: 'I have forty thousand reasons in these books. This is a new one.' },
  hemlata: { loves: 'hibiscus', love: 'I dust eleven vases on Mondays. Nobody ever asked which flower I like. It is this one.', thanks: 'Not in a vase. I shall hold it. I know what vases do.' },
  savita: { loves: 'rose', love: 'It is the same as in the marble house. Only this one has a smell.', thanks: 'Kevin gets flowers on his birthday. Now it is one each.' },
  joyce: { loves: 'sunflower', love: 'We had a field of these behind the church. I am going to send my mother a picture of my hand.', thanks: 'Thank you. I will tell him it is from a friend. He is learning that word.' },
  bashir: { loves: 'rose', love: 'It goes on the dashboard. For one hour this car has an owner with taste.', thanks: 'Number 3 has a gardener for this. He has never been given one either.' },
  pearls: { loves: 'jasmine', love: 'Oh. My husband brought these on Fridays. Kevin, sit. It is a Friday.', thanks: 'How kind. Kevin, do not eat the gentleman’s flower. He has eaten it.' },
  arnav: { loves: 'sunflower', love: 'Is it real? It is bending. The ones at home do not bend.', thanks: 'Nobody has ever given me a thing that was not in a box.' },
  rohan: { loves: 'lantana', love: 'Grows anywhere, no funding, cannot be stopped. Can I use this in my deck?', thanks: 'I love it. What is its growth model? Oh. Growing.' },
  sen: { loves: 'jasmine', love: 'Thank you. I shall stay out here for six minutes instead of four.', thanks: 'I tell patients to stop and smell something. I never said that I had tried.' },
  irfan: { loves: 'rose', love: 'I will put it in the red one with no roof. Forty metres, but what a forty metres.', thanks: 'Keys I give back. This I am keeping.' },
  lakhan: { loves: 'lantana', love: 'We pull this one up every morning. Every morning it comes back. I have a lot of respect.', thanks: 'Twenty-six years of grass. This is the first thing here I may touch.' },
  devi: { loves: 'marigold', love: 'He may have one petal. He bites, he does not steal.', thanks: 'Step back a bit. Tax Refund thinks that it was addressed to him.' },
  ambika: { refuses: true, thanks: 'It is lovely. It is also yellow in a room that I have calmed down for nine years. Keep it.' },
  shirin: { loves: 'hibiscus', love: 'Rosa-sinensis. She has only today, and she came all this way. Do come in, my dear. I mean her.', thanks: 'A cut flower. I forgive you. Mr. Pinto may not.' },
  rebello: { refuses: true, thanks: 'Members may bring flowers on the third Thursday, in writing. Yours is only a flower.' },
  gavel: { loves: 'rose', love: 'One rose, no reserve, no other bidders. Sold, to me.', thanks: 'Do sit. What do you want for it? Nothing? You will never be rich.' },
  nina: { loves: 'lantana', love: 'It is genuine. And it is genuinely good. That happens about once a year.', thanks: 'Provenance? A hedge. I shall put that on the label.' },
  nandini: { loves: 'jasmine', love: 'It smells like four in the morning, when the bread and I are the only ones up.', thanks: 'It stands next to Fitzgerald. He is not used to competition.' },
  percival: { thanks: 'Sir has brought the only thing in this room without a price. I shall find it a spoon.' },
  ines: { loves: 'jasmine', love: 'Breathe in. No, really. This one I do not have to charge for.', thanks: 'People pay me for a recording of this.' },
  sol: { thanks: 'I shall put it in a glass with ice and an umbrella. It will be our best seller.' },
  shopgirl: { thanks: 'Is it pre-loved? Then I can say four thousand. No, no. Thank you.' },
  watchman: { loves: 'hibiscus', love: 'It lasts one day exactly. No repairs. I am quite moved.', thanks: 'It will be right once, and then it will stop. Many of us will.' },
  copyist: { thanks: 'Leave it here till Monday and there will be two hundred of them.' },
  // The villages
  dharampal: { loves: 'marigold', love: 'My brother grew these along that wall. He said they pay better than wheat. They did, once.', thanks: 'You brought me a flower from my own hedge. City people. Sit.' },
  bimla: { loves: 'marigold', love: 'It is going on the council table. It will be the only thing there that has opened by itself.', thanks: 'Is there a petition under it? No? Then thank you.' },
  munni: { loves: 'lantana', love: 'This grows in hole nineteen. You climbed into hole nineteen? I will write that down.', thanks: 'I shall draw it in the register, next to the holes.' },
  salma: { loves: 'sunflower', love: 'Give it here before the buffalo sees it. It has my mother’s face, that flower.', thanks: 'Forty litres today and one flower. A good day has both.' },
  pooja: { loves: 'sunflower', love: 'Strong neck. Look at that. That is how you hold your head up in the ring.', thanks: 'If I put this behind my ear, somebody will lose very badly on Saturday.' },
  harpal: { loves: 'rose', love: 'Sit. Spell it. In both alphabets. Very good, now I may be touched.', thanks: 'My first pupil brought me one, too. He is seventy now, and still cannot do fractions.' },
  phoolwati: { loves: 'jasmine', love: 'My name means full of flowers. Eighty-one years, and you are the third who thought of it.', thanks: 'Put it behind my ear. The other ear. That one hears.' },
  girdhari: { loves: 'marigold', love: 'It is going to the front, where it was going anyway. Yusuf gets the next one.', thanks: 'Everything here is given by somebody. Today it says your name.' },
  yusuf: { loves: 'jasmine', love: 'After evening prayers this is the only thing you hear. Thank you, son.', thanks: 'I shall put it on the wall between us. Then we both have it.' },
  lalit: { loves: 'bougainvillea', love: 'With this on the counter I get five bars. In my heart. The phone still has four.', thanks: 'I have biscuits, petrol and now flowers. I am a mall.' },
  kamla: { loves: 'marigold', love: 'Plant these between the onions and no worm comes. Not that I shall. I shall wear it.', thanks: 'From an onion woman’s neighbour. Finally something to cry about nicely.' },
  jagdish: { refuses: true, thanks: 'My coat may accept it. I am not in. You will see from the coat that I am always in.' },
  tony: { refuses: true, thanks: 'Is it for my mother? No? Then what is it in exchange for? Everything is in exchange for something.' },
  rathi: { thanks: 'I have measured it. Eleven centimetres. It is the first thing here that agrees with the book.' },
  meena: { loves: 'bougainvillea', love: 'It climbs anything I build. I take that as a compliment.', thanks: 'Wait, my hands. Put it in my scarf. Is it straight?' },
  suresh: { thanks: 'I know a man for flowers. Now I know two.' },
  balli: { loves: 'marigold', love: 'It is going on the bonnet. To Jaipur and back, and then I shall tell you what it saw.', thanks: 'I shall press it in the book I am reading. Page two hundred. Somebody dies there.' },
  bittu: { refuses: true, thanks: 'No paperwork, no flowers, no witnesses. That is how friendships last.' },
  // Women with their own plans
  anjali: { loves: 'hibiscus', love: 'You remembered. No, I never told you. Then how did you... Do not explain it.', thanks: 'It is lovely. It is coming to work with me, and I shall tell everybody that I bought it.' },
  samira: { loves: 'lantana', love: 'A goat would have eaten this by now. You protected it from a goat. That is my language.', thanks: 'It is pretty. I checked, and it is only mildly poisonous.' },
  ishita: { loves: 'sunflower', love: 'It has a hundred and forty-four seeds in two spirals. I counted while you were being shy.', thanks: 'Did you pick it or pay for it? Picked. Good. That counts double.' },
  noor: { loves: 'jasmine', love: 'I am going to say nothing for a minute. That is how you know.', thanks: 'A thing that lasts two days and cost you nothing. Do you know how rare that is?' },
};

/** Everybody without a line of their own. */
export const ANYBODY: readonly string[] = [
  'For me? From you? In this economy?', 'I will put it on my desk. The desk has never had any news before.', 'Thank you. Nobody has a form for this.',
  'My wife will ask questions. Good ones.', 'It is better than the last thing I was handed, which was a target.', 'I had completely forgotten that things grow.',
];

/** For a bunch with a string round it. */
export const BUNCH: readonly string[] = [
  'A whole bunch. Wait. I have to put down everything else that I am holding.', 'You tied that yourself. I can tell by the knot. Do not change the knot.',
  'All of these? Together? They look as if they had known each other for years.', 'I do not have a vase. I have a bucket. It is going to be the best day of that bucket’s life.',
];

/** For the third and fourth in a week. */
export const AGAIN: readonly string[] = ['Another one. I am opening a shop.', 'Again! My glass is full. My heart is also nearly full, but there is a queue.', 'You know that I would have talked to you without it.'];

export const QUARREL = 'Flowers are not a sentence. Say the sentence.';
export const UNKNOWN_WOMAN = 'Thank you. And who are you?';

/** The old men on the bench, day by day. */
export const ELDERS: readonly string[] = [
  'Look at this. Forty years on this bench, and the bench never got one either.', 'Give it to him, he is a widower. No, I am the widower. Give it here.',
  'My wife used to say that I never brought any. I shall take her this one on the way home.', 'It is a flower, he says. I can see that it is a flower. I am old, not blind. Sit, sit.',
];
