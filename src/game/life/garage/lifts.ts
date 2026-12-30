import type { PlaceId } from '../../places.ts';
import type { FriendId } from '../social.ts';
import type { SitterId } from './company.ts';

/** What somebody says about his driving, by what he has just done. */
export type Moment = 'hole' | 'fast' | 'horn' | 'crash';

export interface Trip {
  to: PlaceId;
  /** Said through the window. */
  ask: string;
  /** Said on the way, one after the other. */
  talk: readonly string[];
  thanks: string;
}

export interface Passenger {
  who: SitterId;
  friend: FriendId;
  name: string;
  /** Hours between which they stand at the kerb. */
  from: number;
  until: number;
  about: Record<Moment, string>;
  /** The first one is for the first time he takes them anywhere. */
  trips: readonly [Trip, ...Trip[]];
}

const mother: Passenger = {
  who: 'mother', friend: 'mom', name: 'Mum', from: 8, until: 19,
  about: { hole: 'It is all right. It is only my back.', fast: 'I am not saying anything. I am only holding this.', horn: 'Good. Now he knows.', crash: 'Is the car hurt? Are you hurt? Say the second one first.' },
  trips: [
    {
      to: 'gurudwara', ask: 'I came by the six o’clock train. Your father said, take a cab. I said, why, my son has a car. I said it to the whole compartment.',
      talk: [
        'So this is the seat. I wanted to know which one was the seat.', 'It is very clean. Have you been eating? It is a very clean car, and you are thin.',
        'When you were four you drove the bed. You drove us all to Mumbai. Your father got out at every station to buy tea.', 'I told the driver of the train as well.',
      ],
      thanks: 'Leave me at the gate. No, further. No. Here, where they can see.',
    },
    {
      to: 'garden', ask: 'I have brought pickles, eleven flatbreads and a cushion. The cushion is for the car. It is a surprise. Be surprised.',
      talk: [
        'Mrs. Pandey’s son has a light inside his boot. I said, how nice, what does he keep in there that is afraid of the dark?',
        'Your father has asked whether it starts in winter. That means he is proud. You have to know him.', 'Slowly. That is somebody’s son. They are all somebody’s son. It makes driving very tiring.',
      ],
      thanks: 'I will sit under a tree until my train. You go. No, eat one first. I will watch.',
    },
    {
      to: 'bazaar', ask: 'To the bazaar. I do not need anything. I want to be driven to it.',
      talk: [
        'The whole bus is looking at us. Wave. Not you, you are driving.', 'I used to carry you home from a market, on this arm, with the bag on the other. You were heavier than the potatoes. You did not say thank you either.',
        'It has four doors. Your father always wanted something with two.',
      ],
      thanks: 'Put the window down. Now say it loudly: “See you on Sunday, Mum.” There. Now the bazaar knows.',
    },
  ],
};

const rohit: Passenger = {
  who: 'rohit', friend: 'rohit', name: 'Rohit', from: 7.5, until: 10,
  about: { hole: 'NO BALL!', fast: 'RUN! Run the second one! ...Sorry. Yes. The road.', horn: 'AGAIN! Do it again!', crash: 'Not out! Nobody saw it. NOT OUT!' },
  trips: [
    {
      to: 'station', ask: 'METRO STATION? It is on your way. Everything is on your way now, you have a CAR!',
      talk: [
        'This goes down. Look! It goes down. It does not go up. I did not touch it.', 'Is it insured? I am asking as a friend. I am also asking because I only sell two a year.',
        'You could fit nine people and a dog into this. I am only saying it. It will be Sunday soon.',
      ],
      thanks: 'Same time on Friday? I am joking. I am NOT joking.',
    },
    {
      to: 'station', ask: 'I ran for the bus. It saw me running. It waited until I was close, and then it left.',
      talk: [
        'Can I say it? I have wanted to say it since school. STEP ON IT! ...No, you are right, there is a cow.', 'My father asked what my friend with the car does. I said, he fields well. He wrote that down.',
        'At red lights I captain. You, left a little. You, up. Nobody listens. It calms me.',
      ],
      thanks: 'One day I will have one, and you will run for MY bus. That came out wrong. Thank you!',
    },
    {
      to: 'station', ask: 'Quick, before Golu sees. If Golu gets in, we are a team bus.',
      talk: [
        'Did you hear that? The knee. It only clicks like that when it is comfortable. It has never done that one before.', 'Neha says that a man who shouts inside a car is called a siren. I said, thank you!',
        'It is quiet in here. I do not know what to do with quiet. Is this what golf is like?',
      ],
      thanks: 'If anybody asks, nobody gave me a lift. I was DRIVEN.',
    },
  ],
};

const gupta: Passenger = {
  who: 'gupta', friend: 'general_store', name: 'Mr. Gupta', from: 9, until: 19,
  about: { hole: 'That hole was there in 1984. It was smaller. It has done well for itself.', fast: 'I would like to arrive before my wife, but not before my time.', horn: 'In my day we waved.', crash: 'Hm. I have heard a shelf fall like that.' },
  trips: [
    {
      to: 'garden', ask: 'My knee does not like the bus. My wife does not like my knee. Pavilion Garden, please. She has the shop until I am back.',
      talk: [
        'In 1984 I had a scooter with a sidecar. She sat in it for nine years. She says that it was four.', 'What does it drink? ...Hm. A sack of onions goes further on that.',
        'You brake early. That is a compliment. You are young, so I have to tell you.',
      ],
      thanks: 'Here, a toffee. It is from the jar. Nobody gets one from the jar.',
    },
    {
      to: 'station', ask: 'A sack of sugar is waiting at the station. The paper says forty kilos. We will see who is right, the paper or I.',
      talk: [
        'I sell everything that a car needs, except the car. Fuses. String. Patience, in small packets.', 'Both knees are quiet. No rain, no visitors, no elections. Enjoy it, it will not last.',
        'If you buy a thing on instalments, you pay for it twice, and the second time it is already old. I say that to everybody. Nobody has ever put the thing back.',
      ],
      thanks: 'There it is. It is sitting like thirty-eight. Do not wait for me, this is going to be a conversation.',
    },
    {
      to: 'colony', ask: 'Yamuna Apartments. Flat 302 has owed me for a kilo of rice since spring. I am not going to ask him. I am only going to be seen.',
      talk: [
        'My wife says that I should learn to drive. I said, at my age? She said, who else is going to take me?', 'You, I, and two bags of flour, and it does not complain. It has manners. My shelves have none.',
        'They made this road wider and told me that my shop was in the way. The shop was here first. I have it in writing. The road has nothing in writing.',
      ],
      thanks: 'I will stand by the gate and greet him warmly. It works better than a letter.',
    },
  ],
};

const mishra: Passenger = {
  who: 'mishra', friend: 'uncle', name: 'Mishra uncle', from: 8, until: 19,
  about: { hole: 'Handle with care. It used to say so on the outside.', fast: 'Express costs extra, young man.', horn: 'The dogs will think that it is for them.', crash: 'Arrived damaged. I know the form for that.' },
  trips: [
    {
      to: 'garden', ask: 'Eleven kilometres every day, and this morning the legs asked for a car. They have never asked for anything. To the garden, please.',
      talk: [
        'That door there, the blue one. Exam results, every June. I used to cough before I knocked.', 'From in here one cannot read the names on the doors. How do people with cars know who lives anywhere?',
        'Nine bites in thirty-four years, and not one from behind glass. It is a great invention.',
      ],
      thanks: 'Here is good. I will walk back. One should not spoil them.',
    },
    {
      to: 'station', ask: 'To the station. I like to watch things arrive that are addressed to somebody.',
      talk: [
        'I will tell my grandson that I went in a car. He is four. He will ask how they got it into the telephone.', 'My wife would have sat there, where your jacket is. She would have said, “Look at him. He is being delivered.”',
        'You indicate when there is nobody behind you. That is how I used to ring the bell at empty houses.',
      ],
      thanks: 'Correct address, no damage. I would sign for that.',
    },
    {
      to: 'park', ask: 'To the children’s park, if it is no trouble. There is a bench there which I have not visited for a while.',
      talk: [
        'In 1991 they changed all the numbers on this road. For a month I was the only person who knew where anybody lived. It was the best month.', '“The sun has risen. So have I.” That is how it begins. There are eleven more lines, and that light has just turned red.',
        'A third of the way to the moon, on foot. With you it would have gone quicker, but I would have missed the dogs.',
      ],
      thanks: 'That is the one. On Fridays we came here with a flask. You go on, I have the whole afternoon.',
    },
  ],
};

const sushma: Passenger = {
  who: 'sushma', friend: 'aunty', name: 'Sushma aunty', from: 8, until: 17,
  about: { hole: 'That was my hip, young man. You have not paid a deposit on it.', fast: 'There is a rule about this. There is now.', horn: 'Not after ten. What time is it? Then once more.', crash: 'I am not accusing. I am measuring.' },
  trips: [
    {
      to: 'khau', ask: 'Food Street. I am not going to eat anything. I am going to look at what they charge.',
      talk: [
        'No, this does not come off the rent. The rent is the rent. This is manners.', 'It smells of new car. In a month it will smell of you. Open a window in good time.',
        'You drive the way you climb my stairs. Close to the wall, as if something were coming down. That is good. Something usually is.',
      ],
      thanks: 'Eighty rupees for a plate of steam. I can see it from here. I knew it. You may go.',
    },
    {
      to: 'gurudwara', ask: 'To the Sikh temple. On Wednesdays I cut onions there, for four hundred people. Nobody has to cry alone.',
      talk: [
        'They all eat on the floor, in one row. The man with the big car, and the man who washes it. Nobody asks who has paid. I come home, and I am nicer until Thursday.',
        'In my soap opera they drive into the river every second week. Kindly keep to the middle.', 'Your seat is too far back. You look like somebody waiting for a film to start.',
      ],
      thanks: 'There is always one plate more than people. That is the whole idea. Come in, if you ever have not eaten.',
    },
    {
      to: 'station', ask: 'To the station. My son is not coming today either. I like to see the train that he is not on.',
      talk: [
        'He has a good job. He has a washing machine that sings when it has finished. He held the telephone next to it for me.', 'No, drive on, drive on. I only wanted somebody to be sitting there while I said it.',
        'You ring your mother on Sundays. I hear it through the wall. I turn the television down.',
      ],
      thanks: 'You need not wait. ...Well. You can wait for two minutes.',
    },
  ],
};

/** Everybody has heard that he has a car. By weekday, Sunday first. */
const WEEK: readonly Passenger[] = [mother, rohit, mishra, sushma, gupta, rohit, mishra];

/** Who stands at the kerb on this day. */
export const passengerOn = (day: number): Passenger => WEEK[day % 7];

/** What they want this time, by how often he has taken them already. The first time comes only once. */
export function tripOf({ trips }: Passenger, taken: number): Trip {
  return trips[taken < trips.length ? taken : 1 + (taken - 1) % (trips.length - 1)];
}

/** Pixels a second at which a passenger has an opinion. */
export const FAST = 270;
