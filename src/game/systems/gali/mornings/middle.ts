import type { Choice, Morning } from './base.ts';

/** He has walked past these doors every day. Harbans wants to know if he was looking. */
const QUIZ = [
  { title: '47A, outbound. After the tailor, which stop?', right: 'The beauty parlour', wrong: ['The flour mill', 'The water tap'] },
  { title: '47A, outbound. What is painted on Pinky’s wall?', right: 'A wicket', wrong: ['A flower', 'The rent'] },
  { title: '47A, outbound. Last house before the main road?', right: 'The gym with the iron stairs', wrong: ['The barber', 'The telephone counter'] },
  { title: '47A, inbound. Two doors, one mother. Whose?', right: 'Ashok and Alok', wrong: ['Kanta and Leela', 'Qadir and Salim'] },
] as const;

function stops(day: number): Choice[] {
  const { right, wrong } = QUIZ[day % QUIZ.length];
  const answers: Choice[] = [
    { id: 'right', label: right, icon: 'job', reply: 'Correct. The bus may proceed. In thirty-one years only two people have known that, and one was the driver.' },
    ...wrong.map((label, i) => ({ id: 'wrong' + i, label, icon: 'job' as const, no: true, reply: 'You sleep through your own stop. Look around you, and ask me again.' })),
  ];
  return [...answers.slice(day % 3), ...answers.slice(0, day % 3)];
}

/** From the telephone counter to the turning: the tap and the square. */
export const MIDDLE_MORNINGS = {
  ticket: {
    at: { x: 452, y: 186 }, who: 'Harbans', props: [], wheels: [[449, 178, 6, 30]],
    hello: 'Tickets. All tickets, please. New inspector on this route today, it is me.', prompt: 'Show your ticket',
    ask: day => ({ title: QUIZ[day % QUIZ.length].title, choices: stops(day) }), clean: '', done: '', spoilt: '',
  },
  fog: {
    at: { x: 420, y: 178 }, who: 'Somebody in the fog', props: [{ frame: 'bike-silver:2', x: 432, y: 180, then: { x: 404, y: 203 } }], wheels: [[420, 174, 26, 12]],
    hello: 'Hello? Who is that? I am a scooter. Are you a wall?', prompt: 'Call out, and listen',
    work: { verb: 'calls', count: 5 }, clean: 'Is that you, Number 11? I went past you by ear. Tell nobody how well that went.', done: 'That was my elbow. Good morning. Whoever you are, you are very solid.',
    spoilt: 'Stop. Everybody stop. Let us both stand here until one of us can be seen.', cost: { energy: -0.02 },
  },
  pump: {
    at: { x: 416, y: 192 }, who: 'Alok', props: [{ frame: 'alok:16', x: 408, y: 199, then: { x: 408, y: 199 } }, { frame: 'cylinder:0', x: 430, y: 204 }], wheels: [[402, 186, 34, 22]],
    hello: 'I am mending the pump and the pump is winning. I cannot let go of this. Do not ask what happens if I let go of this.', prompt: 'Help with the pump',
    fetch: { at: { x: 524, y: 168 }, first: 'The spanner! Kanta has it. She lent it to nobody, so she has it.', prompt: 'Ask Kanta for the spanner', who: 'Kanta', say: 'It has been in my rice for a year. Tell him I noticed.' },
    work: { verb: 'turns', count: 12 }, clean: 'Tight. Listen to it hum. That is the sound of my brother’s bath being cold.', done: 'It leaks, but politely. Go, you will be late, and it will be my fault, and I will hear about it.',
    spoilt: 'Slowly! It is older than both of us!', cost: { fun: -0.02 }, points: 6,
    eased: 'Ashok brought the spanner. He threw it, but he brought it.',
  },
  cow: {
    at: { x: 470, y: 178 }, who: 'Harbans', props: [{ frame: 'cow-white:3', also: 'cow-white:4', x: 474, y: 184 }], wheels: [[458, 170, 32, 16]],
    hello: 'One passenger is lying down. I have asked her for her ticket. She is chewing something, it may be the ticket.', prompt: 'Rustle the bread packet',
    work: { verb: 'catch', times: 3 }, clean: 'Walked out backwards with a cow behind you, and did not spill a crumb. That is chauffeur work.', done: 'She has got up. I would give her the bread. I would give her all of the bread.', spoilt: 'She has heard packets before, son. She is waiting to hear bread.', cost: { energy: -0.01 },
    eased: 'She got off one stop early. Somebody by the tap had bananas.',
  },
  drain: {
    at: { x: 562, y: 162 }, who: 'Pinky', props: [{ frame: 'pinky:16', x: 552, y: 165, then: { x: 566, y: 192 } }, { frame: 'sonu:16', x: 564, y: 168, then: { x: 554, y: 194 } }, { frame: 'gudiya:16', x: 575, y: 165, then: { x: 580, y: 196 } }, { frame: 'ball:0', x: 562, y: 154 }], wheels: [[544, 154, 38, 30]],
    hello: 'It is a new ball! It was a new ball. Your arm is the longest one here, we have measured.', prompt: 'Hook it out with a coat hanger',
    work: { verb: 'catch', times: 3 }, clean: 'You got it! You are in the team. You are eleventh, but you are in the team.', done: 'Got it. Do not smell your hand. We always tell people, and they always do.', spoilt: 'It has gone under Kanta’s slab. That is where the other nineteen are.', cost: { fun: -0.02 }, effects: { fun: 0.06 }, points: 5,
    eased: 'Shabnam got it with a magnet. It is not even metal. She is a genius.',
  },
  cricket: {
    at: { x: 586, y: 168 }, radius: 30, who: 'Pinky', props: [{ frame: 'pinky:6', x: 612, y: 170, then: { x: 600, y: 192 } }, { frame: 'sonu:9', x: 552, y: 170, then: { x: 552, y: 194 } }, { frame: 'gudiya:16', x: 540, y: 172, then: { x: 566, y: 198 } }, { frame: 'ball:0', x: 606, y: 160, runs: { to: { x: 556, y: 166 }, seconds: 0.55 } }, { frame: 'brick:0', x: 546, y: 172 }],
    wheels: [[570, 148, 34, 36]], hello: 'Match in progress. Four needed, one wicket, and the school bus is honking.', prompt: 'Interrupt the match',
    ask: () => ({
      title: 'Two overs of light left before the school bus. You are standing at silly mid-on.',
      choices: [
        { id: 'bowl', label: 'Bowl one at them', icon: 'hair', work: { verb: 'catch', times: 2 }, reply: 'Bowled him! Office people can bowl! Everybody, office people can bowl!', points: 5, effects: { fun: 0.08, xp: { fitness: 3 } } },
        { id: 'time', label: 'Ask for time, politely', icon: 'snooze', work: { verb: 'hold', seconds: 2.2 }, reply: 'Time! Somebody with a job is coming through. Time.', points: 3 },
      ],
    }),
    clean: '', done: '', spoilt: 'Wide, wide, wide. Just go. We will say it was rain.', cost: { fun: -0.02 },
    eased: 'Lunch interval! For you, only for you. Go, go, lunch is forty seconds.',
  },
  cook: {
    at: { x: 588, y: 170 }, radius: 28, who: 'The wedding cook', props: [{ frame: 'cauldron:0', also: 'cauldron:1', x: 588, y: 180 }, { frame: 'cook:14', x: 606, y: 170 }, { frame: 'sack:0', x: 566, y: 162 }], wheels: [[570, 152, 36, 32]],
    hello: 'You. You have arms. Stir this while I move that, and if you stop, four hundred people will taste it.', prompt: 'Stir',
    work: { verb: 'turns', count: 14 }, clean: 'Not one lump. Here. Semolina, sugar, a shameful amount of butter. Eat it standing.', done: 'It caught a little at the bottom. We will call it the traditional way. Eat.',
    spoilt: 'You are not rowing a boat! Slowly! Go, go, there is a plate for you anyway.', effects: { hp: 5, energy: 0.06, fun: 0.06, mood: 'happy' }, points: 5,
    eased: 'All cooked, all moved. Kanta kept you a bowl. She has written it down.',
  },
  tent: {
    at: { x: 604, y: 172 }, radius: 26, who: 'The tent man', props: [{ frame: 'marquee:0', x: 658, y: 182, layer: 'over', then: { x: 658, y: 156 } }, { frame: 'pole:0', x: 602, y: 184 }, { frame: 'pole:0', x: 714, y: 184 }, { frame: 'tentman:14', x: 590, y: 168 }], wheels: [[600, 148, 10, 36]],
    hello: 'The wedding is tonight and the roof is today. If you are tall, you are staff.', prompt: 'Push the tent pole up',
    work: { verb: 'hold', seconds: 2.4 }, clean: 'Like that, up on the shoulder. You have been to weddings from the wrong side before.', done: 'It is up. It is leaning, but so is the family.', spoilt: '',
    after: { at: { x: 712, y: 172 }, prompt: 'Lower the pole again', work: { verb: 'hold', seconds: 1.6 }, say: 'You came back for the pole. Nobody comes back for the pole. Eat with us tonight.', points: 3 },
    eased: 'Roof is high enough for a horse. There is going to be a horse.',
  },
  flood: {
    at: { x: 560, y: 166 }, radius: 34, who: 'Kanta', props: [{ frame: 'brick:0', x: 584, y: 168 }, { frame: 'brick:0', x: 604, y: 173 }, { frame: 'brick:0', x: 626, y: 166 }, { frame: 'brick:0', x: 648, y: 172 }, { frame: 'brick:0', x: 668, y: 167 }],
    wheels: [[588, 158, 86, 26]], hello: 'Engine off! The bricks are under there. I laid them, so listen. I will only say it once.', prompt: 'Cross by the bricks',
    work: { verb: 'calls', count: 5, memory: true }, across: [{ x: 566, y: 170 }, { x: 686, y: 170 }],
    clean: 'Every brick. You listen better than my son, and he is an engineer.', done: 'One foot wet. That is a good crossing. In 2003 we lost a bicycle.', spoilt: 'That brick was mostly hope. Shake the shoe out and go.', cost: { fun: -0.04, energy: -0.02 }, points: 5,
  },
  handcart: {
    at: { x: 700, y: 166 }, radius: 28, who: 'Everybody at once', props: [{ frame: 'handcart:0', x: 700, y: 182, then: { x: 660, y: 158 } }, { frame: 'rickshaw:3', x: 736, y: 186 }, { frame: 'firoz:3', x: 752, y: 190, then: { x: 760, y: 196 } }, { frame: 'clerk:9', x: 676, y: 178 }], wheels: [[680, 166, 66, 20]],
    hello: 'He should reverse! No, HE should reverse! I was here first! I was here when it was a field!', prompt: 'Direct the traffic',
    work: { verb: 'calls', count: 7 }, clean: 'Left hand down, stop, and gone. He did it with two fingers. Give this man a whistle.', done: 'We are out. The onions are out as well. Some of them are out in the drain.', spoilt: 'Now both of us are reversing, brother. Into each other.', cost: { energy: -0.02 }, points: 5,
    eased: 'We settled it. Baldev read out something from a law book. It was a cookery book, but he has the voice.',
  },
} satisfies Record<string, Morning>;
