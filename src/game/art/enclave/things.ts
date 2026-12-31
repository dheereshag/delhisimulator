import type { Pix, Sprite, SpriteSet } from '../pix.ts';
import { label, leaves } from '../landmarks/kit.ts';
import { topiary, type Topiary } from './greens.ts';

const STONE = { base: '#ddd3c0', light: '#f7f0e0', dark: '#a89b84' } as const;
const WOOD = { base: '#a8703f', light: '#cc9459', dark: '#6d4526' } as const;

/** One of the two posts that hold up nothing but the name. */
const pillar: Sprite = {
  w: 22, h: 66, outline: true,
  draw: p => {
    p.box(3, 12, 16, 53, '#e9dfc9', '#fffaf0', '#a89b84');
    for (let y = 20; y < 60; y += 9) p.rect(3, y, 16, 1, '#c9bca2');
    p.rect(16, 13, 3, 51, '#c4b79d');
    p.box(1, 8, 20, 5, '#f4ecd9', '#ffffff', '#b0a38b');
    p.box(1, 60, 20, 5, '#d6cab2', '#efe6d2', '#978a74');
    p.oval(11, 4, 4, 3, '#ffe6ae');
    p.rect(8, 2, 3, 2, '#fffbe8');
    for (const [x, y, c] of [[9, 30, '#d9637f'], [12, 28, '#f2a4c4'], [11, 33, '#d9637f'], [8, 34, '#f2a4c4']] as const) p.rect(x, y, 3, 3, c);
    p.rect(11, 36, 1, 9, '#3f7a48');
  },
};

/** A small house for one chair, one register and one opinion. */
const cabin: Sprite = {
  w: 44, h: 56, outline: true,
  draw: p => {
    p.box(4, 16, 36, 39, '#e9dfc9', '#fffaf0', '#a89b84');
    p.rect(36, 17, 4, 37, '#c4b79d');
    for (let i = 0; i < 9; i++) p.rect(1 + i * 1.6, 15 - i, 42 - i * 3.2, 1, i % 3 ? '#4f7f68' : '#7fae92');
    p.rect(1, 16, 42, 2, '#33584a');
    p.box(8, 23, 20, 15, '#33584a', '#4f7f68', '#26443a');
    p.rect(10, 25, 16, 11, '#2c4a54');
    p.line(20, 25, 14, 35, '#8fc0c4');
    p.rect(7, 38, 22, 3, WOOD.base);
    p.rect(7, 38, 22, 1, WOOD.light);
    p.rect(12, 36, 8, 2, '#fff6e2');
    p.rect(31, 26, 7, 28, '#33584a');
    p.rect(33, 29, 3, 8, '#8fc0c4');
    label(p, 18, 45, 'KINDLY', '#8a7448');
  },
};

/** A pole across a road that runs from left to right, so it lies towards us and then stands up. Frames go from no to yes. */
const arm = (length: number): Sprite => ({
  w: 14, h: length * 2 + 14, frames: 5,
  draw: (p, frame) => {
    const pivot = length;
    const angle = frame * Math.PI / 8;
    const reach = Math.cos(angle) * length - Math.sin(angle) * length * 0.94;
    for (let i = 0; i <= length; i++) {
      const y = pivot + reach * i / length;
      p.rect(5, y, 5, 1, '#1d1719');
      p.rect(6, y, 3, 1, Math.floor(i / 9) % 2 ? '#d2403a' : '#f7f0e0');
    }
    p.box(1, pivot - 8, 12, 17, '#33584a', '#5f9480', '#1f3a30');
    p.rect(4, pivot - 4, 6, 4, frame === 4 ? '#7fe08a' : '#ff7a5a');
  },
});
export const ARM = { gate: 74, service: 28 } as const;

/** Four frames of water that has never once been switched off. */
const fountain: Sprite = {
  w: 66, h: 58, frames: 4,
  draw: (p, frame) => {
    basin(p, 33, 45, 30, 10, frame);
    p.rect(29, 24, 8, 18, STONE.base);
    p.rect(29, 24, 2, 18, STONE.light);
    p.rect(35, 24, 2, 18, STONE.dark);
    basin(p, 33, 25, 13, 4, frame);
    p.rect(31, 13, 4, 10, STONE.base);
    p.oval(33, 13, 5, 2, STONE.light);
    for (let i = 0; i < 6; i++) {
      const t = ((i / 6) + frame / 24) % 1;
      for (const side of [-1, 1]) {
        p.rect(33 + side * t * 13, 12 - Math.sin(t * Math.PI) * 9 + t * 11, 1, 2, '#d8f4f2', 0.9);
        p.rect(33 + side * (13 + t * 9), 26 + t * t * 17, 1, 3, '#d8f4f2', 0.8);
      }
    }
    p.rect(33, 2 + frame % 2, 1, 10, '#f2ffff');
  },
};

function basin(p: Pix, x: number, y: number, rx: number, ry: number, frame: number): void {
  p.oval(x, y + 3, rx, ry, STONE.dark);
  p.oval(x, y, rx, ry, STONE.light);
  p.oval(x, y + 1, rx - 2, ry - 1, STONE.base);
  p.oval(x, y + 1, rx - 3, ry - 2, '#3f98a4');
  for (let i = 0; i < rx / 5; i++) p.rect(x - rx * 0.6 + ((i * 11 + frame * 4) % Math.max(1, rx * 1.1)), y + (i % 3) - 1, 3, 1, '#a9e0de', 0.8);
}

/** Tick, tick, tick, and round it goes. */
const sprinkler: Sprite = {
  w: 60, h: 34, frames: 6,
  draw: (p, frame) => {
    const angle = Math.PI * (0.08 + frame / 6);
    for (let i = 4; i < 28; i++) {
      const lift = Math.sin(i / 28 * Math.PI) * 11;
      for (const spread of [-0.12, 0, 0.12]) p.dot(30 - Math.cos(angle + spread) * i, 29 - lift - Math.sin(angle + spread) * i * 0.25, '#e8fbff', 0.75 - i / 50);
    }
    p.rect(28, 28, 5, 4, '#4c5560');
    p.rect(29, 27, 3, 1, '#c9d2da');
  },
};

const lamp: Sprite = {
  w: 11, h: 46, outline: true,
  draw: p => {
    p.rect(5, 12, 2, 31, '#33443e');
    p.rect(5, 12, 1, 31, '#5f7a70');
    p.rect(3, 42, 6, 3, '#26342f');
    p.rect(2, 4, 7, 8, '#ffe6ae');
    p.rect(2, 4, 2, 8, '#fff8e0');
    p.rect(1, 2, 9, 2, '#26342f');
    p.rect(4, 1, 3, 1, '#26342f');
    p.rect(3, 12, 5, 1, '#26342f');
  },
};

const bench: Sprite = {
  w: 32, h: 18, outline: true,
  draw: p => {
    for (const y of [2, 5]) p.box(2, y, 28, 2, WOOD.base, WOOD.light, WOOD.base);
    p.box(1, 9, 30, 3, WOOD.base, WOOD.light, WOOD.dark);
    for (const x of [3, 26]) p.rect(x, 3, 2, 14, '#33443e');
    p.rect(13, 3, 6, 2, '#e9c46a');
  },
};

const cafe: Sprite = {
  w: 40, h: 46, outline: true,
  draw: p => {
    p.rect(19, 12, 2, 30, '#8a745e');
    for (let i = 0; i < 9; i++) p.rect(16 - i * 1.8, 4 + i, 8 + i * 3.6, 1, i % 3 === 2 ? '#c96f4a' : '#f1ead8');
    p.rect(1, 13, 38, 2, '#c96f4a');
    p.oval(20, 32, 10, 3, STONE.light);
    p.rect(11, 34, 19, 1, STONE.dark);
    p.rect(14, 28, 4, 3, '#ffffff');
    p.oval(24, 31, 3, 1, '#ffffff');
    p.rect(23, 29, 3, 2, '#c98a4a');
    for (const x of [3, 31]) {
      p.box(x, 32, 7, 3, '#5b7460', '#8fae92', '#3f5a48');
      for (const leg of [x, x + 6]) p.rect(leg, 35, 1, 8, '#3f5a48');
      p.rect(x === 3 ? 2 : 37, 24, 1, 10, '#3f5a48');
    }
    p.rect(15, 42, 10, 2, STONE.dark);
  },
};

/** A tree that has been given its own surveyor. */
const shade: Sprite = {
  w: 58, h: 66, outline: true,
  draw: p => {
    p.rect(26, 40, 6, 23, '#7a5a40');
    p.rect(26, 40, 2, 23, '#a07a58');
    p.rect(23, 61, 12, 3, '#5a4030');
    leaves(p, 29, 26, 27, 21, ['#1f4a38', '#2f6a48', '#4f9058', '#8cc070'], 4);
  },
};

/** Flowers and nothing else, for two weeks, which is why it was chosen. */
const blossom: Sprite = {
  w: 48, h: 58, outline: true,
  draw: p => {
    p.rect(21, 34, 5, 21, '#6a5248');
    p.rect(21, 34, 2, 21, '#937666');
    leaves(p, 24, 22, 22, 18, ['#8f4a78', '#b9689a', '#e094bc', '#ffd2e4'], 9);
  },
};

const potted = (kind: Topiary): Sprite => ({ w: 32, h: 34, outline: true, draw: p => topiary(p, kind, 15, 32) });

/** Where keys are kept that he is allowed to hold for forty metres. */
const valet: Sprite = {
  w: 20, h: 30, outline: true,
  draw: p => {
    p.box(2, 8, 16, 21, '#6d2741', '#a8506a', '#451a2a');
    p.box(1, 5, 18, 4, WOOD.base, WOOD.light, WOOD.dark);
    for (const [x, y] of [[4, 12], [9, 12], [14, 12], [4, 19], [14, 19]]) {
      p.rect(x, y, 2, 1, '#e9c46a');
      p.rect(x, y + 1, 1, 3, '#c9ced4');
    }
    label(p, 10, 23, 'KEYS', '#e9c46a');
  },
};

/** The staff entrance: a hatch, a register, and nowhere to sit. */
const hatch: Sprite = {
  w: 40, h: 46, outline: true,
  draw: p => {
    p.box(2, 10, 36, 35, '#b8b0a2', '#d9d2c4', '#857d70');
    p.rect(0, 6, 40, 5, '#7d7568');
    p.rect(0, 6, 40, 1, '#a39a8c');
    p.rect(7, 17, 20, 12, '#2c3a40');
    p.rect(5, 29, 24, 3, '#8d8477');
    p.rect(30, 16, 7, 10, '#fff6e2');
    for (let y = 18; y < 25; y += 2) p.rect(31, y, 5, 1, '#a8563f');
    label(p, 20, 36, 'STAFF', '#4a453e');
  },
};

/** What the hatch had been missing for nineteen years. */
const comforts: Sprite = {
  w: 46, h: 34, outline: true,
  draw: p => {
    for (let i = 0; i < 6; i++) p.rect(3 + i, 5 - i + 3, 40 - i * 2, 1, i % 2 ? '#e9795a' : '#f6efdf');
    for (const x of [3, 41]) p.rect(x, 9, 2, 23, '#8a745e');
    p.box(8, 22, 20, 3, WOOD.base, WOOD.light, WOOD.dark);
    p.rect(8, 15, 20, 2, WOOD.base);
    for (const x of [9, 25]) p.rect(x, 15, 2, 17, WOOD.dark);
    p.box(31, 17, 8, 15, '#dfe9ec', '#ffffff', '#9fb0b6');
    p.oval(35, 13, 3, 4, '#7fc4dc');
    p.rect(34, 22, 2, 2, '#4a8fb0');
  },
};

/** Six jackets on their way to the wrong price. */
const rail: Sprite = {
  w: 34, h: 32, outline: true,
  draw: p => {
    p.rect(2, 4, 30, 2, '#aebccb');
    for (const x of [2, 30]) p.rect(x, 4, 2, 26, '#7d8a99');
    for (const [i, color] of ['#26304a', '#8f2547', '#efe6d2', '#33584a', '#26242a', '#b9a78a'].entries()) {
      p.rect(5 + i * 4, 7, 4, 15, color);
      p.rect(5 + i * 4, 7, 1, 15, '#ffffff', 0.35);
    }
    for (const x of [2, 29]) p.oval(x + 1, 30, 1, 1, '#26242a');
  },
};

const flag: Sprite = {
  w: 14, h: 32, frames: 2,
  draw: (p, frame) => {
    p.rect(2, 2, 1, 28, '#f6efdf');
    for (let i = 0; i < 7; i++) p.rect(3, 3 + i, 9 - Math.abs(i - 3) * 2 - Number(frame && i > 3), 1, '#d8402f');
    p.oval(2, 30, 2, 1, '#26342f');
  },
};

const fence: Sprite = {
  w: 34, h: 17, outline: true,
  draw: p => {
    for (const y of [4, 9]) p.box(0, y, 34, 2, '#f7f3ea', '#ffffff', '#c4bcab');
    for (const x of [2, 29]) p.box(x, 1, 3, 15, '#f7f3ea', '#ffffff', '#c4bcab');
  },
};

const stable: Sprite = {
  w: 64, h: 62, outline: true,
  draw: p => {
    for (let i = 0; i < 16; i++) p.rect(16 - i, 2 + i, 32 + i * 2, 1, i % 4 === 3 ? '#26443a' : '#4f7f68');
    p.box(4, 18, 56, 43, '#a8563f', '#c87558', '#7a3a2c');
    for (let y = 22; y < 60; y += 5) p.rect(4, y, 56, 1, '#8a4433');
    p.rect(19, 27, 26, 34, '#2e2320');
    p.rect(19, 44, 26, 17, '#f7f3ea');
    p.line(19, 44, 44, 60, '#a89b84');
    p.line(44, 44, 19, 60, '#a89b84');
    p.rect(17, 25, 30, 2, '#f7f3ea');
    p.oval(32, 12, 3, 2, '#f7f3ea');
  },
};

export const orchidPot = (petal: string, tip: string): Sprite => ({
  w: 16, h: 26, outline: true,
  draw: p => {
    p.box(4, 18, 8, 7, '#d98a5a', '#f0b080', '#9a5a38');
    for (const x of [2, 9]) p.oval(x + 2, 17, 3, 1, '#3f7a48');
    for (let i = 0; i < 12; i++) p.dot(7 + Math.round(Math.sin(i / 5) * 2), 17 - i, '#5f9657');
    for (const [x, y] of [[9, 4], [5, 7], [10, 10]] as const) {
      p.oval(x, y, 2, 2, petal);
      p.dot(x, y + 1, tip);
      p.dot(x - 1, y - 1, '#ffffff', 0.7);
    }
  },
});

/** Over the head of whoever has something to say. */
const mark: Sprite = {
  w: 13, h: 12, frames: 2, outline: true,
  draw: (p, frame) => {
    p.box(1, 1 - Number(frame === 1) + 1, 11, 7, '#fff6e2', '#ffffff', '#e4d3b0');
    p.rect(5, 9 - Number(frame === 1), 3, 1, '#fff6e2');
    for (const x of [3, 6, 9]) p.rect(x, 5 - Number(frame === 1), 1, 1, '#c8447f');
  },
};

const parcel: Sprite = {
  w: 12, h: 11, outline: true,
  draw: p => {
    p.box(1, 2, 10, 8, '#c98a4a', '#e8b06a', '#8f5a2a');
    p.rect(5, 2, 2, 8, '#f6efdf');
    p.rect(8, 6, 2, 2, '#ffffff');
  },
};

/** CUT BY QADIR, in a window that never had anything in it. */
const nametag: Sprite = {
  w: 18, h: 10, outline: true,
  draw: p => {
    p.box(1, 2, 16, 7, '#fff6e2', '#ffffff', '#d9c49a');
    p.rect(3, 4, 11, 1, '#8f2547');
    p.rect(4, 6, 9, 1, '#8f2547');
  },
};

export const things: SpriteSet = {
  mark, parcel, nametag,
  pillar, cabin, 'arm-gate': arm(ARM.gate), 'arm-service': arm(ARM.service), fountain, sprinkler, lamp, bench, cafe, shade, blossom, valet, hatch, comforts, rail, flag, fence, stable,
  'topiary-ball': potted('ball'), 'topiary-cone': potted('cone'), 'topiary-spiral': potted('spiral'), 'topiary-dog': potted('dog'),
  'orchid-pink': orchidPot('#e26aa8', '#7a2f52'), 'orchid-white': orchidPot('#ffffff', '#e9c46a'), 'orchid-violet': orchidPot('#a78fd0', '#5a3a8a'),
};
