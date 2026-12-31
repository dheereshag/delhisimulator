import type { FriendId } from '../life/social.ts';
import { castSprite, type Dress } from './gig/cast.ts';
import { people, person, type Look } from './people.ts';
import type { Pix, Sprite } from './pix.ts';

// --- People ---

/** Draws over somebody. `dir` is 0 down, 1 up, 2 left, 3 right; `y` is 1 when standing still. */
type Extra = (p: Pix, dir: number, y: number) => void;

const strap = (p: Pix, dir: number, y: number, color: string): void => {
  if (dir === 0) p.line(5, 7 + y, 10, 12 + y, color);
  else if (dir === 1) p.line(10, 7 + y, 5, 12 + y, color);
  else p.line(dir === 2 ? 6 : 9, 7 + y, dir === 2 ? 9 : 6, 12 + y, color);
};

/** Headphones round her neck, in case anybody wants to talk. */
const headphones: Extra = (p, dir, y) => {
  p.rect(5, 7 + y, 6, 1, '#f0ece2');
  if (dir !== 1) p.rect(dir === 3 ? 9 : 5, 7 + y, 2, 2, '#6fc6c2');
  if (dir === 0) p.rect(9, 7 + y, 2, 2, '#6fc6c2');
};

/** The lanyard they keep threatening to take away. */
const lanyard: Extra = (p, dir, y) => {
  if (dir === 1) return;
  const x = dir === 0 ? 7 : dir === 2 ? 5 : 9;
  p.rect(x, 8 + y, 1, 3, '#d2453a');
  p.rect(x, 11 + y, 2, 2, '#fff6e2');
};

/** A canvas bag full of law. */
const satchel: Extra = (p, dir, y) => {
  strap(p, dir, y, '#d8c08a');
  const x = [10, 3, 8, 4][dir];
  p.rect(x, 12 + y, 4, 4, '#c9a961');
  p.rect(x, 12 + y, 4, 1, '#fff6e2');
};

/** His orange delivery bag, on its strap even off duty. */
const pouch: Extra = (p, dir, y) => {
  strap(p, dir, y, '#b14f12');
  if (dir !== 1) p.rect([4, 0, 5, 7][dir], 11 + y, 4, 3, '#f07c1e');
};

const camera: Extra = (p, dir, y) => {
  if (dir === 1) return void p.rect(6, 7 + y, 4, 1, '#30283a');
  const x = [6, 0, 4, 8][dir];
  p.line(6, 7 + y, x + 1, 10 + y, '#30283a');
  p.rect(x, 10 + y, 4, 3, '#30283a');
  p.rect(x + 1, 11 + y, 2, 1, '#aebccb');
};

function carrying(id: keyof typeof people, extra: Extra): Sprite {
  const figure = people[id];
  return {
    ...figure,
    draw: (p, frame) => {
      figure.draw(p, frame);
      if (frame < 12) extra(p, Math.floor(frame / 3), frame % 3 ? 0 : 1);
    },
  };
}

/** The same people as at Skyline, at the ground and in the market, with what they carry after work. Drivers look out for `person-`. */
export const friends = {
  'person-out-priya': carrying('person-priya', headphones),
  'person-out-rohit': carrying('person-rohit', lanyard),
  'person-out-neha': carrying('person-neha', satchel),
  'person-out-imran': carrying('person-imran', pouch),
  'person-out-kavya': carrying('person-kavya', camera),
  'person-out-boss': people['person-boss'],
  'person-out-uncle': people['person-uncle'],
  'person-out-aunty': people['person-aunty'],
  'person-out-chai_tapri': people['person-vendor'],
  'person-out-general_store': castSprite('gupta'),
  'person-out-mobile_shop': castSprite('raju'),
} as const satisfies Record<string, Sprite>;

export type Neighbour = Exclude<FriendId, 'mom' | 'guddi'>;
export const friendKey = (id: Neighbour): keyof typeof friends => `person-out-${id}`;

/** What shows from behind him on the back seat. */
export const ON_THE_BACK: Record<Neighbour, Dress> = {
  priya: { shirt: '#b54a63', pants: '#2e2a38', skin: '#96623e' }, rohit: { shirt: '#7ea3c9', pants: '#3a3a42', skin: '#a87048' },
  neha: { shirt: '#4f9a7c', pants: '#2b2f3a', skin: '#643d29' }, imran: { shirt: '#d6c9a8', pants: '#44403c', skin: '#cb9a72' },
  kavya: { shirt: '#6a5aa8', pants: '#26242f', skin: '#b97f56' }, boss: { shirt: '#e8e6df', jacket: '#2b3145', pants: '#23262f', skin: '#7d4e33' },
  uncle: { shirt: '#efe6cf', pants: '#d9d2bd', skin: '#cb9a72' }, aunty: { shirt: '#d2743c', pants: '#8e3550', skin: '#7d4e33' },
  chai_tapri: { shirt: '#8a9a5e', pants: '#4d4a44', skin: '#b97f56' }, general_store: { shirt: '#efe6cf', pants: '#6a5a4a', skin: '#c28a60' },
  mobile_shop: { shirt: '#7a5ac0', pants: '#2c2f3a', skin: '#a87048' },
};

// --- Over their heads ---

const INK = '#1d1719';
const PAPER = '#fff8e7';
const HEART = '#d9485a';

function heart(p: Pix, x: number, y: number, color: string, light: string): void {
  p.rect(x, y + 1, 7, 2, color);
  for (const left of [1, 4]) p.rect(x + left, y, 2, 1, color);
  p.rect(x + 1, y + 3, 5, 1, color);
  p.rect(x + 2, y + 4, 3, 1, color);
  p.dot(x + 3, y + 5, color);
  p.dot(x + 1, y + 1, light);
}

export const BUBBLES = ['story', 'talk', 'birthday', 'heart', 'cross'] as const;
export type Bubble = typeof BUBBLES[number];

const inBubble: Record<Bubble, (p: Pix) => void> = {
  story: p => {
    p.rect(7, 2, 1, 7, '#b36a16');
    for (const [x, y, w] of [[7, 1, 1], [6, 3, 3], [3, 4, 9], [4, 5, 7], [5, 6, 5], [4, 7, 3], [8, 7, 3], [4, 8, 2], [9, 8, 2]]) p.rect(x, y, w, 1, '#e8a12c');
    p.rect(6, 4, 3, 1, '#ffe08a');
  },
  talk: p => { for (const x of [3, 6, 9]) p.rect(x, 5, 2, 2, '#4a2f27'); },
  birthday: p => {
    p.rect(3, 6, 9, 3, '#f3b6c4');
    p.rect(3, 6, 9, 1, PAPER);
    p.rect(3, 8, 9, 1, '#b8657b');
    p.rect(7, 3, 1, 3, '#67b8ee');
    p.rect(7, 1, 1, 2, '#f0a13c');
  },
  heart: p => heart(p, 4, 2, HEART, '#ffb3bd'),
  cross: p => { for (const [x, y] of [[4, 2], [9, 2], [4, 7], [9, 7], [6, 4], [7, 5]]) p.rect(x, y, 2, 2, '#c8452e'); },
};

const bubble: Sprite = {
  w: 16, h: 15, frames: BUBBLES.length, outline: true,
  draw: (p, frame) => {
    const paper = BUBBLES[frame] === 'story' ? '#fff0bf' : PAPER;
    p.rect(2, 0, 11, 11, paper);
    p.rect(1, 1, 13, 9, paper);
    p.rect(6, 11, 3, 1, paper);
    p.dot(7, 12, paper);
    inBubble[BUBBLES[frame]](p);
  },
};

/** Stands over a place where something has to be done. */
const pin: Sprite = {
  w: 13, h: 16, outline: true,
  draw: p => {
    p.oval(6, 5, 4, 4, '#e8a12c');
    p.rect(4, 9, 5, 2, '#e8a12c');
    p.rect(5, 11, 3, 2, '#c97f1c');
    p.dot(6, 13, '#c97f1c');
    p.oval(6, 5, 2, 2, PAPER);
    p.rect(3, 2, 2, 2, '#ffe08a');
  },
};

export const marks = { 'friend-bubble': bubble, 'friend-pin': pin } satisfies Record<string, Sprite>;

// --- The dog at the gate ---

const COAT = { base: '#c88a4c', light: '#e8b67a', dark: '#96602f', cream: '#f3dfba' };
const COLLAR = '#c8362f';

export const DOG = { stand: 0, walk: 1, sit: 5, wag: 6, lie: 7, sleep: 8, sniff: 10, bark: 12, joy: 13, happy: 14 } as const;
const DOG_SIZE = { w: 28, h: 21 } as const;

type Tail = 'up' | 'over' | 'low';
const TAILS: Record<Tail, readonly (readonly [x: number, y: number])[]> = {
  up: [[5, 8], [4, 7], [3, 6], [3, 5], [4, 4], [5, 4]], over: [[5, 8], [4, 7], [4, 6], [5, 5], [6, 4], [7, 4]], low: [[5, 10], [4, 11], [3, 12], [2, 13]],
};

function tail(p: Pix, kind: Tail, dx = 0, dy = 0): void {
  for (const [x, y] of TAILS[kind]) p.rect(x + dx, y + dy, 2, 2, COAT.base);
  const [x, y] = TAILS[kind].at(-1)!;
  p.dot(x + dx, y + dy, COAT.cream);
}

/** One ear up, one ear undecided. */
function head(p: Pix, x: number, y: number, collar: boolean, { shut = false, mouth = false, neck = true } = {}): void {
  if (neck) p.rect(x - 2, y + 4, 5, 5, COAT.base);
  if (collar) p.rect(x - 2, y + 6, 5, 1, COLLAR);
  p.rect(x, y, 6, 6, COAT.base);
  p.rect(x + 1, y, 4, 1, COAT.light);
  p.rect(x + 4, y + 3, 5, 3, COAT.cream);
  p.rect(x + 8, y + 3, 1, 1, INK);
  p.rect(x + 3, y + 2, 1, shut ? 1 : 2, INK);
  if (shut) p.dot(x + 4, y + 2, INK);
  p.rect(x, y - 2, 2, 3, COAT.dark);
  p.dot(x, y - 3, COAT.dark);
  p.rect(x + 3, y - 1, 2, 1, COAT.dark);
  p.dot(x + 5, y, COAT.dark);
  if (mouth) p.rect(x + 5, y + 6, 3, 1, '#d2625e');
}

function legs(p: Pix, near: readonly [back: number, front: number], far: readonly [back: number, front: number], top = 13): void {
  for (const x of far) p.rect(x, top, 2, 19 - top, COAT.dark);
  for (const x of near) {
    p.rect(x, top, 2, 19 - top, COAT.base);
    p.rect(x, 17, 2, 2, COAT.cream);
  }
}

function trunk(p: Pix, y = 0): void {
  p.rect(6, 8 + y, 12, 5, COAT.base);
  p.rect(7, 7 + y, 10, 1, COAT.light);
  p.rect(13, 9 + y, 6, 5, COAT.base);
  p.rect(14, 13 + y, 4, 1, COAT.cream);
  p.rect(8, 12 + y, 5, 1, COAT.dark);
}

const GAIT = [[[6, 15], [8, 17]], [[4, 18], [10, 13]], [[7, 14], [7, 16]], [[10, 13], [4, 18]]] as const;

function moving(p: Pix, step: number, collar: boolean): void {
  const lift = step % 2 ? 1 : 0;
  legs(p, GAIT[step][0], GAIT[step][1], 13 - lift);
  tail(p, step % 2 ? 'over' : 'up', 0, -lift);
  trunk(p, -lift);
  head(p, 18, 4 - lift, collar);
}

function sitting(p: Pix, wag: boolean, collar: boolean, joy = false): void {
  p.line(6, 18, 2, wag ? 14 : 18, COAT.base);
  p.line(6, 17, 2, wag ? 13 : 17, COAT.base);
  p.oval(9, 14, 4, 4, COAT.base);
  p.oval(8, 13, 2, 2, COAT.light);
  p.rect(10, 8, 6, 7, COAT.base);
  p.rect(13, 10, 3, 9, COAT.base);
  p.rect(15, 10, 1, 7, COAT.cream);
  p.rect(13, 17, 4, 2, COAT.cream);
  p.rect(8, 18, 4, 1, COAT.cream);
  head(p, 13, joy ? 4 : 3, collar, { shut: joy, mouth: joy });
}

function lying(p: Pix, collar: boolean): void {
  p.line(5, 16, 1, 18, COAT.base);
  p.rect(5, 13, 13, 6, COAT.base);
  p.rect(6, 12, 9, 1, COAT.light);
  p.rect(18, 17, 7, 2, COAT.cream);
  p.rect(6, 18, 5, 1, COAT.dark);
  head(p, 17, 9, collar);
}

function asleep(p: Pix, breath: number, collar: boolean): void {
  p.oval(13, 15 - breath, 9, 3 + breath, COAT.base);
  p.oval(12, 13 - breath, 6, 1, COAT.light);
  p.line(5, 17, 14, 19, COAT.dark);
  p.rect(15, 14, 7, 5, COAT.base);
  p.rect(19, 16, 4, 3, COAT.cream);
  p.dot(22, 16, INK);
  p.rect(17, 16, 2, 1, INK);
  p.rect(14, 12, 3, 3, COAT.dark);
  if (collar) p.rect(13, 16, 1, 3, COLLAR);
}

function sniffing(p: Pix, step: number, collar: boolean): void {
  legs(p, [6, 15], [8, 17]);
  tail(p, step ? 'over' : 'up');
  trunk(p);
  head(p, 18, 11 + step, collar, { neck: false });
  p.rect(16, 10, 4, 5, COAT.base);
}

function drawDog(p: Pix, frame: number, collar: boolean): void {
  if (frame >= DOG.walk && frame < DOG.sit) return moving(p, frame - DOG.walk, collar);
  if (frame === DOG.sit || frame === DOG.wag) return sitting(p, frame === DOG.wag, collar);
  if (frame === DOG.joy) return sitting(p, true, collar, true);
  if (frame === DOG.lie) return lying(p, collar);
  if (frame === DOG.sleep || frame === DOG.sleep + 1) return asleep(p, frame - DOG.sleep, collar);
  if (frame === DOG.sniff || frame === DOG.sniff + 1) return sniffing(p, frame - DOG.sniff, collar);
  legs(p, [6, 15], [8, 17]);
  tail(p, frame === DOG.happy ? 'over' : 'up');
  trunk(p);
  head(p, 18, frame === DOG.bark ? 2 : 4, collar, { mouth: frame === DOG.bark || frame === DOG.happy });
}

const dog = (collar: boolean): Sprite => ({ ...DOG_SIZE, frames: 15, outline: true, draw: (p, frame) => drawDog(p, frame, collar) });

/** A steel bowl, for the corner of the room that is now hers, and the sack she sleeps on. */
const bowl: Sprite = {
  w: 11, h: 7, outline: true,
  draw: p => {
    p.oval(5, 2, 4, 1, '#eef4f8');
    p.rect(2, 2, 7, 1, '#67b8ee');
    p.rect(2, 3, 7, 2, '#aebccb');
    p.rect(3, 5, 5, 1, '#6d7b8c');
  },
};
const sack: Sprite = {
  w: 30, h: 13, outline: true,
  draw: p => {
    p.oval(14, 6, 13, 5, '#b89a6a');
    p.oval(14, 5, 10, 3, '#cdb283');
    p.specks(5, 3, 18, 6, ['#a3855a', '#e0c99c'], 16, 4);
    p.text(9, 4, 'RICE', '#a5382f');
  },
};

export const DRONE = { laden: 0, empty: 2 } as const;

function rotor(p: Pix, x: number, blur: boolean): void {
  p.rect(x, 3, 1, 3, '#4c5966');
  p.rect(x - (blur ? 4 : 2), 2, blur ? 9 : 5, 1, blur ? '#c3d3dc' : '#eef4f8');
}

const parcel = (p: Pix, x: number, y: number): void => {
  p.box(x, y, 9, 7, '#e8b13a', '#f7cf6a', '#a8761f');
  p.text(x + 1, y + 1, '10', '#5a2f14');
};

/** A delivery drone by Ten Minutes, with and without what it was sent out with. */
const drone: Sprite = {
  w: 27, h: 21, frames: 4, outline: true,
  draw: (p, frame) => {
    rotor(p, 5, frame % 2 === 0);
    rotor(p, 21, frame % 2 === 1);
    p.rect(4, 6, 19, 2, '#6d7b8c');
    p.box(8, 5, 11, 6, '#e3ebf0', '#ffffff', '#9fb0bf');
    p.rect(12, 8, 3, 2, INK);
    p.dot(13, 8, '#67d5ee');
    p.dot(9, 9, '#e0483c');
    if (frame < DRONE.empty) parcel(p, 9, 12);
    else p.rect(12, 11, 3, 2, '#4c5966');
  },
};
const fallen: Sprite = { w: 11, h: 9, outline: true, draw: p => parcel(p, 1, 1) };
const shade: Sprite = { w: 18, h: 6, draw: p => p.oval(8, 2, 8, 2, INK) };

export const dogs = {
  'dog-gate': dog(false), 'dog-his': dog(true), 'dog-bowl': bowl, 'dog-sack': sack, drone, 'drone-parcel': fallen, 'drone-shade': shade,
} satisfies Record<string, Sprite>;

// --- Presents ---

const box = (p: Pix, x: number, y: number, w: number, h: number, color: string, ribbon: string): void => {
  p.rect(x, y, w, h, color);
  p.rect(x + Math.floor(w / 2), y, 1, h, ribbon);
  p.rect(x + Math.floor(w / 2) - 1, y - 1, 3, 1, ribbon);
};

/** On the counter of the store, between the soap and the opinions. */
const tray: Sprite = {
  w: 20, h: 13, outline: true,
  draw: p => {
    box(p, 2, 3, 6, 6, '#67b8ee', '#ffe08a');
    box(p, 8, 5, 5, 4, '#d9485a', PAPER);
    p.oval(15, 6, 2, 2, '#b8322a');
    p.rect(1, 9, 18, 2, '#c99a5e');
    p.rect(1, 9, 18, 1, '#e8c08a');
    p.rect(1, 11, 18, 1, '#8d6234');
  },
};

function wheel(p: Pix, x: number): void {
  p.oval(x, 35, 4, 4, '#6a4420');
  p.oval(x, 35, 2, 2, '#a5703c');
  p.dot(x, 35, INK);
}

const cart: Sprite = {
  w: 40, h: 42, outline: true,
  draw: p => {
    for (let i = 0; i < 9; i++) p.rect(2 + i * 4, 2, 4, 7, i % 2 ? PAPER : '#4f9a7c');
    for (let i = 0; i < 9; i++) p.rect(3 + i * 4, 9, 2, 2, i % 2 ? PAPER : '#4f9a7c');
    for (const x of [4, 34]) p.rect(x, 9, 2, 16, '#8d6234');
    p.rect(12, 12, 4, 9, '#c8506a');
    p.rect(12, 14, 4, 1, PAPER);
    p.rect(12, 18, 4, 1, PAPER);
    for (let i = 0; i < 4; i++) p.rect(22 - i, 12 + i, 1 + 2 * i, 1, i % 2 ? '#e0604f' : '#f0c04a');
    for (let i = 0; i < 4; i++) p.rect(19 + i, 16 + i, 7 - 2 * i, 1, i % 2 ? '#f0c04a' : '#e0604f');
    p.line(22, 20, 24, 23, PAPER);
    box(p, 7, 20, 6, 5, '#67b8ee', '#ffe08a');
    p.box(14, 21, 6, 4, '#a5703c', '#d9a368', '#6a4420');
    p.dot(16, 23, INK);
    p.rect(21, 22, 5, 1, '#8a4a5e');
    p.rect(21, 23, 5, 1, PAPER);
    p.rect(21, 24, 5, 1, '#33527a');
    p.rect(28, 21, 4, 4, '#e8b13a');
    p.rect(28, 20, 4, 1, INK);
    p.box(2, 25, 36, 7, '#c99a5e', '#e8c08a', '#8d6234');
    p.text(8, 26, 'GIFTS', '#7a2f22');
    wheel(p, 9);
    wheel(p, 30);
  },
};

export const stands = { 'gift-tray': tray, 'gift-cart': cart } satisfies Record<string, Sprite>;

// --- Family, who are only ever seen on the phone ---

/** A shawl over one shoulder, and her hair put up before anybody rings. */
const shawl: Extra = (p, dir, y) => {
  if (dir) return;
  p.rect(7, y - 1, 3, 1, '#4a4340');
  p.rect(4, 7 + y, 3, 7, '#8d3f52');
  p.rect(6, 7 + y, 1, 7, '#e9b04a');
  p.dot(8, 2 + y, '#b8322a');
};

/** A pencil behind the ear, and another one she is looking for. */
const pencil: Extra = (p, dir, y) => {
  if (dir) return;
  p.line(11, 2 + y, 13, y - 1, '#f0a13c');
  p.dot(13, y - 1, INK);
  p.rect(7, 9 + y, 2, 2, '#1d1719');
};

const relative = (look: Look, extra: Extra): Sprite => ({ ...person(look), draw: (p, frame) => {
  person(look).draw(p, frame);
  extra(p, Math.min(3, Math.floor(frame / 3)), 1);
} });

export const family = {
  mom: relative({ shirt: '#2f7d78', pants: '#2f7d78', hair: '#211b1a', longHair: true, skin: '#a87048' }, shawl),
  guddi: relative({ shirt: '#f0c04a', pants: '#34507a', longHair: true, skin: '#a87048' }, pencil),
} satisfies Record<'mom' | 'guddi', Sprite>;
