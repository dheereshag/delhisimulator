import type { Pix, Sprite } from '../pix.ts';
import { chance, INK } from './masonry.ts';

const box = (w: number, h: number, draw: (p: Pix, frame: number) => void, frames = 1): Sprite => ({ w, h, frames, outline: true, draw });

function drum(color: string, light: string, dark: string): Sprite {
  return box(14, 19, (p) => {
    p.rect(1, 3, 12, 15, color);
    p.oval(7, 3, 5, 2, dark);
    p.oval(7, 3, 4, 1, '#7fb0c8');
    p.rect(2, 5, 2, 12, light);
    p.rect(11, 5, 2, 13, dark);
    for (const y of [8, 13]) p.rect(1, y, 12, 1, dark);
  });
}

function bucket(color: string, light: string): Sprite {
  return box(10, 11, (p) => {
    p.line(1, 4, 5, 1, '#c9cfd4');
    p.line(5, 1, 8, 4, '#c9cfd4');
    p.rect(1, 4, 8, 6, color);
    p.rect(1, 4, 8, 1, '#a9dcec');
    p.rect(2, 5, 1, 5, light);
    p.rect(8, 6, 1, 4, INK, 0.3);
  });
}

const tap = box(12, 20, (p) => {
  p.rect(5, 4, 2, 15, '#8f9aa0');
  p.rect(5, 4, 1, 15, '#c9d4d8');
  p.rect(6, 5, 5, 2, '#b08a3a');
  p.rect(10, 6, 1, 3, '#b08a3a');
  p.rect(6, 2, 4, 2, '#e6c95a');
  p.rect(1, 17, 10, 2, '#8a8377');
});

/** Harbans's, from the bus depot, with the depot's number still on it. */
const chair = box(12, 18, (p) => {
  p.rect(1, 1, 2, 16, '#6d7a80');
  p.rect(9, 9, 2, 8, '#6d7a80');
  p.rect(1, 2, 9, 5, '#8fa0a6');
  p.rect(1, 2, 9, 1, '#c9d4d8');
  p.rect(1, 9, 10, 2, '#8fa0a6');
  p.rect(1, 9, 10, 1, '#c9d4d8');
});

const cot = box(38, 17, (p) => {
  for (const x of [2, 33]) p.rect(x, 4, 3, 12, '#6b4528');
  p.box(1, 3, 36, 8, '#d0ba8c', '#8a5f3a', '#6b4528');
  for (let i = 3; i < 34; i += 3) p.line(i, 4, i + 2, 9, '#a08a60');
  p.rect(3, 4, 7, 6, '#b8483a');
  p.rect(3, 4, 7, 1, '#e08a7a');
});

/** The same bed on its side, the way beds travel. */
const cotUp = box(34, 24, (p) => {
  p.box(1, 3, 32, 14, '#d0ba8c', '#8a5f3a', '#6b4528');
  for (let i = 3; i < 30; i += 3) p.line(i, 5, i + 3, 15, '#a08a60');
  for (const x of [2, 29]) p.rect(x, 1, 3, 22, '#6b4528');
});

const cylinder = box(11, 18, (p) => {
  p.rect(3, 1, 5, 3, '#8a2a24');
  p.rect(1, 5, 9, 12, '#c4382e');
  p.rect(2, 4, 7, 1, '#c4382e');
  p.rect(2, 5, 1, 11, '#f0786a');
  p.rect(8, 5, 2, 12, '#8a2a24');
  p.rect(3, 9, 4, 3, '#efe6cf');
});

/** Frames turn. */
const rolling = box(18, 12, (p, frame) => {
  p.rect(2, 2, 13, 8, '#c4382e');
  p.rect(2, 2, 13, 1, '#f0786a');
  p.rect(2, 8, 13, 2, '#8a2a24');
  p.rect(15, 4, 2, 4, '#8a2a24');
  p.rect(5 + (frame % 2), 3 + frame, 5, 2, '#efe6cf');
}, 4);

const pole = box(5, 48, (p) => {
  p.rect(1, 1, 3, 46, '#a8843f');
  p.rect(1, 1, 1, 46, '#d9b76a');
  for (const y of [10, 21, 33]) p.rect(1, y, 3, 1, '#6b5424');
});

const ironPost = box(7, 16, (p) => {
  p.rect(1, 2, 5, 13, '#f0c84a');
  p.oval(3, 2, 2, 1, '#fff0a8');
  for (const y of [5, 10]) p.rect(1, y, 5, 3, '#2a2426');
  p.rect(1, 3, 1, 12, '#ffffff', 0.4);
});

const pumpBox = box(7, 20, (p) => {
  p.box(1, 1, 5, 18, '#5f7a52', '#8fa87e', '#3a4c32');
  p.rect(2, 4, 3, 5, '#31402a');
  p.dot(3, 11, '#ff6a4a');
  for (let y = 13; y < 17; y += 2) p.rect(2, y, 3, 1, '#31402a');
});

const ironing = box(34, 24, (p) => {
  p.box(1, 9, 32, 4, '#b08a5a', '#d9b98a', '#6b4a2e');
  for (const x of [3, 29]) p.rect(x, 13, 2, 10, '#6b4a2e');
  p.rect(2, 8, 30, 2, '#e8e2d0');
  p.rect(4, 5, 9, 3, '#5a94b4');
  p.rect(4, 3, 9, 2, '#e8e2d0');
  p.rect(5, 1, 8, 2, '#d0a03c');
  p.rect(20, 5, 7, 3, '#4a4540');
  p.rect(21, 3, 5, 1, '#8a5f3a');
  p.rect(20, 7, 8, 1, '#ff8a3a');
});

/** One seat, one view, no waiting list. */
const barberChair = box(13, 17, (p) => {
  p.rect(2, 1, 9, 8, '#8a3540');
  p.rect(3, 2, 2, 6, '#c0616a');
  p.rect(1, 9, 11, 3, '#8a3540');
  p.rect(5, 12, 3, 4, '#9aa1a5');
  p.rect(3, 15, 7, 1, '#6d7a80');
});

const tree = box(26, 44, (p) => {
  p.rect(10, 0, 6, 34, '#7a5a3c');
  p.rect(10, 0, 2, 34, '#a3805a');
  p.rect(14, 4, 2, 30, '#553c28');
  p.line(10, 6, 4, 0, '#7a5a3c');
  p.line(15, 8, 21, 1, '#7a5a3c');
  p.rect(9, 24, 8, 5, '#efe6cf');
  p.rect(9, 29, 8, 4, '#b8483a');
  p.box(1, 34, 24, 9, '#a4614a', '#cbc4b4', '#6b4034');
  for (let x = 4; x < 24; x += 6) p.rect(x, 37, 1, 5, '#6b4034');
});

const LEAVES = ['#2f5230', '#3f6a38', '#4f7f42', '#6a9a50', '#8cb562'];

/** The only thing in the lane that was not brought here by somebody. */
const crown: Sprite = {
  w: 62, h: 42,
  draw: (p) => {
    for (const [x, y, rx, ry] of [[17, 26, 15, 11], [44, 26, 16, 11], [31, 15, 18, 13], [31, 29, 19, 9]] as const) p.oval(x, y, rx, ry, LEAVES[0]);
    for (let i = 0; i < 210; i++) {
      const [x, y] = [Math.floor(chance(i, 1) * 60), Math.floor(chance(i, 2) * 40)];
      if (!p.data[(y * p.w + x + 2) * 4 + 3]) continue;
      const tone = Math.min(4, Math.max(1, Math.round(3.6 - y / 13 - Math.abs(x - 26) / 34 + chance(i, 3))));
      p.rect(x, y, 3, 1, LEAVES[tone]);
      p.rect(x + 1, y + 1, 3, 1, LEAVES[tone - 1]);
      p.dot(x + 1, y - 1, LEAVES[tone]);
    }
    for (let i = 0; i < 9; i++) p.dot(8 + chance(i, 7) * 46, 24 + chance(i, 8) * 12, '#e0c85a');
  },
};

const ladder = box(11, 46, (p) => {
  for (const x of [1, 8]) p.rect(x, 1, 2, 44, '#a87a48');
  for (let y = 5; y < 44; y += 6) p.rect(1, y, 9, 2, '#c99a62');
});

const cone = box(9, 12, (p) => {
  for (let i = 0; i < 9; i++) p.rect(4 - i / 2.4, 1 + i, 1 + i * 0.8, 1, i % 4 > 1 ? '#fff6e2' : '#e8622a');
  p.rect(0, 10, 9, 1, '#8a3a1a');
});

const pit = { w: 34, h: 26, draw: (p: Pix) => {
  p.oval(16, 13, 15, 11, '#5c4a36');
  p.oval(16, 13, 13, 9, '#1c1614');
  p.oval(16, 17, 9, 4, '#2c2622');
  for (let i = 0; i < 20; i++) p.rect(3 + (i * 11) % 28, 2 + (i * 7) % 5, 3, 2, i % 2 ? '#8a6f50' : '#6d573e');
} } satisfies Sprite;

const plank: Sprite = { w: 9, h: 62, outline: true, draw: (p) => {
  p.rect(1, 1, 7, 60, '#b58a58');
  p.rect(1, 1, 1, 60, '#dcb482');
  p.rect(7, 1, 1, 60, '#7a5a38');
  for (const y of [9, 24, 41, 52]) p.rect(2, y, 5, 1, '#94704a');
} };

const wetCement: Sprite = { w: 72, h: 22, draw: (p) => {
  p.rect(0, 0, 72, 22, '#6f7072');
  p.rect(0, 0, 72, 2, '#8d8f90');
  p.specks(0, 0, 72, 22, ['#8d8f90', '#5b5c5e', '#a8abab'], 150, 8, 0.7);
  for (let x = 4; x < 70; x += 9) p.line(x, 3, x + 5, 19, '#7d7f80');
} };

const longPlank: Sprite = { w: 82, h: 8, outline: true, draw: (p) => {
  p.rect(1, 1, 80, 6, '#b58a58');
  p.rect(1, 1, 80, 1, '#dcb482');
  p.rect(1, 6, 80, 1, '#7a5a38');
  for (const x of [12, 30, 47, 66]) p.rect(x, 2, 1, 4, '#94704a');
} };

/** Left for ever, if he slips. */
const tyreMark: Sprite = { w: 34, h: 5, draw: (p) => {
  for (let x = 0; x < 34; x++) {
    const y = 1 + Math.round(Math.sin(x / 6));
    p.rect(x, y, 1, 3, x % 2 ? '#57534e' : '#736e67');
  }
} };

const cauldron = box(30, 24, (p, frame) => {
  p.oval(15, 9, 13, 4, '#4a4744');
  p.rect(2, 9, 27, 6, '#5a5652');
  p.oval(15, 15, 13, 5, '#4a4744');
  p.oval(15, 8, 11, 3, '#c98a3a');
  p.oval(12 + frame * 5, 8, 3, 1, '#e8b86a');
  p.rect(6, 20, 18, 2, frame ? '#ff9a3a' : '#e8622a');
  p.rect(9, 19, 4, 2, '#ffd06a');
}, 2);

const marquee: Sprite = { w: 120, h: 44, draw: (p) => {
  for (let x = 0; x < 120; x++) {
    const dip = Math.round(3 * Math.sin((x / 120) * Math.PI));
    const color = Math.floor(x / 10) % 2 ? '#c4382e' : '#f0c84a';
    p.rect(x, dip, 1, 38, color, 0.95);
    p.rect(x, dip + 38 - (x % 10 > 4 ? 0 : 2), 1, 5, Math.floor(x / 10) % 2 ? '#f0c84a' : '#c4382e');
    p.dot(x, dip, '#fff0c8');
  }
  for (let x = 10; x < 120; x += 20) p.rect(x, 4, 1, 34, INK, 0.2);
} };

const handcart = box(44, 30, (p) => {
  p.box(2, 13, 38, 4, '#8d6244', '#b98a62', '#5a3d28');
  for (const [i, c] of ['#5f9a4a', '#c43c33', '#e8843a', '#8a4a78', '#e6dcc0', '#5f9a4a', '#d0a03c'].entries()) {
    p.oval(6 + i * 5, 10 - (i % 2) * 2, 3, 3, c);
    p.oval(5 + i * 5, 9 - (i % 2) * 2, 1, 1, '#ffffff', 0.4);
  }
  for (const x of [10, 32]) {
    p.oval(x, 23, 5, 5, '#2a2426');
    p.oval(x, 23, 3, 3, '#8d6244');
    p.dot(x, 23, INK);
  }
  p.rect(39, 11, 5, 2, '#a0784f');
});

const ball: Sprite = { w: 5, h: 5, outline: true, draw: (p) => { p.rect(1, 1, 3, 3, '#e8e23a'); p.dot(1, 1, '#fffbb0'); } };
const brick: Sprite = { w: 9, h: 6, outline: true, draw: (p) => p.box(1, 1, 7, 4, '#a4614a', '#c98a72', '#6b4034') };
const bigBucketRow = box(44, 12, (p) => {
  for (const [i, c] of ['#3a78a8', '#c43c33', '#5f8658', '#d0a03c'].entries()) {
    p.rect(1 + i * 11, 4, 8, 7, c);
    p.rect(1 + i * 11, 4, 8, 1, '#a9dcec');
    p.line(1 + i * 11, 4, 5 + i * 11, 1, '#c9cfd4');
    p.line(5 + i * 11, 1, 8 + i * 11, 4, '#c9cfd4');
  }
});
const spark: Sprite = { w: 15, h: 13, frames: 3, draw: (p, frame) => {
  for (let i = 0; i < 6 + frame * 2; i++) {
    const a = i * 1.7 + frame;
    p.line(7, 5, 7 + Math.cos(a) * (3 + frame * 2), 5 + Math.sin(a) * (2 + frame * 2), i % 2 ? '#ffffff' : '#8fd8ff', 0.9);
  }
} };

const cap = (letter: string): Sprite => ({ w: 11, h: 12, frames: 2, draw: (p, frame) => {
  p.rect(0, 1, 11, 11, INK);
  p.rect(1, 1 + frame, 9, 9 - frame, frame ? '#f0c84a' : '#fff6e2');
  p.rect(1, 10, 9, 1, '#a8a194');
  p.text(4, 3 + frame, letter, INK);
} });

/** Candle, for when the whole lane goes quiet at once. */
const candle: Sprite = { w: 5, h: 9, frames: 2, draw: (p, frame) => {
  p.rect(1, 4, 3, 5, '#fff6e2');
  p.rect(3, 4, 1, 5, '#d9cba4');
  p.rect(2, 1 + frame, 1, 3 - frame, '#ffd06a');
  p.dot(2, 0 + frame, '#fff6d8');
} };

const stool = box(14, 10, (p) => {
  p.rect(1, 1, 12, 3, '#b0563f');
  p.rect(1, 1, 12, 1, '#d8846a');
  for (const x of [2, 10]) p.rect(x, 4, 2, 5, '#7a3a2a');
});

/** An oil tin full of coals. */
const brazier = box(12, 13, (p, frame) => {
  p.rect(2, 5, 8, 7, '#6d665c');
  p.rect(2, 5, 1, 7, '#8f8778');
  p.rect(2, 4, 8, 2, '#ff8a3a');
  p.rect(3 + frame * 2, 1 + frame, 2, 3, '#ffc85a');
  p.rect(6 - frame, 2, 2, 2, '#ff6a2a');
}, 2);

const sack = box(14, 12, (p) => {
  p.rect(2, 3, 10, 8, '#c9b48a');
  p.rect(4, 1, 6, 2, '#a8956a');
  p.rect(2, 3, 2, 8, '#e0cfa8');
  p.text(5, 5, '9', '#8a5f3a');
});

/** Water up to somewhere, seen where it meets a pair of legs. */
const wade: Sprite = { w: 26, h: 14, frames: 3, draw: (p, frame) => {
  const deep = [2, 4, 6][frame];
  p.oval(13, 10, 11, 3, '#6a6248', 0.96);
  p.rect(5, 11 - deep, 16, deep, '#6a6248', 0.96);
  p.rect(4, 10 - deep, 18, 1, '#b8ad86');
  p.rect(2, 12 - deep, 3, 1, '#a89d78');
  p.rect(21, 13 - deep, 3, 1, '#a89d78');
} };

/** Hanging where nobody hangs a wire, with an opinion at the end of it. */
const looseWire: Sprite = { w: 14, h: 58, frames: 2, draw: (p, frame) => {
  for (let y = 0; y < 50; y++) p.rect(7 + Math.round(Math.sin(y * 0.11 + frame * 0.5) * 3), y, 2, 1, y % 9 === 4 ? '#5f8a5a' : INK);
  const [x, y] = [7 + Math.round(Math.sin(50 * 0.11 + frame * 0.5) * 3), 50];
  p.rect(x, y, 2, 2, '#d08a4a');
  for (const [dx, dy] of frame ? [[-3, 3], [4, 2], [1, 6]] : [[-4, 1], [3, 5], [0, 4]]) p.dot(x + dx, y + dy, '#fff0a8');
  p.dot(x, y + 2, '#ffd23a');
} };

/** Six metres of somebody's wedding, at the height of a face. */
const lowSari: Sprite = { w: 58, h: 34, draw: (p) => {
  p.line(0, 1, 57, 1, '#c9bfa8');
  for (let x = 3; x < 55; x++) {
    const fold = Math.sin(x * 0.7) > 0.3;
    const drop = 26 + Math.round(Math.sin(x * 0.23) * 2);
    p.rect(x, 2, 1, drop, fold ? '#c43a62' : '#e0587c', 0.96);
    p.rect(x, drop - 4, 1, 4, '#e8b84a');
    p.dot(x, drop - 2, x % 3 ? '#e8b84a' : '#fff0c0');
    if (x % 7 === 3) p.dot(x, 9 + (x % 2) * 6, '#f2cf74');
  }
  for (const x of [8, 28, 49]) p.rect(x, 0, 2, 3, '#8a6a42');
} };

/** The council's water, taking a short cut. */
const jet: Sprite = { w: 34, h: 26, frames: 2, draw: (p, frame) => {
  for (let i = 0; i < 26; i++) {
    const y = 20 - i * 1.3 + i * i * 0.045 + (frame ? 0.6 : 0);
    p.rect(3 + i, y, 2, 2 + i / 9, i % 3 === frame ? '#e6f6fa' : '#8fc4d8', 0.85);
    if (i % 4 === frame) p.dot(4 + i, y - 2, '#e6f6fa');
  }
  for (const [x, y] of frame ? [[29, 15], [25, 21], [32, 23]] : [[31, 13], [27, 24], [30, 19]]) p.rect(x, y, 2, 1, '#c9e6ee');
  p.oval(28, 23, 5, 2, '#8fc4d8', 0.6);
  p.rect(0, 17, 4, 6, '#7a6a5c');
} };

/** Somebody measured his scooter while he slept, and then drew round it. */
const chalked: Sprite = { w: 36, h: 14, draw: (p) => {
  for (let x = 0; x < 36; x++) if (x % 7 < 5) for (const y of [0, 13]) p.dot(x, y, '#f0ead8', 0.8);
  for (let y = 0; y < 14; y++) if (y % 5 < 4) for (const x of [0, 35]) p.dot(x, y, '#f0ead8', 0.8);
  p.text(5, 5, '11 ONLY', '#f0ead8');
} };

/** A photograph's frame. The face in it is his. */
const portrait = box(14, 17, (p) => { p.box(1, 1, 12, 15, '#d8a83c', '#f2cf74', '#8a5f3a'); p.rect(3, 3, 8, 11, '#ffd6e4'); });

/** Off its hinge since before Pinky was born. The sum has been up since Tuesday. */
const blackboard = box(24, 22, (p) => {
  for (const x of [3, 19]) p.rect(x, 13, 2, 8, '#8a5f3a');
  p.box(1, 1, 22, 14, '#2c3a36', '#a87a48', '#6b4528');
  p.text(4, 5, '12X9', '#efe8da');
  p.rect(4, 12, 9, 1, '#efe8da', 0.6);
  p.rect(17, 14, 3, 1, '#fff6e2');
});

/** Kanta's slate. Nobody else may touch the chalk. */
const waterSlate = box(17, 15, (p) => {
  p.rect(8, 0, 1, 2, '#5c6264');
  p.box(1, 2, 15, 12, '#2c3a36', '#8a6a4a', '#5f4530');
  for (const [i, w] of [9, 7, 10, 5].entries()) {
    p.rect(3, 4 + i * 2, 1, 1, '#f2cf74');
    p.rect(5, 4 + i * 2, w - 1, 1, '#e8e4d4', 0.8);
  }
});

export const things = {
  'drum-blue': drum('#2f6fa8', '#7fb0dc', '#1f4a72'), 'drum-grey': drum('#7d8488', '#b9c0c4', '#50565a'),
  'bucket-red': bucket('#c43c33', '#f0786a'),
  buckets: bigBucketRow, tap, chair, cot, 'cot-up': cotUp, cylinder, rolling, pole, post: ironPost, 'pump-box': pumpBox, ironing, 'barber-chair': barberChair,
  tree, crown, ladder, cone, pit, plank, 'wet-cement': wetCement, 'long-plank': longPlank, 'tyre-mark': tyreMark, cauldron, marquee,
  'loose-wire': looseWire, 'low-sari': lowSari, jet, chalked, portrait, blackboard, 'water-slate': waterSlate, handcart, ball, brick, spark, 'key-e': cap('E'), 'key-left': cap('A'), 'key-right': cap('D'), candle, stool, brazier, sack, wade,
} satisfies Record<string, Sprite>;
export type ThingId = keyof typeof things;
