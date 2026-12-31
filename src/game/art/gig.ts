import { Pix, type Sprite, type SpriteSet } from './pix.ts';

const ORANGE = '#f07c1e';
const DARK = '#b14f12';
const CREAM = '#fff1cf';
const INK = '#30283a';
const WOOD = '#8e5f34';

/** What the pin points at: a packet to collect, a door to find, somebody to pick up, the scooter (F). */
const PINS = [['#f0b43a', '#b9801a'], [ORANGE, DARK], ['#4fb3a0', '#2c7a70'], ['#6f94d6', '#3f5f9e']] as const;

const pin: Sprite = {
  w: 15, h: 20, frames: PINS.length, outline: true,
  draw: (p, frame) => {
    const [color, dark] = PINS[frame];
    p.oval(7, 7, 6, 6, color);
    for (let i = 0; i < 6; i++) p.rect(3 + Math.floor(i * 0.7), 12 + i, 9 - Math.floor(i * 1.4), 1, dark);
    p.oval(7, 7, 4, 4, CREAM);
    p.rect(3, 3, 3, 1, '#ffffff');
    if (frame === 0) {
      p.rect(5, 6, 5, 4, DARK);
      p.rect(6, 5, 3, 1, DARK);
    } else if (frame === 1) {
      for (let i = 0; i < 3; i++) p.rect(7 - i, 4 + i, 1 + i * 2, 1, DARK);
      p.rect(5, 7, 5, 3, DARK);
      p.rect(7, 8, 1, 2, CREAM);
    } else if (frame === 2) {
      p.rect(6, 4, 3, 3, '#2c7a70');
      p.rect(5, 8, 5, 2, '#2c7a70');
    } else {
      p.rect(5, 4, 2, 7, INK);
      p.rect(7, 4, 3, 2, INK);
      p.rect(7, 7, 2, 1, INK);
    }
  },
};

/** The app's way there: an arrow head pointing right, to be turned along the road. */
const crumb: Sprite = {
  w: 9, h: 9, outline: true,
  draw: p => {
    for (let i = 0; i < 4; i++) {
      p.rect(2 + i, 1 + i, 2, 1, i < 1 ? CREAM : '#ffa03c');
      p.rect(2 + i, 7 - i, 2, 1, '#ffa03c');
    }
  },
};

const MOOD_ORDER = ['sunny', 'playful', 'rushed', 'low', 'waiting', 'cross'] as const;

const faces: Record<typeof MOOD_ORDER[number], (p: Pix) => void> = {
  sunny: p => {
    p.oval(7, 5, 2, 2, '#f0b43a');
    for (const [x, y] of [[7, 1], [7, 9], [3, 5], [11, 5], [4, 2], [10, 2], [4, 8], [10, 8]]) p.dot(x, y, '#f0b43a');
  },
  playful: p => {
    p.oval(7, 5, 4, 3, '#f6c945');
    p.rect(5, 3, 1, 2, INK);
    p.rect(8, 4, 2, 1, INK);
    p.rect(5, 7, 5, 1, '#a5382f');
  },
  rushed: p => {
    p.oval(7, 5, 4, 4, '#a9adb5');
    p.oval(7, 5, 3, 3, '#ffffff');
    p.line(7, 5, 7, 3, INK);
    p.line(7, 5, 9, 5, '#d2453a');
  },
  low: p => {
    p.oval(7, 4, 4, 2, '#7f8fa8');
    p.oval(6, 3, 2, 1, '#aebccb');
    for (const x of [4, 7, 10]) p.rect(x, 7, 1, 2, '#67b8ee');
  },
  waiting: p => { for (const x of [3, 6, 9]) p.rect(x, 4, 2, 2, INK); },
  cross: p => {
    for (const [x, y] of [[4, 2], [9, 2], [4, 7], [9, 7]]) p.rect(x, y, 2, 2, '#d2453a');
    p.rect(6, 4, 3, 3, '#d2453a');
  },
};

export const moodFrame = (mood: typeof MOOD_ORDER[number]): number => MOOD_ORDER.indexOf(mood);

const mood: Sprite = {
  w: 16, h: 15, frames: MOOD_ORDER.length, outline: true,
  draw: (p, frame) => {
    p.rect(2, 0, 11, 11, '#fff8e7');
    p.rect(1, 1, 13, 9, '#fff8e7');
    p.rect(6, 11, 3, 1, '#fff8e7');
    p.rect(7, 12, 1, 1, '#fff8e7');
    faces[MOOD_ORDER[frame]](p);
  },
};

const packet: Sprite = {
  w: 11, h: 12, outline: true,
  draw: p => {
    p.rect(3, 1, 5, 1, DARK);
    p.rect(2, 2, 1, 2, DARK);
    p.rect(8, 2, 1, 2, DARK);
    p.box(1, 4, 9, 7, ORANGE, '#ffb873', DARK);
    p.rect(4, 6, 3, 1, CREAM);
    p.dot(5, 7, CREAM);
    p.rect(4, 8, 3, 1, CREAM);
  },
};

/** The 3x5 letters at twice their size. */
function letters(p: Pix, x: number, y: number, words: string, color: string): void {
  const small = new Pix(words.length * 4, 5);
  small.text(0, 0, words, color);
  for (let i = 0; i < small.w * small.h; i++) {
    if (small.data[i * 4 + 3]) p.rect(x + (i % small.w) * 2, y + Math.floor(i / small.w) * 2, 2, 2, color);
  }
}

export const STAMPS = {
  perfect: ['PERFECT', '#c47a0c', '#ffeeb8'],
  delivered: ['DELIVERED', '#3f9a5c', '#f0fbe8'],
  late: ['LATE', '#c9573a', '#fff0e4'],
  dropped: ['ARRIVED', '#2f8f8f', '#eafaf6'],
  left: ['LEFT IT', '#7a6a8c', '#f4effa'],
} as const;

const stamp = ([words, color, paper]: typeof STAMPS[keyof typeof STAMPS]): Sprite => {
  const w = words.length * 8 + 9;
  return {
    w, h: 21,
    draw: p => {
      p.rect(1, 0, w - 2, 21, color);
      p.rect(0, 1, w, 19, color);
      p.rect(2, 2, w - 4, 17, paper);
      p.rect(3, 3, w - 6, 15, color);
      p.rect(4, 4, w - 8, 13, paper);
      letters(p, 5, 6, words, color);
      // Ink never takes everywhere.
      p.specks(0, 0, w, 21, [paper], Math.round(w * 0.4), words.length, 0.75);
    },
  };
};

const star: Sprite = {
  w: 11, h: 11, frames: 2, outline: true,
  draw: (p, frame) => {
    const color = frame ? '#6b6475' : '#f6c13a';
    p.rect(5, 1, 1, 2, color);
    p.rect(4, 2, 3, 2, color);
    p.rect(1, 4, 9, 2, color);
    p.rect(3, 6, 5, 2, color);
    p.rect(2, 7, 3, 3, color);
    p.rect(6, 7, 3, 3, color);
    if (!frame) p.rect(4, 3, 2, 2, '#fff1b8');
  },
};

const coin: Sprite = {
  w: 9, h: 9, frames: 4, outline: true,
  draw: (p, frame) => {
    const half = [3, 2, 0, 2][frame];
    p.oval(4, 4, half, 3, '#e8b02e');
    if (half) p.rect(4 - half + 1, 2, Math.max(1, half - 1), 3, '#fff1b8');
  },
};

const BITS = ['#f07c1e', '#f6c13a', '#4fb3a0', '#e985a3', '#67b8ee', '#fff1cf'];

const confetti: Sprite = { w: 3, h: 3, frames: BITS.length, draw: (p, frame) => p.rect(0, 0, frame % 2 ? 2 : 3, frame % 2 ? 3 : 2, BITS[frame]) };

// --- What the regulars bring along ---

const sets: SpriteSet = {
  telescope: {
    w: 20, h: 24, outline: true,
    draw: p => {
      for (const x of [4, 10, 16]) p.line(10, 12, x, 22, WOOD);
      for (let i = 0; i < 4; i++) p.line(4, 14 - i, 15, 5 - i, i === 1 ? '#6f8fc0' : '#3b4a78');
      p.rect(15, 1, 3, 5, '#a9adb5');
      p.rect(2, 11, 2, 3, INK);
    },
  },
  chess: {
    w: 20, h: 17, outline: true,
    draw: p => {
      p.rect(3, 9, 2, 7, WOOD);
      p.rect(15, 9, 2, 7, WOOD);
      p.rect(1, 5, 18, 4, '#c98f55');
      for (let i = 0; i < 16; i++) p.dot(2 + i, 6 + (i % 2), INK);
      for (const [x, color] of [[4, CREAM], [8, INK], [12, CREAM], [15, INK]] as const) p.rect(x, 2, 2, 4, color);
    },
  },
  chair: {
    w: 13, h: 19, outline: true,
    draw: p => {
      p.box(2, 1, 9, 9, '#c43c4a', '#f0808a', '#8f2a38');
      p.box(1, 10, 11, 3, '#c43c4a', '#f0808a', '#8f2a38');
      p.rect(2, 13, 2, 5, '#8f2a38');
      p.rect(9, 13, 2, 5, '#8f2a38');
    },
  },
  beanbag: {
    w: 20, h: 14, outline: true,
    draw: p => {
      p.oval(9, 9, 8, 4, '#7a5ac0');
      p.oval(8, 5, 5, 4, '#7a5ac0');
      p.oval(7, 4, 2, 1, '#b69bee');
      p.oval(10, 8, 4, 1, '#5b3f9a');
    },
  },
  clock: {
    w: 13, h: 29, outline: true,
    draw: p => {
      p.box(1, 1, 11, 27, WOOD, '#c98f55', '#5a3a20');
      p.rect(3, 0, 7, 1, '#c98f55');
      p.oval(6, 7, 4, 4, CREAM);
      p.line(6, 7, 6, 4, INK);
      p.line(6, 7, 8, 8, INK);
      p.rect(4, 14, 5, 10, '#3a2414');
      p.line(6, 14, 7, 20, '#f0c04a');
      p.oval(7, 21, 1, 1, '#f0c04a');
    },
  },
};

export const gigProps: SpriteSet = {
  'zaldi-pin': pin, 'zaldi-crumb': crumb, 'zaldi-mood': mood, 'zaldi-packet': packet, 'zaldi-star': star, 'zaldi-coin': coin, 'zaldi-confetti': confetti,
  ...Object.fromEntries(Object.entries(STAMPS).map(([id, look]) => ['zaldi-stamp-' + id, stamp(look)])),
  ...Object.fromEntries(Object.entries(sets).map(([id, sprite]) => ['zaldi-set-' + id, sprite])),
};
