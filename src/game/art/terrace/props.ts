import { INK } from '../landmarks/kit.ts';
import type { Pix, Sprite, SpriteSet } from '../pix.ts';

/** A black tank on its own brick feet. The tap at the bottom has dripped since it was fitted. */
const tank: Sprite = {
  w: 28, h: 36, outline: true,
  draw: (p) => {
    p.rect(3, 29, 6, 6, '#a5583a');
    p.rect(18, 29, 6, 6, '#8f4a31');
    p.rect(2, 9, 23, 20, '#23262c');
    p.rect(4, 6, 19, 3, '#2c3037');
    p.rect(9, 3, 9, 3, '#3a3f47');
    p.rect(9, 3, 9, 1, '#59606b');
    p.rect(4, 7, 3, 21, '#4b525c');
    p.rect(5, 7, 1, 21, '#707985');
    for (const y of [12, 16, 20, 24]) {
      p.rect(2, y, 23, 1, '#3a3f47');
      p.rect(2, y + 1, 23, 1, '#17191e');
    }
    p.rect(22, 9, 3, 20, '#17191e');
    p.rect(7, 15, 13, 7, '#e9e2cc');
    p.text(8, 16, '500', '#2f6fb0');
    p.rect(12, 29, 3, 2, '#c9a44c');
    p.rect(14, 31, 1, 2, '#e4c878');
  },
};

function dish(turned: number): Sprite {
  return {
    w: 24, h: 26, outline: true,
    draw: (p) => {
      p.rect(11, 16, 2, 9, '#6d747b');
      p.rect(7, 24, 10, 1, '#565d63');
      p.oval(12 + turned, 10, 9 - Math.abs(turned), 8, '#b9bec0');
      p.oval(11 + turned, 9, 8 - Math.abs(turned), 7, '#dfe3e2');
      p.oval(13 + turned * 2, 11, 5, 5, '#c9cecd');
      p.line(12 + turned, 10, 17 + turned * 2, 4, '#565d63');
      p.rect(16 + turned * 2, 2, 3, 3, '#33302f');
      p.dot(17 + turned * 2, 3, '#e0604f');
      p.specks(6, 4, 12, 12, ['#a08d70'], 7, 3, 0.6);
    },
  };
}

/** From when there was one channel, and it had a clock on it. */
const aerial: Sprite = {
  w: 19, h: 46,
  draw: (p) => {
    p.rect(9, 3, 1, 43, '#5a5f66');
    p.rect(10, 3, 1, 43, '#33363b');
    [[15, 4], [13, 9], [17, 14], [9, 19]].forEach(([w, y]) => p.rect(9 - (w >> 1), y, w, 1, '#8b9299'));
    p.line(2, 14, 9, 28, '#4a4e54');
  },
};

/** Rope cot: bare, with his bedding on it, and with him in the bedding. */
const charpai: Sprite = {
  w: 50, h: 27, frames: 3, outline: true,
  draw: (p, frame) => {
    for (const [x, y] of [[2, 20], [43, 20]]) p.box(x, y, 4, 6, '#7a4a2b', '#a26a42', '#4c2b19');
    p.rect(2, 3, 45, 18, '#d8c295');
    for (let y = 4; y < 20; y++) for (let x = 4; x < 45; x++) {
      const weave = (x + y * 2) % 6 < 2 ? '#b89a67' : (x - y * 2 + 60) % 6 < 2 ? '#efe0b8' : '#d8c295';
      p.dot(x, y, weave);
    }
    p.rect(2, 2, 45, 2, '#a26a42');
    p.rect(2, 2, 45, 1, '#c98d5c');
    p.rect(2, 19, 45, 3, '#7a4a2b');
    p.rect(2, 19, 45, 1, '#a26a42');
    p.rect(2, 2, 2, 19, '#94603a');
    p.rect(45, 2, 2, 19, '#6d4126');
    for (const x of [2, 43]) p.box(x, 1, 4, 4, '#94603a', '#c98d5c', '#4c2b19');
    if (!frame) return;
    p.box(4, 3, 40, 16, '#c9d5dd', '#f1f5f5', '#8fa0ad');
    for (let x = 12; x < 44; x += 6) p.rect(x, 4, 2, 14, '#b4552f', 0.85);
    p.box(5, 5, 9, 11, '#f4ecd8', '#ffffff', '#bdb29a');
    if (frame === 2) sleeper(p);
  },
};

function sleeper(p: Pix): void {
  p.oval(9, 10, 3, 3, '#211b1a');
  p.rect(9, 8, 4, 5, '#b97f56');
  p.box(14, 5, 29, 12, '#dfe8ec', '#ffffff', '#9fb0bc');
  for (let x = 17; x < 43; x += 6) p.rect(x, 6, 2, 10, '#c76a44', 0.85);
  p.oval(39, 11, 3, 4, '#f1f5f5');
}

const chair: Sprite = {
  w: 17, h: 21, outline: true,
  draw: (p) => {
    p.rect(3, 1, 11, 10, '#c43b32');
    p.rect(3, 1, 11, 1, '#e97264');
    for (const x of [5, 8, 11]) p.rect(x, 3, 1, 6, '#8d231f');
    p.rect(2, 11, 13, 3, '#d2483d');
    p.rect(2, 11, 13, 1, '#f08a7a');
    p.rect(1, 7, 2, 5, '#a52d27');
    p.rect(14, 7, 2, 5, '#8d231f');
    for (const x of [3, 12]) p.rect(x, 14, 2, 6, '#8d231f');
  },
};

/** Lids tied down with cloth, a season of mangoes inside. */
const jars: Sprite = {
  w: 32, h: 19, outline: true,
  draw: (p) => {
    p.rect(1, 14, 30, 4, '#c7b48e');
    p.rect(1, 14, 30, 1, '#e6d8b4');
    for (const [x, cloth, inside] of [[3, '#d8434a', '#b9722a'], [12, '#f1e6cc', '#8f9a2c'], [21, '#3f8f9a', '#a8431f']] as const) {
      p.rect(x, 5, 8, 11, '#cfdcd2');
      p.rect(x + 1, 7, 6, 8, inside);
      p.specks(x + 1, 7, 6, 8, ['#5f3a14', '#e0a23a'], 9, x);
      p.rect(x + 1, 5, 1, 10, '#f3fbf4');
      p.rect(x - 1, 2, 10, 3, cloth);
      p.rect(x, 1, 8, 1, cloth);
      p.rect(x, 5, 8, 1, '#6b4a2c');
    }
  },
};

/** Where the kites live: a tin trunk, a spool on top, two kites leaning on it. */
const kiteBox: Sprite = {
  w: 40, h: 31, outline: true,
  draw: (p) => {
    diamond(p, 11, 11, 10, '#ff4d7e', '#ffd23f');
    diamond(p, 22, 9, 9, '#1fa9a0', '#f7f1dc');
    p.box(3, 16, 34, 14, '#4d6f8e', '#87a9c4', '#2c4258');
    p.rect(3, 20, 34, 1, '#2c4258');
    for (const x of [8, 28]) p.rect(x, 16, 3, 14, '#3d5a74');
    p.rect(18, 19, 4, 4, '#d8b35e');
    p.rect(27, 12, 9, 4, '#e8508a');
    p.rect(27, 12, 9, 1, '#ff9cc0');
    p.rect(25, 11, 2, 6, '#7a4a2b');
    p.rect(36, 11, 2, 6, '#7a4a2b');
  },
};

function diamond(p: Pix, cx: number, cy: number, r: number, top: string, bottom: string): void {
  for (let y = -r; y <= r; y++) {
    const half = r - Math.abs(y);
    p.rect(cx - half, cy + y, half * 2 + 1, 1, y < 0 ? top : bottom);
  }
  p.line(cx, cy - r, cx, cy + r, '#6b4327');
}

/** Wet things waiting for the line, or for somebody to feel guilty. */
const bucket: Sprite = {
  w: 16, h: 16, frames: 2, outline: true,
  draw: (p, frame) => {
    p.rect(2, 6, 12, 9, '#2f7fc0');
    p.rect(2, 6, 2, 9, '#6db4e6');
    p.rect(12, 6, 2, 9, '#1c5588');
    p.rect(2, 5, 12, 1, '#8fcaf0');
    p.rect(3, 6, 10, 1, '#1c5588');
    if (!frame) return;
    p.rect(3, 3, 5, 4, '#6f97b5');
    p.rect(7, 2, 5, 5, '#d09a3a');
    p.rect(5, 4, 4, 3, '#e8e6df');
    p.rect(11, 6, 2, 5, '#d09a3a');
  },
};

const can: Sprite = {
  w: 19, h: 15, outline: true,
  draw: (p) => {
    p.rect(3, 5, 10, 9, '#4f9a4a');
    p.rect(3, 5, 2, 9, '#86c97a');
    p.rect(11, 5, 2, 9, '#2f6a33');
    p.line(12, 11, 16, 4, '#3d8040');
    p.rect(15, 2, 3, 3, '#86c97a');
    p.rect(5, 2, 6, 1, '#2f6a33');
    p.rect(4, 3, 1, 2, '#2f6a33');
    p.rect(11, 3, 1, 2, '#2f6a33');
  },
};

const pole: Sprite = {
  w: 9, h: 40,
  draw: (p) => {
    p.rect(3, 2, 3, 37, '#6a7077');
    p.rect(3, 2, 1, 37, '#9aa1a8');
    p.rect(5, 2, 1, 37, '#43484e');
    p.rect(1, 3, 7, 2, '#6a7077');
    p.rect(1, 3, 7, 1, '#9aa1a8');
    p.rect(2, 37, 5, 3, '#8d8272');
  },
};

/** Everything a landlady cannot throw away. */
const junk: Sprite = {
  w: 44, h: 34, outline: true,
  draw: (p) => {
    p.box(2, 10, 24, 23, '#a7b0ad', '#d3dad6', '#6f7a78');
    for (let y = 14; y < 29; y += 3) p.rect(5, y, 18, 1, '#6f7a78');
    p.rect(5, 12, 18, 1, '#8a4b2c', 0.8);
    p.specks(3, 11, 22, 21, ['#8a4b2c', '#9c6238'], 34, 5, 0.75);
    for (let i = 0; i < 5; i++) p.line(30 + i * 2, 33, 33 + i * 2, 2 + i, i % 2 ? '#c9a45c' : '#9a7436');
    p.rect(29, 18, 13, 1, '#6b4a2c');
    p.box(27, 26, 15, 7, '#a5583a', '#c97a55', '#733a25');
    p.rect(34, 26, 1, 7, '#733a25');
    p.rect(27, 29, 15, 1, '#733a25');
  },
};

/** Asleep, breathing, and awake because of you. */
const cat: Sprite = {
  w: 20, h: 13, frames: 3, outline: true,
  draw: (p, frame) => {
    const up = frame === 1 ? 1 : 0;
    p.oval(9, 8 - (up ? 1 : 0), 7, 3 + up, '#e8a04c');
    p.rect(3, 9, 13, 2, '#e8a04c');
    for (const x of [6, 9, 12]) p.rect(x, 5 - up, 1, 3, '#b86a24');
    p.rect(12, 9, 5, 2, '#b86a24');
    const head = frame === 2 ? 2 : 6;
    p.rect(1, head, 6, 5, '#f0b362');
    p.dot(1, head - 1, '#b86a24');
    p.dot(6, head - 1, '#b86a24');
    if (frame === 2) for (const x of [2, 5]) p.dot(x, head + 2, '#2f4a2a');
    else p.rect(2, head + 2, 4, 1, '#a35f22');
    p.dot(4, head + 3, '#d3656c');
  },
};

/** On the parapet: standing, pecking, looking at you, and two wing beats. */
const pigeonBird: Sprite = {
  w: 13, h: 12, frames: 5, outline: true,
  draw: (p, frame) => {
    if (frame > 2) {
      p.rect(3, 5, 7, 3, '#8d97a8');
      p.rect(9, 4, 2, 2, '#4f7f78');
      p.dot(11, 5, '#e0a04a');
      const lift = frame === 3 ? -4 : 2;
      p.line(5, 6, 3, 6 + lift, '#c4ccd6');
      p.line(6, 6, 5, 6 + lift, '#aab3c0');
      return;
    }
    p.oval(5, 7, 3, 2, '#8d97a8');
    p.rect(1, 7, 3, 2, '#5a6272');
    p.rect(3, 6, 4, 1, '#c4ccd6');
    p.rect(4, 8, 4, 1, '#5a6272');
    const [hx, hy] = [[8, 3], [10, 8], [7, 3]][frame];
    p.rect(7, 5, 2, 3, '#4f7f78');
    p.rect(hx, hy, 2, 3, '#6b7486');
    p.dot(frame === 2 ? hx - 1 : hx + 2, hy + 1, '#e0a04a');
    p.dot(hx + 1, hy, '#f0e4c0');
    p.rect(5, 10, 1, 1, '#c8674a');
    p.rect(7, 10, 1, 1, '#c8674a');
  },
};

/** A shoebox with holes in the lid. Somebody inside is getting better. */
const shoebox: Sprite = {
  w: 20, h: 14, frames: 2, outline: true,
  draw: (p, frame) => {
    p.box(2, 5, 16, 8, '#c98a4a', '#e8b67c', '#8a5626');
    p.rect(2, 4, 16, 2, '#e8b67c');
    for (const x of [5, 9, 13]) p.dot(x, 8, '#5a3516');
    p.rect(4, 3, 12, 2, '#efe6cf');
    if (!frame) return;
    p.oval(10, 3, 3, 1, '#8d97a8');
    p.rect(12, 1, 2, 2, '#6b7486');
    p.dot(14, 2, '#e0a04a');
  },
};

/** A bicycle that is mostly kites. The old man pushes it from Lal Kuan every afternoon. */
const kiteCycle: Sprite = {
  w: 50, h: 44, outline: true,
  draw: (p) => {
    for (const x of [10, 38]) {
      p.oval(x, 34, 8, 8, '#33363b');
      p.oval(x, 34, 6, 6, '#a7aeb4');
      p.oval(x, 34, 5, 5, '#d9d4c6');
      p.line(x - 5, 34, x + 5, 34, '#8b9299');
      p.line(x, 29, x, 39, '#8b9299');
    }
    p.line(10, 34, 20, 22, '#2f6a4a');
    p.line(20, 22, 34, 22, '#2f6a4a');
    p.line(34, 22, 38, 34, '#2f6a4a');
    p.line(20, 22, 24, 34, '#2f6a4a');
    p.line(24, 34, 34, 22, '#2f6a4a');
    p.rect(17, 19, 6, 2, '#3a2a20');
    p.rect(33, 17, 6, 2, '#6d747b');
    fan(p);
    for (const [x, color] of [[12, '#ff5d8f'], [19, '#efe6cf'], [26, '#3f8fd0']] as const) {
      p.rect(x, 24, 5, 5, color);
      p.rect(x - 1, 23, 7, 1, '#7a4a2b');
      p.rect(x - 1, 29, 7, 1, '#7a4a2b');
    }
  },
};

/** Kites tied to the frame like a peacock that has made a decision. */
function fan(p: Pix): void {
  const colors = [['#7a4bd0', '#fff3d0'], ['#e2382f', '#ffd23f'], ['#1fa9a0', '#f7f1dc'], ['#ff9a1f', '#2a1a14'], ['#ff4d7e', '#ffd23f']];
  colors.forEach(([top, bottom], i) => diamond(p, 8 + i * 8, 13 - Math.round(Math.sin((i + 0.5) / 5 * Math.PI) * 5), 7, top, bottom));
}

export const terraceProps = {
  'kite-cycle': kiteCycle,
  tank, aerial, charpai, chair, jars, bucket, can, pole, junk, cat, shoebox,
  'dish-0': dish(-2), 'dish-1': dish(0), 'dish-2': dish(2),
  'kite-box': kiteBox, 'roof-pigeon': pigeonBird,
} as const satisfies SpriteSet;

// --- Washing ---

/** How far a cloth has swung, in the wind it is drawn for. */
export const SWINGS = 6;
const GALES = 3;

interface Cloth { w: number; h: number; color: string; light: string; dark: string; cut: (x: number, y: number) => boolean; trim?: (x: number, y: number) => string | null }

const all = (): boolean => true;
const legs = (w: number) => (x: number, y: number): boolean => y < 5 || x < w / 2 - 1 || x >= w / 2 + 1;
const sleeves = (w: number) => (x: number, y: number): boolean => y < 5 || (x >= 3 && x < w - 3);

/** Hung from the top edge. The first four are his. */
const CLOTHES = {
  shirt: { w: 15, h: 15, color: '#6f97b5', light: '#9cc0d8', dark: '#4a6d88', cut: sleeves(15), trim: (x, y) => x === 7 && y > 1 ? '#dce8ee' : null },
  jeans: { w: 11, h: 19, color: '#3f5478', light: '#6079a0', dark: '#28374f', cut: legs(11), trim: (_x, y) => y === 1 ? '#c99a4a' : null },
  kurta: { w: 15, h: 21, color: '#d09a3a', light: '#eec06a', dark: '#9a6c1f', cut: sleeves(15), trim: (x, y) => x === 7 && y < 9 ? '#fff0c4' : null },
  towel: { w: 13, h: 17, color: '#e8e0c8', light: '#fffaf0', dark: '#b8ad90', cut: all, trim: (_x, y) => y > 11 && y < 15 && y !== 13 ? '#c9483f' : null },
  sheet: { w: 38, h: 23, color: '#c9dbe8', light: '#f0f8fc', dark: '#90a9bb', cut: all, trim: (x, y) => (x % 9 === 4 && y % 7 === 3 ? '#d86a8a' : y > 19 ? '#7fa3bd' : null) },
  saree: { w: 44, h: 26, color: '#c22f5a', light: '#ee6a8e', dark: '#871a3c', cut: all, trim: (x, y) => (y > 21 || y < 1 ? '#f2c14e' : x % 7 === 3 && y % 6 === 3 ? '#f7d98a' : null) },
  dupatta: { w: 26, h: 21, color: '#2f9c86', light: '#6fd0b8', dark: '#1a6858', cut: all, trim: (x, y) => (y > 17 ? '#f4e6b0' : (x + y) % 8 === 0 ? '#bfeedd' : null) },
  vest: { w: 11, h: 14, color: '#f1eee2', light: '#ffffff', dark: '#bdb8a6', cut: (x, y) => y > 3 || (x > 1 && x < 4) || (x > 6 && x < 9) },
} as const satisfies Record<string, Cloth>;

export type ClothId = keyof typeof CLOTHES;
const EDGE = 9;

/** A cloth that swings from the rope: six pictures of a swing, for calm, breezy and wild days. */
export function clothSheet(id: ClothId): Sprite {
  const { w, h, color, light, dark, cut, trim }: Cloth = CLOTHES[id];
  return {
    w: w + EDGE * 2, h: h + 4, frames: SWINGS * GALES, outline: true,
    draw: (p, frame) => {
      const gale = Math.floor(frame / SWINGS);
      const phase = (frame % SWINGS) / SWINGS * Math.PI * 2;
      for (let y = 0; y < h; y++) {
        const down = y / h;
        const push = [0.4, 2.4, 6][gale] * down ** 1.3 + Math.sin(phase - down * 2.6) * [0.7, 1.6, 2.4][gale] * down;
        const lift = gale === 2 ? down * down * 4 : 0;
        for (let x = 0; x < w; x++) {
          if (!cut(x, y)) continue;
          const fold = Math.sin(x * 0.75 + phase + down * 2) + (x / w - 0.35) * -1.1;
          const base = trim?.(x, y) ?? (fold > 0.75 ? light : fold < -0.75 ? dark : color);
          p.dot(EDGE + x + push, 1 + y - lift, base);
        }
      }
      for (const x of [2, w - 3]) p.rect(EDGE + x, 0, 1, 2, '#f0d060');
    },
  };
}

// --- Plants in paint tins ---

export const PLANTS = ['marigold', 'mint', 'chilli', 'rose', 'tomato'] as const;
export type PlantId = typeof PLANTS[number];
/** Dry sticks, a shoot, leaves, and in full glory. */
const STAGES_OF_LIFE = 4;

const TINS = ['#d8434a', '#e9e2cc', '#2f7fc0', '#f0b429', '#3f8f6a'];
const CROWNS: Record<PlantId, (p: Pix, stage: number) => void> = {
  marigold: (p, stage) => bush(p, stage, '#4f8a3a', [['#ff9a1f', '#ffc64a']]),
  mint: (p, stage) => bush(p, stage, '#3f9a4c', []),
  chilli: (p, stage) => bush(p, stage, '#4a8a45', [['#d6262c', '#ff6a5a']]),
  rose: (p, stage) => bush(p, stage, '#3d7a42', [['#e2447a', '#ff9ab8']]),
  tomato: (p, stage) => bush(p, stage, '#5a8f3a', [['#e0452f', '#ff8a6a']]),
};

function bush(p: Pix, stage: number, leaf: string, fruit: readonly (readonly [string, string])[]): void {
  if (stage === 0) {
    p.line(8, 17, 6, 11, '#8a6a40');
    p.line(8, 17, 10, 12, '#a07c4c');
    p.dot(5, 11, '#b09058');
    return;
  }
  const size = [0, 3, 5, 6][stage];
  p.rect(8, 17 - size, 1, size, '#5a6a34');
  p.oval(8, 15 - size, size, size - 1, leaf);
  p.specks(8 - size, 16 - size * 2, size * 2, size * 2 - 2, ['#8fc060', '#2f5a2c', '#6fae4e'], size * 5, size);
  if (stage < 3) return;
  for (const [color, light] of fruit) {
    for (const [x, y] of [[4, 8], [8, 5], [12, 8], [6, 12], [11, 12]]) {
      p.rect(x, y, 2, 2, color);
      p.dot(x, y, light);
    }
  }
}

export function plantSprite(id: PlantId): Sprite {
  const tin = TINS[PLANTS.indexOf(id)];
  return {
    w: 18, h: 28, frames: STAGES_OF_LIFE, outline: true,
    draw: (p, frame) => {
      p.rect(4, 17, 10, 10, tin);
      p.rect(4, 17, 2, 10, '#ffffff', 0.35);
      p.rect(12, 17, 2, 10, INK, 0.3);
      p.rect(3, 16, 12, 2, '#b8bcbc');
      p.rect(4, 17, 10, 1, frame ? '#4a3020' : '#8a6a48');
      p.rect(6, 21, 6, 3, '#ffffff', 0.55);
      p.specks(4, 18, 10, 9, ['#8a4b2c'], 4, frame + 2, 0.8);
      CROWNS[id](p, frame);
    },
  };
}
