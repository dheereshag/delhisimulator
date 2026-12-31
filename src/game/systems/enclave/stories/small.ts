import { patchEnclave, enclaveOf } from '../../../life/enclave.ts';
import { vouch } from '../../../life/enclave/club.ts';
import { inCar } from '../../../life/garage.ts';
import { keep, respectBy } from '../../../life/lane.ts';
import type { SimState } from '../../../types.ts';
import type { Beat } from './types.ts';

/** Two bowling machines, a coach on Thursdays, and nobody to argue with about whether it was out. */
export const cricket: readonly Beat[] = [
  {
    who: 'arnav', next: 'There is a boy with a bat on the lawn after school',
    says: ['Do you bowl? I have two machines. They are very accurate. It is like playing against a bank.', 'You may use the real ball. I am not allowed to, but you are not me.'],
    work: { verb: 'catch', times: 3 },
    after: ['You bowled a bad one. On purpose?', '> No.', 'That was the best one. The machines never do that.'],
    gain: { fun: 8, xp: { fitness: 6 } },
  },
  {
    who: 'arnav', next: 'Arnav has a question about lanes',
    says: [
      'Joyce says that you play in a street. With what?', '> A crate for stumps, a brick for the other end, and nine rules that nobody has written down.', 'What if it hits a scooter?', '> Two runs.', 'What if it hits an aunt?', '> Then everybody is out.',
      'I have a net on the roof, and it is only ever the net.', 'You would have to ask Joyce. I have asked her every day since I was six.',
    ],
    gain: { fun: 4, xp: { charm: 5 } },
  },
  {
    who: 'joyce', next: 'Ask Joyce, who looks after Arnav, whether he may come and play in the lane',
    says: ['To the lane. Your lane. With the wires.'],
    ask: {
      title: 'Joyce has looked after him for ten years', options: [
        { label: 'Come with him. Kanta will feed you both.', says: ['I grew up in a lane. He thinks that I grew up in the kitchen.', 'I will ask his mother properly. He will be home by six, washed, and we shall say that it was exercise.', 'It is exercise. It is the other kind.'], gain: { xp: { charm: 10 } } },
        { label: 'He will come back dirty, and happy.', says: ['His shoes cost more than my phone.', 'Good. Then somebody should use them. I will talk to his mother, and I will come along.'], gain: { xp: { charm: 8 } } },
      ],
    },
  },
  {
    who: 'arnav', next: 'Arnav and Joyce are in Lane No. 9 after school, from four o’clock, where Pinky bats',
    says: ['pinky: Does he know the one-bounce rule?', 'There is a one-bounce rule?', 'pinky: Oh dear. Field over there. If you hit the pipe, you fetch it.', 'I was out first ball. She did not even wait for me to be ready.', '> Are you all right?', 'Nobody has ever given me out before. At home they say well tried.', 'Can I come tomorrow?'],
    then: state => keep(respectBy(state, 4), 'arnav'), gain: { mood: 'happy', fun: 14, xp: { fitness: 6 } },
    news: { title: 'Lane No. 9 has a new fielder', text: 'Arnav fetches from the drain. He has asked whether the drain is a rule.' },
  },
];

/** He has failed four times, which here is called experience. */
export const startup: readonly Beat[] = [
  {
    who: 'rohan', next: 'A young man with two laptops has lived at the bakery’s table since Tuesday',
    says: ['This is my fourth company. The first three are in the cloud, in the sense of heaven.', 'It reminds you to use your other apps. Would you use it?'],
    ask: {
      title: 'Rohan has turned the screen towards you', options: [
        { label: 'No.', says: ['Nobody has said that word to me since the second one. They say interesting.', 'Sit down. Say it again, slowly.'], gain: { xp: { smarts: 8 } } },
        { label: 'It is interesting.', says: ['Oh no. You too.'], gain: { xp: { charm: 3 } } },
        { label: 'Who asked you for it?', says: ['Asked me? People do not ask. You disrupt them.', 'Nobody asked for it. Four companies, and nobody asked. I need another coffee.'], gain: { xp: { smarts: 8 } } },
      ],
    },
  },
  {
    who: 'rohan', next: 'Rohan is still at the bakery',
    says: ['I have shut it down. It took four minutes. The logo took a year.', 'What do you wish that somebody would make? You, yourself, on a normal Tuesday.', '> There is a woman in my lane who mends phones. She has sixty customers and one notebook, and last week it rained on the notebook.', 'Go on.', '> That is all. It rained on the notebook.', 'That is the first sentence with a customer in it that I have heard in this neighbourhood.'],
    gain: { xp: { smarts: 8 } },
  },
  {
    who: 'rohan', next: 'Rohan has been to see Shabnam. He is at the bakery',
    says: ['I went. I said I was a founder, and she said, then find me the small screwdriver.', 'I held a lamp for nine hours. She let me carry the chair in. I have two degrees, and I was proud of the chair.', 'She does not need an app. She needs to know whose phone is whose when the power goes.'],
    gain: { fun: 5, xp: { charm: 6 } },
  },
  {
    who: 'rohan', next: 'Rohan wants to show you something small',
    says: ['shabnam: He made a notebook. In the phone. It does not remind me of anything. It does not have a journey.', 'Whose phone, what is wrong with it, has it been paid for. That is all it does.', 'shabnam: Eleven repair stalls want it. I said that they can have it for thirty a month, and he said that he had never seen a price before.', 'She owns half. She asked for it in the first minute. The last four had lawyers, and none of them asked.'],
    gain: { mood: 'happy', fun: 8, xp: { smarts: 10 } },
  },
  {
    who: 'rohan', next: 'Rohan owes you a coffee, and something else',
    says: ['Two hundred stalls. We made nine hundred rupees yesterday. Real ones. I printed the receipt.', 'Here. It is called a finder’s fee. You found the rain.', '> What did your father say?', 'He asked when I was getting a real job. I said that I start at nine, and I carry the chair.', 'The first four were for investors. This one is for Tuesdays.'],
    then: state => vouch(keep(state, 'notebook'), 'rohan'), gain: { cash: 2000, mood: 'happy', fun: 10, xp: { smarts: 10 } },
    news: { title: 'Rained-On, a small company', text: 'Shabnam has a second chair now, and half of the business.' },
  },
];

const goodName = (state: SimState): SimState => patchEnclave(state, { visits: enclaveOf(state).visits + 4 });

/** He has driven the same family for thirty-one years, and runs the other twenty-nine. */
export const driver: readonly Beat[] = [
  {
    who: 'bashir', next: 'Bashir, who drives for Number 7, waits by the kerb and knows everything',
    says: [
      'You came by the front today, or by the side? Do not tell me. The side. There is flour on your sleeve, and the bakery takes deliveries at the side.', '> Do you watch everybody?', 'I wait. It is the same thing with better manners.',
      'So here is one for nothing. The captain looks at the shoes, then at what brought you, then at how you stand. In that order. He told me so himself, and then he denied it.',
    ],
    gain: { xp: { smarts: 6 } },
  },
  {
    who: 'bashir', next: 'Bashir trades news. He is by the kerb',
    says: ['I will tell you something, and then you tell me something. That is how a city works.', 'Before eight, everybody in a tracksuit is a resident. On Tuesdays and Fridays, everybody carrying a jacket is a tailor. On the open day, everybody is an art lover.'],
    ask: {
      title: 'Now it is your turn', options: [
        { label: 'Mrs. Vaid talks to her orchids.', says: ['I have driven her for thirty-one years. I know what she says to them.', 'I did not know that she had told anybody else. That is good news. Good news is rare, I will not sell it.'], gain: { xp: { charm: 8 } } },
        { label: 'The bread here is from my side of the wall.', says: ['Ha! I knew it. I have known it for six years. It was the bag.', 'We will keep that one between us. It is worth more that way.'], gain: { xp: { smarts: 6 } } },
      ],
    },
    then: goodName,
  },
  {
    who: 'bashir', next: 'Bashir is polishing the same door again',
    says: ['Thirty-one years I have opened this door. Do you know what I have never done?', '> Scratched it?', 'Sat in the back.', 'Nobody has forbidden it. It never came up. If you ever have four wheels of your own, young man, do not offer me the keys. Offer me the seat.'],
    gain: { xp: { charm: 5 } },
  },
  {
    who: 'bashir', next: 'Bring a car of your own to the avenue, and take Bashir round in the back seat', when: state => state.riding && inCar(state) && !state.life.garage.company.length,
    says: ['Yours? With the papers? Well, well.', 'No, do not open the door for me. Yes. Do. Open it.', 'Gently, now. As if there were soup.'],
    outing: true,
    after: ['So this is what they are looking at. The back of a head.', 'It is much quieter than I had thought. No wonder they never say anything.', '> Where to, sir?', 'Once more round the fountain. And then I have to be back, because I have to drive.'],
    then: goodName, gain: { mood: 'happy', fun: 12, xp: { charm: 10 } },
    news: { title: 'Bashir in the back', text: 'By evening all thirty houses had heard. He told them himself, one at a time.' },
  },
];

/** Between the hospital and the house there are twenty minutes that belong to nobody else. */
export const doctor: readonly Beat[] = [
  {
    who: 'sen', next: 'A doctor sits in a parked car outside Number 9 at half past five',
    says: ['I am not hiding. I am between.', 'In there, I am a mother. Before this, I was twelve hours of other people’s hearts. This car is the only place where nobody is waiting for me.'],
    ask: {
      title: 'The engine is off. The radio is not', options: [
        { label: 'Sit down on the kerb and say nothing.', says: ['You are quite good at this.', 'Most people ask whether I am all right, and then I have to look after them as well.'], gain: { energy: 6, xp: { charm: 10 } } },
        { label: 'Are you all right?', says: ['Yes. No. Ask me again in nineteen minutes.', 'It was kind of you to knock. Nobody checks on the one who checks.'], gain: { xp: { charm: 8 } } },
      ],
    },
  },
  {
    who: 'sen', next: 'Dr. Sen will be in her car again, at half past five',
    says: ['I brought two teas. I thought, if he comes, he comes.', 'Give me your wrist. Hm. You breathe like a man who rides behind lorries.', 'Cover your mouth on bad days, sleep before midnight, and sit down once a day where nobody needs you. That is all I know. It took me nine years.'],
    then: state => vouch(state, 'sen'), gain: { hp: 12, energy: 10, xp: { charm: 8 } },
  },
];
