import type { Morning } from './base.ts';

const CLUES = [
  { title: 'A scooter, exactly across the gate. Hospital parking slip on the handle, one white shoe mark on the footboard.', owner: 'leela', reply: 'Mine, sorry, sorry. I parked it asleep. I drove it asleep too, but do not tell them.' },
  { title: 'A scooter, exactly across the gate. Blue thread round the brake lever, and the seat has been mended better than new.', owner: 'qadir', reply: 'Ah. I came out to measure the light and forgot I had brought it. Take it away from me.' },
  { title: 'A scooter, exactly across the gate. There is a charging cable on it, and it does not need one.', owner: 'firoz', reply: 'I plugged that in all night! No wonder nothing happened. Move it, move it, I am coming.' },
] as const;

/** Between his gate and the narrow part. */
export const INNER_MORNINGS = {
  gate: {
    at: { x: 122, y: 166 }, radius: 26, who: 'Qadir', props: [{ frame: 'bike-cream:0', x: 122, y: 172, then: { x: 98, y: 175 } }], wheels: [[108, 160, 28, 18]],
    hello: 'It is not mine. I said that before you asked, which I see now does not help.', prompt: 'Whose scooter is this?',
    ask: day => ({
      title: CLUES[day % 3].title,
      choices: ([['leela', 'Knock for Leela', 'medicine', 'Leela'], ['qadir', 'Ask Qadir', 'argue', 'Qadir'], ['firoz', 'Shout for Firoz', 'power', 'Firoz']] as const).map(([id, label, icon, who]) => id === CLUES[day % 3].owner
        ? { id, label, icon, who, reply: CLUES[day % 3].reply }
        : { id, label, icon, who, no: true, reply: 'Not mine. Mine is outside my own door, in everybody else’s way.' }),
    }),
    clean: '', done: '', spoilt: '',
  },
  facing: {
    at: { x: 284, y: 160 }, who: 'Lovely', props: [{ frame: 'bike-sheet:0', x: 286, y: 160, then: { x: 288, y: 154 } }], wheels: [[273, 148, 26, 17]],
    hello: 'Two of them, face to face. They have been like that since last night. I think it is serious.', prompt: 'Lift the back wheel over',
    work: { verb: 'hold', seconds: 1.9 }, clean: 'Nine inches to the left and the whole country is moving again.', done: 'Nine inches. That is all anybody here has ever needed.', spoilt: '',
    eased: 'We moved one scooter. The other one is sulking. Go, go, there is room.',
  },
  locked: {
    at: { x: 340, y: 162 }, who: 'Ashok', props: [{ frame: 'bike-black:2', x: 346, y: 163, then: { x: 346, y: 154 } }], wheels: [[332, 150, 28, 20]],
    hello: 'His handlebar has hold of my handlebar. I am not going to be the one to pull.', prompt: 'Work the handlebars apart',
    work: { verb: 'turns', count: 10 }, clean: 'Apart, and nobody had to speak to his brother. You should work for the government.', done: 'That noise was the mirror. It is fine. It was a sad mirror.',
    spoilt: 'I said gently! I said it in my head, but I said it.', mishap: 'topple', cost: { fun: -0.03 },
    eased: 'My brother and I separated them ourselves. Separately. Do not make it into something.',
  },
  cement: {
    at: { x: 205, y: 166 }, radius: 48, who: 'Alok', clears: [170, 148, 90, 30],
    props: [{ frame: 'wet-cement:0', x: 205, y: 177, layer: 'ground' }, { frame: 'long-plank:0', x: 205, y: 171, layer: 'ground' }, { frame: 'cone:0', x: 173, y: 158 }, { frame: 'cone:0', x: 238, y: 158 }],
    wheels: [[177, 148, 56, 30]], hello: 'Fresh cement! Twenty minutes old! On the plank, on the plank, look at the plank!', prompt: 'Cross on the plank',
    work: { verb: 'balance', seconds: 4.2 }, across: [{ x: 166, y: 169 }, { x: 245, y: 169 }],
    clean: 'Not a mark on it. I would like you to know that I had already prepared something to say.', done: 'One wobble. The cement saw it. The cement will say nothing.',
    spoilt: 'There it is. For ever. My grandchildren will ask, and I will give them your name.', mishap: 'tyre',
    eased: 'We put a second plank down and stood on the edges. It dried with everybody’s good wishes in it.',
  },
  cylinder: {
    at: { x: 392, y: 162 }, who: 'The gas man', props: [{ frame: 'rolling:0', also: 'rolling:2', x: 404, y: 166, follows: { x: -14, y: 2 } }, { frame: 'gasman:0', x: 414, y: 160, then: { x: 386, y: 159 } }], wheels: [[392, 149, 18, 29]],
    hello: 'It rolls better than I do. Take the other side of it, brother, both hands, and do not race it.', prompt: 'Walk the cylinder along',
    work: { verb: 'balance', seconds: 4.5 }, across: [{ x: 392, y: 163 }, { x: 306, y: 163 }],
    clean: 'Fourteen kilos, forty metres, no toes. You have the hands for gas.', done: 'It got away once. They do that. It is why I sing to them.', spoilt: 'Let it go, let it go! It will stop at Kanta. Everything does.', cost: { energy: -0.02 },
    eased: 'The boys rolled it down for me already. One of them wants to be a cylinder when he grows up.',
  },
  wires: {
    at: { x: 392, y: 166 }, who: 'Om Prakash', props: [{ frame: 'loose-wire:0', also: 'loose-wire:1', x: 402, y: 172, then: { x: 402, y: 128 } }, { frame: 'omprakash:7', x: 420, y: 164 }], solid: [[397, 148, 12, 30]],
    hello: 'Stop there. That one is live. I know its voice.', prompt: 'Do something about the wire',
    ask: () => ({
      title: 'Last night’s storm has left a wire hanging at the height of a hand. It is humming.',
      choices: [
        { id: 'torch', label: 'Hold the torch for Om Prakash', icon: 'power', work: { verb: 'hold', seconds: 3.4 }, reply: 'Steady. Steady. There. Dead as my old mill. You did not shake once.', points: 6 },
        { id: 'crowd', label: 'Stop everybody on both sides', icon: 'argue', work: { verb: 'calls', count: 5 }, reply: 'Good. Loud is good. In twenty-six years I only lost people to quiet.', points: 5 },
        { id: 'step', label: 'Step over it, quickly', icon: 'walk', no: true, reply: 'No. I have carried one man who was quick. Stand there.' },
      ],
    }),
    clean: '', done: '', spoilt: 'Everybody back. I have switched off the whole lane. Now I must go and tell it why.',
  },
  sari: {
    at: { x: 226, y: 166 }, who: 'Lovely', props: [{ frame: 'low-sari:0', x: 226, y: 172, layer: 'over', then: { x: 226, y: 136 } }], wheels: [[218, 148, 12, 30]],
    hello: 'That is silk and it is wet and it is not mine. Under it or around it, never through it.', prompt: 'Hang it higher',
    work: { verb: 'hold', seconds: 1.3 }, clean: 'Look at that. You have pegged before. Whoever taught you, ring her.', done: 'Higher. Good. The bride will never know your name, or your sleeve.', spoilt: '', points: 3,
  },
  cot: {
    at: { x: 262, y: 166 }, who: 'Lovely', props: [{ frame: 'cot-up:0', x: 262, y: 172 }, { frame: 'ashok:9', x: 241, y: 171 }, { frame: 'lovely:0', x: 278, y: 160 }], wheels: [[244, 148, 38, 30]], clears: [262, 160, 40, 18],
    hello: 'A new bed, an old staircase. One of them has to turn sideways. Take the back end, darling.', prompt: 'Take the back end',
    work: { verb: 'calls', count: 7 }, clean: 'Your left, my right, and not one word about the wall. Marry somebody with furniture.', done: 'It is up. The wall has a new line on it. We will call it a border.',
    spoilt: 'My LEFT. The other left. Put it down. Put it down on something that is not me.', cost: { energy: -0.03 }, points: 5,
    eased: 'The bed went up at six. Three neighbours, one landing, and a word I will not repeat.',
  },
  buffalo: {
    at: { x: 196, y: 164 }, radius: 30, who: 'Ramphal', props: [{ frame: 'buffalo:2', also: 'buffalo:3', x: 202, y: 174, flip: true }, { frame: 'ramphal:9', x: 168, y: 160 }], wheels: [[180, 148, 46, 30]], clears: [180, 148, 70, 30],
    hello: 'She came out backwards. She does not do reverse, it is only that she forgot which end was which.', prompt: 'Stand by her shoulder',
    work: { verb: 'hold', seconds: 3 }, clean: 'You stood there and you did not push. That is all she ever wanted from anybody.', done: 'She turned by herself. She will tell the others it was her idea.', spoilt: '', effects: { fun: 0.04 },
    eased: 'She is in. Kanta said one word to her. I have been trying to find out which.',
  },
  pups: {
    at: { x: 198, y: 164 }, who: 'Qadir', props: [{ frame: 'pups:0', also: 'pups:1', x: 193, y: 168, then: { x: 212, y: 156 } }, { frame: 'sack:0', x: 226, y: 157 }], wheels: [[180, 148, 28, 30]],
    hello: 'Five of them, asleep on four metres of good cotton, in the middle of everything. I have not been able to bring myself to measure it.', prompt: 'Move the puppies, slowly',
    work: { verb: 'creep', seconds: 3.4 }, clean: 'None of them woke up. You have a tailor’s hands. I say that to nobody.', done: 'One of them looked at you. You belong to him now. That is how it works.', spoilt: 'They are awake. All five. They have decided it is your fault and that they love you.', effects: { fun: 0.08, mood: 'happy' },
    eased: 'I put them in a basket, with an old sweater. Yours, I think. It was drying.',
  },
} satisfies Record<string, Morning>;
