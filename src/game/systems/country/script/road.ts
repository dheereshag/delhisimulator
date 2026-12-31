import type { Councillor } from '../../../life/farm/road.ts';

/** What Munni writes next to each photograph. */
export const CAPTIONS: Record<string, string> = {
  gate: 'The Doorbell. Because everybody who comes says “oh”.', twins: 'The Twins. Born in the rains of the same year.', minister: 'The Minister. It is large and nobody can get past it.', duck: 'Duck House. The ducks have an address now.',
  exam: 'The Exam. You think you have passed, and then.', grandma: 'Grandma. She says it was already here when she came.', monday: 'Monday. You always forget it is coming.', milk: 'Milk Tax. Two litres a day. Salma counted.',
};

interface Answer { label: string; right: boolean; says: string }
/** Everybody signs, but nobody signs for nothing. */
export const ASKS: Record<Councillor, { greets: string; says: string; answers: readonly Answer[] }> = {
  harpal: {
    greets: 'You have a piece of paper, and the face of somebody with a piece of paper. Is it homework?',
    says: 'Before I sign: it says here “we demand less holes”.',
    answers: [{ label: '“Fewer holes”', right: true, says: 'Fewer. Thank you. There is my name, and there is a comma that you had forgotten.' }, { label: '“No holes at all”', right: true, says: 'Ambitious. And grammatical. I shall sign with the good pen.' }, { label: '“Less hole”', right: false, says: 'Sleep on it. Come back tomorrow, and bring a noun.' }],
  },
  phoolwati: {
    greets: 'You are carrying that page as if it were asleep.',
    says: 'I cannot write my name. I never needed to, everybody knows it. What do I do with this?',
    answers: [{ label: 'Your thumb, here, in ink', right: true, says: 'Like that? Ha. It looks like the well from above. Keep it, that is the best thing I have ever drawn.' }, { label: 'I can sign for you', right: false, says: 'No, child. The last man who offered that now has my mango tree.' }],
  },
  girdhari: {
    greets: 'Is that the petition? I have heard. Yusuf has heard. Between us we have heard it twice.',
    says: 'I will sign directly under Yusuf. Not above him, people will talk. Has he signed? He says the same about me? Hm.',
    answers: [{ label: 'Then sign beside each other', right: true, says: 'Beside. On one line. Forty years with half a ladder each, and nobody thought of that.' }, { label: 'Draw lots', right: false, says: 'We did that once, about the grey paint. Ask me tomorrow.' }],
  },
  yusuf: {
    greets: 'The page! Come here into the light. Mind the paint.',
    says: 'Of course I will sign. After Girdhari. He is four days older, and he reminds me of it.',
    answers: [{ label: 'There is room beside his name', right: true, says: 'So there is. Look at that. It fits exactly.' }, { label: 'He is waiting for you', right: false, says: 'Then we are both being polite, and the road will be built by our grandchildren. Tomorrow.' }],
  },
  lalit: {
    greets: 'Wait. Hold it up. Now walk in again, as if it mattered.',
    says: 'I will sign. On camera. Slowly. Which side is my better one?',
    answers: [{ label: 'The one with the rope behind it', right: true, says: 'A professional eye. “Lalit Explains: How To Complain.” Take two.' }, { label: 'From behind', right: true, says: 'Mysterious. I like it. The internet will wonder.' }],
  },
  salma: {
    greets: 'If it is about the road, talk fast. The milk is getting older.',
    says: 'One litre a hole. Eight holes. I drive it there and back every morning. How much am I pouring into this road each day?',
    answers: [{ label: '8 litres', right: false, says: 'I also come home. Try again tomorrow, with a clear head and a can in your hand.' }, { label: '16 litres', right: true, says: 'Sixteen. Write it down. I want them to read the number before they read my name.' }, { label: '24 litres', right: false, says: 'I wish that I had a third trip to spill. Tomorrow.' }],
  },
  bimla: {
    greets: 'Do not wave it about. Tony can read upside down.',
    says: 'I sign last, or they will say that I wrote it. How many have we got?',
    answers: [{ label: 'Everybody who could hold a pen', right: true, says: 'Then here. In my own name. Send it. No. I will drive it there myself.' }],
  },
};
/** Bimla waits until this many are on the page. */
export const BEFORE_BIMLA = 4;

export const RINGS = [{ x: 978, y: 678 }, { x: 1046, y: 670 }, { x: 1120, y: 692 }, { x: 1206, y: 698 }, { x: 1262, y: 684 }] as const;

/** Painted on the board behind the fuel cakes. */
export const BOARD = {
  kicker: 'Public works', title: 'Improvement of the village road',
  lines: ['Width 4 metres. Length 1.6 kilometres. Tar, two layers.', 'Completed in 2019. Completed in 2021. Completed in 2023.', 'Cost each time ₹4,180,000. Contractor: Good Roads, owner Tony.', 'Underneath, in chalk, in a child’s hand: where?'],
} as const;
