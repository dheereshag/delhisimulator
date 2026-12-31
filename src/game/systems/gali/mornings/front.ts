import type { Morning } from './base.ts';

/** The last part, where the road can already be seen. */
export const FRONT_MORNINGS = {
  school: {
    at: { x: 672, y: 168 }, who: 'Gudiya', wheels: [[662, 148, 12, 36]], clears: [672, 170, 40, 14],
    props: [
      { frame: 'schoolboy:7', x: 740, y: 168, runs: { to: { x: 610, y: 164 }, seconds: 3.4, again: true } }, { frame: 'schoolgirl:7', x: 738, y: 176, runs: { to: { x: 620, y: 176 }, seconds: 2.9, again: true } },
      { frame: 'schoolboy:7', x: 736, y: 161, runs: { to: { x: 640, y: 159 }, seconds: 2.4, again: true } }, { frame: 'gudiya:0', x: 664, y: 166, then: { x: 700, y: 170 } },
    ],
    hello: 'They are all running and my shoe is open. I have one minute, or I am a girl without a shoe.', prompt: 'Tie the shoelace',
    work: { verb: 'turns', count: 6 }, clean: 'Two bunny ears! Nobody told me you could do two bunny ears!', done: 'It is a bit like a knot and a bit like a potato. It is good.', spoilt: 'You have tied both of them. Together.', cost: { fun: 0.01 }, effects: { fun: 0.03 }, points: 4,
    eased: 'My shoe was open but Kanta did it. She did the other one too, so that it would not feel bad.',
  },
  pipe: {
    at: { x: 716, y: 172 }, who: 'Kanta', props: [{ frame: 'jet:0', also: 'jet:1', x: 738, y: 168 }], wheels: [[728, 148, 30, 24]],
    hello: 'The pipe! Put your thumb on it! Do not look at it, put your thumb on it, I am finding the tape!', prompt: 'Thumb on the hole',
    work: { verb: 'hold', seconds: 4.6 }, clean: 'Taped. You are dry, which I would not have bet on. There was a bet.', done: 'Taped. Half the lane has had its bath, and it was a good bath.', spoilt: '', effects: { energy: 0.02 }, points: 5,
    eased: 'It burst at six and it was taped by ten past. Shabnam used something from inside a phone.',
  },
  sewer: {
    at: { x: 688, y: 182 }, radius: 40, who: 'Rekha', props: [{ frame: 'pit:0', x: 688, y: 194, layer: 'ground' }, { frame: 'long-plank:0', x: 688, y: 184, layer: 'ground' }, { frame: 'rekha:9', x: 738, y: 188 }, { frame: 'cone:0', x: 664, y: 192 }, { frame: 'cone:0', x: 712, y: 170 }],
    solid: [[673, 168, 30, 26]], stays: true, clears: [660, 160, 50, 48],
    hello: 'One board, one person, no heroes. Line it up first. The board is not going anywhere, and nor is the hole.', prompt: 'Cross on the board',
    work: { verb: 'balance', seconds: 3.8 }, across: [{ x: 656, y: 181 }, { x: 720, y: 181 }],
    clean: 'That is how you do it. Eyes on the far end. I tell my own people the same.', done: 'I had hold of your collar the whole time. You did not notice, that is the training.', spoilt: 'I have you by the collar. Walk. Nobody is laughing, I do not allow it near a pit.', points: 4,
  },
  tanker: {
    at: { x: 890, y: 176 }, radius: 28, who: 'Kanta', props: [{ frame: 'salwar:6', x: 902, y: 164, then: { x: 938, y: 158 } }, { frame: 'student:6', x: 902, y: 176, then: { x: 944, y: 168 } }, { frame: 'clerk:6', x: 902, y: 188, then: { x: 940, y: 180 } }, { frame: 'buckets:0', x: 918, y: 173, then: { x: 936, y: 188 } }, { frame: 'bucket-red:0', x: 900, y: 198 }], wheels: [[895, 148, 12, 52]],
    hello: 'The tanker came early, so nobody was ready, so everybody is here. Pass, do not carry. Pass!', prompt: 'Join the bucket line',
    work: { verb: 'catch', times: 5 }, clean: 'Five full, none spilled. I am putting that in the register, in ink.', done: 'Four and a half. The road will not be thirsty today. Through you go.', spoilt: 'You have washed the lane. It needed it. Go before they see it was you.', cost: { fun: -0.02 }, effects: { xp: { fitness: 4 } }, points: 5,
    eased: 'We made two lines this time, and left a hole for you. It is the first hole in this lane anybody planned.',
  },
  nothing: { at: { x: 443, y: 182 }, radius: 40, who: '', props: [], hello: '', prompt: '', clean: '', done: '', spoilt: '', points: 0 },
} satisfies Record<string, Morning>;
