import { mix } from '../figure/solid.ts';
import { INK, label } from '../landmarks/kit.ts';
import { Pix, type Sprite, type SpriteSet } from '../pix.ts';
import type { Extra, GlassId } from '../../minigames/rush/orders.ts';

export const CHAI = '#c4833f';
const CHAI_DARK = '#96592a';
const FROTH = '#eccb96';
const STEEL = { base: '#a9b3ba', light: '#e4eaee', dark: '#69757f', deep: '#454e59' };

/** An upright round vessel in steel, light on the left. */
function drum(p: Pix, x: number, y: number, w: number, h: number, color = STEEL.base, light = STEEL.light, dark = STEEL.dark): void {
  for (let i = 0; i < w; i++) {
    const t = (i + 0.5) / w;
    const tone = t < 0.1 ? mix(color, dark, 0.5) : t < 0.2 ? color : t < 0.32 ? light : t < 0.62 ? color : t < 0.86 ? mix(color, dark, 0.45) : dark;
    p.rect(x + i, y, 1, h, tone);
  }
}

// --- Glasses ---

/** Steps of tea a glass is drawn at. */
export const LEVELS = 20;
interface Glass { w: number; h: number; top: number; foot: number; clay?: boolean; line: number }
const SHAPES: Record<GlassId, Glass> = {
  half: { w: 18, h: 26, top: 16, foot: 12, line: 0.52 },
  full: { w: 20, h: 32, top: 18, foot: 14, line: 0.8 },
  clay: { w: 22, h: 28, top: 20, foot: 12, clay: true, line: 0.7 },
};

const halfWidth = ({ top, foot, h }: Glass, y: number): number => Math.round((top + (foot - top) * (y / h)) / 2);

function clayRow(p: Pix, glass: Glass, y: number, wet: boolean): void {
  const half = halfWidth(glass, y);
  const base = wet ? '#8f4c2e' : '#c97a4e';
  p.rect(glass.w / 2 - half, y, half * 2, 1, base);
  p.rect(glass.w / 2 - half + 1, y, 3, 1, wet ? '#a86242' : '#e6a478');
  p.rect(glass.w / 2 + half - 4, y, 4, 1, wet ? '#6d3823' : '#a05a38');
}

function glassRow(p: Pix, glass: Glass, y: number, level: number): void {
  const half = halfWidth(glass, y);
  const left = glass.w / 2 - half;
  const base = glass.h - 4;
  const deep = base - y;
  const inside = y < base;
  p.rect(left, y, half * 2, 1, inside ? '#c9dde0' : '#9fb8bd', 0.82);
  if (inside && deep <= level) {
    p.rect(left + 1, y, half * 2 - 2, 1, deep > level - 2 ? FROTH : CHAI);
    if (deep <= level - 2) p.rect(left + half * 2 - 5, y, 4, 1, CHAI_DARK, 0.7);
  }
  p.dot(left, y, '#f4fbfc');
  p.dot(left + half * 2 - 1, y, '#7f9aa3');
  p.rect(left + 2, y, 2, 1, '#ffffff', 0.5);
}

/** The line to pour to, in the red everybody uses for lines. */
function paintLine(p: Pix, glass: Glass): void {
  const y = Math.round(glass.h - 4 - glass.line * (glass.h - 6));
  const half = halfWidth(glass, y);
  p.rect(glass.w / 2 - half, y, half * 2, 1, '#e23b2e');
  for (const x of [glass.w / 2 - half - 1, glass.w / 2 + half - 1]) p.rect(x, y - 1, 2, 3, '#e23b2e');
}

function glassSprite(glass: Glass): Sprite {
  return {
    w: glass.w, h: glass.h, frames: LEVELS + 1, outline: true,
    draw: (p, frame) => {
      const level = frame / LEVELS * (glass.h - 6);
      for (let y = 1; y < glass.h - 1; y++) {
        if (glass.clay) clayRow(p, glass, y, glass.h - 4 - y <= level);
        else glassRow(p, glass, y, level);
      }
      if (glass.clay) {
        p.oval(glass.w / 2 - 0.5, 2, glass.top / 2 - 1, 1, frame > LEVELS * 0.6 ? FROTH : '#6d3823');
        p.rect(3, 12, glass.w - 7, 1, '#f0dfc0', 0.6);
      }
      paintLine(p, glass);
    },
  };
}

// --- Tins ---

function heap(p: Pix, colors: string[], base: string): void {
  p.oval(15, 6, 10, 4, base);
  p.oval(14, 4, 6, 2, colors[0]);
  p.specks(6, 3, 18, 6, colors, 34, base.length + colors.length);
}

const CONTENTS: Record<Extra, (p: Pix) => void> = {
  sugar: p => heap(p, ['#ffffff', '#fdf6ea', '#d9d2c8'], '#efe9de'),
  ginger: (p) => {
    p.oval(15, 6, 11, 4, '#5a4a40');
    for (const [x, y] of [[9, 5], [14, 3], [19, 6]]) {
      p.oval(x, y, 3, 2, '#d8a860');
      p.oval(x + 2, y - 2, 1, 1, '#e8c488');
      p.dot(x - 1, y - 1, '#f4dcaa');
    }
  },
  spice: (p) => {
    heap(p, ['#8a4a2a', '#b3703a', '#5e3220'], '#74401f');
    for (const [x, y] of [[9, 4], [17, 3], [20, 6]]) {
      p.oval(x, y, 2, 1, '#8fae5a');
      p.dot(x - 1, y - 1, '#c8dc92');
    }
  },
  leaf: p => heap(p, ['#4a2a1e', '#2f1b16', '#6d402a'], '#3a221a'),
  bun: (p) => {
    for (const [x, y] of [[9, 6], [21, 6], [15, 2]]) {
      p.oval(x, y, 6, 4, '#b9713a');
      p.oval(x - 1, y - 1, 4, 2, '#dd9a55');
      p.rect(x - 5, y + 2, 11, 1, '#fff0b8');
      p.rect(x - 3, y - 2, 2, 1, '#f3c88a');
    }
  },
  samosa: (p) => {
    for (const [x, y] of [[8, 0], [21, 0], [14, 2]]) {
      for (let i = 0; i < 9; i++) p.rect(x - Math.floor(i * 0.7), y + i, 1 + Math.floor(i * 0.7) * 2, 1, i > 6 ? '#a8682c' : '#d99a45');
      p.line(x, y + 1, x - 4, y + 7, '#f3c87a');
    }
  },
};

const TINS: Record<Extra, readonly [color: string, light: string, dark: string]> = {
  sugar: ['#3f8f9a', '#8fd0d4', '#235866'], ginger: ['#8d8078', '#c9beb4', '#54483f'], spice: ['#c4552f', '#ef9a6a', '#7c2f1b'],
  leaf: ['#4f7a4a', '#96be80', '#2c4a2e'], bun: ['#d8b27a', '#f4dcae', '#94703f'], samosa: ['#d8b27a', '#f4dcae', '#94703f'],
};
const MARKS: Record<Extra, string> = { sugar: 'SUGAR', ginger: 'GINGER', spice: 'SPICE', leaf: 'STRONG', bun: 'BUNS', samosa: 'SAMOSA' };

function basket(p: Pix, [color, light, dark]: readonly [string, string, string]): void {
  p.rect(2, 9, 26, 20, color);
  for (let y = 9; y < 29; y += 3) for (let x = 2; x < 28; x += 6) {
    p.rect(x + (y % 2 ? 0 : 3), y, 3, 2, light);
    p.rect(x + (y % 2 ? 3 : 0), y + 2, 3, 1, dark);
  }
}

/** One tin, its painted name and the key that opens it. */
function tinSprite(extra: Extra, digit: number): Sprite {
  const tones = TINS[extra];
  return {
    w: 30, h: 46, outline: true,
    draw: (p) => {
      if (extra === 'bun' || extra === 'samosa') basket(p, tones);
      else {
        drum(p, 3, 7, 24, 23, ...tones);
        p.oval(15, 7, 11, 3, tones[2]);
      }
      CONTENTS[extra](p);
      if (extra !== 'bun' && extra !== 'samosa') p.rect(4, 10, 22, 1, tones[1]);
      p.rect(1, 18, 28, 9, '#fdf3dc');
      p.rect(1, 26, 28, 1, '#cdb98e');
      label(p, 15.5, 20, MARKS[extra], '#3a2420');
      p.rect(9, 32, 12, 12, '#2f2a33');
      p.rect(9, 32, 12, 1, '#5e5664');
      p.rect(9, 43, 12, 1, '#17131a');
      big(p, 12, 34, String(digit), '#ffd98a');
    },
  };
}

/** The small font at twice the size. */
export function big(p: Pix, x: number, y: number, text: string, color: string): void {
  const small = new Pix(text.length * 4, 5);
  small.text(0, 0, text, color);
  for (let i = 0; i < small.w * small.h; i++) if (small.data[i * 4 + 3]) p.rect(x + (i % small.w) * 2, y + Math.floor(i / small.w) * 2, 2, 2, color);
}

export const tins = Object.fromEntries((['sugar', 'ginger', 'spice', 'leaf', 'bun', 'samosa'] as const).map((id, i) => [id, tinSprite(id, i + 1)])) as Record<Extra, Sprite>;

// --- Fire, pan and kettle ---

const PAN = { w: 92, h: 58 } as const;
/** Heights the foam is drawn at: 0 is quiet, the last one is over the rim. */
export const FOAMS = 9;

function pan(p: Pix, frame: number): void {
  drum(p, 10, 17, 62, 29);
  p.rect(10, 44, 62, 2, STEEL.deep);
  p.rect(12, 46, 58, 2, '#2a2024');
  p.rect(71, 20, 20, 4, '#3a2a26');
  p.rect(71, 20, 20, 1, '#6d5046');
  p.oval(41, 16, 31, 8, STEEL.light);
  p.oval(41, 16, 29, 7, STEEL.deep);
  const rise = frame / (FOAMS - 1);
  p.oval(41, 18 - Math.round(rise * 4), 28, 6, CHAI);
  if (frame === 0) return simmer(p);
  foam(p, rise);
}

function simmer(p: Pix): void {
  p.oval(37, 17, 14, 3, '#d29a55');
  for (const [x, y] of [[22, 18], [52, 16], [47, 21], [31, 21]]) p.rect(x, y, 2, 1, FROTH);
}

function foam(p: Pix, rise: number): void {
  const top = 17 - Math.round(rise * 13);
  p.oval(41, top + 5, 28 + Math.round(rise * 2), 6, '#c99a5c');
  for (let y = top; y < 18; y++) p.rect(12, y + 2, 58, 1, '#dcb478');
  p.oval(41, top + 2, 28 + Math.round(rise * 2), 5, FROTH);
  for (let i = 0; i < 26; i++) {
    const x = 16 + (i * 37) % 50;
    const y = top + (i * 13) % 7;
    p.oval(x, y, 1 + i % 3, 1 + i % 2, i % 3 ? '#f6e2bb' : '#ddb67a');
  }
  if (rise > 0.8) for (const [x, h] of [[14, 9], [30, 15], [55, 11], [67, 14]]) {
    p.rect(x, 18, 4, h, FROTH);
    p.oval(x + 1, 18 + h, 2, 2, '#f6e2bb');
  }
}

const stove: Sprite = {
  w: PAN.w, h: 26, frames: 3, outline: true,
  draw: (p, frame) => {
    p.rect(3, 10, 78, 14, '#3f3a45');
    p.rect(3, 10, 78, 2, '#6a6372');
    p.rect(3, 22, 78, 2, '#241f29');
    for (const x of [18, 60]) {
      p.oval(x, 18, 3, 3, '#1d1719');
      p.oval(x, 18, 2, 2, '#c43c33');
    }
    for (let i = 0; i < 9; i++) {
      const x = 17 + i * 6;
      const tall = 5 + (i * 5 + frame * 7) % 5;
      p.rect(x, 10 - tall, 3, tall, '#3f7fe0', 0.85);
      p.rect(x, 10 - tall, 2, Math.ceil(tall / 2), '#8fd0ff');
      if ((i + frame) % 3 === 0) p.rect(x, 9 - tall, 2, 2, '#ffd27a');
    }
  },
};

function kettleBody(p: Pix, tilt: number): void {
  for (let y = 0; y < 24; y++) {
    const half = Math.round(13 + Math.sin((y + 3) / 26 * Math.PI) * 5);
    const lean = Math.round((12 - y) * tilt);
    for (let i = -half; i < half; i++) {
      const t = (i + half) / (half * 2);
      p.dot(33 + i + lean, 22 + y, t < 0.12 ? STEEL.dark : t < 0.3 ? STEEL.light : t < 0.66 ? STEEL.base : t < 0.88 ? '#7f8b95' : STEEL.deep);
    }
  }
}

/** The kettle and the hand on it, upright or pouring to the left. */
const kettle: Sprite = {
  w: 62, h: 50, frames: 2, outline: true,
  draw: (p, frame) => {
    const tilt = frame ? -0.5 : 0;
    kettleBody(p, tilt);
    const [sx, sy] = frame ? [2, 30] : [6, 22];
    for (let i = 0; i <= 16; i++) p.oval(sx + i, sy + Math.round(i * (frame ? 0.25 : 0.85)), 2, 2, i < 3 ? STEEL.light : STEEL.base);
    p.rect(sx - 1, sy - 2, 3, 2, STEEL.deep);
    const lid = frame ? 26 : 33;
    p.oval(lid, 21, 11, 2, STEEL.light);
    p.oval(lid, 19, 2, 2, '#2a2024');
    for (const x of [-12, 12]) p.line(lid + x, 20, lid + x * 0.7, 9, '#4a3a34');
    p.rect(lid - 9, 7, 19, 3, '#5a4238');
    hand(p, lid + 3, 5);
  },
};

function hand(p: Pix, x: number, y: number): void {
  p.rect(x - 4, y, 13, 7, '#a87048');
  p.rect(x - 4, y, 13, 1, '#c98f68');
  for (let i = 0; i < 4; i++) p.rect(x - 4 + i * 3, y + 6, 2, 2, '#8a5636');
  for (let i = 0; i < 14; i++) p.rect(x + 8 + i, y - 2 + Math.round(i * 0.5), 1, 10, i < 4 ? '#e8e0d0' : i % 2 ? '#d96a2f' : '#c4582a');
}

const mortar: Sprite = {
  w: 30, h: 24, outline: true,
  draw: (p) => {
    p.oval(14.5, 6, 12, 4, '#8d8078');
    p.oval(14.5, 6, 9, 3, '#3f3630');
    p.oval(14, 7, 5, 1, '#d8a860');
    for (let y = 7; y < 21; y++) {
      const half = Math.round(12 - Math.abs(y - 9) * 0.35);
      p.rect(15 - half, y, half * 2, 1, '#8d8078');
      p.rect(15 - half + 1, y, 4, 1, '#b9aea4');
      p.rect(15 + half - 5, y, 5, 1, '#5e534b');
    }
  },
};
const pestle: Sprite = {
  w: 9, h: 28, outline: true,
  draw: (p) => {
    p.rect(3, 1, 3, 20, '#b98a5a');
    p.rect(3, 1, 1, 20, '#dcb488');
    p.oval(4, 22, 3, 4, '#8d8078');
    p.rect(2, 20, 2, 4, '#b9aea4');
  },
};

export const kitchen = {
  pan: { ...PAN, frames: FOAMS, outline: true, draw: pan },
  stove, kettle, mortar, pestle,
  /** Ten of these show what is left in the kettle. */
  cup: { w: 7, h: 9, frames: 3, outline: true, draw: (p, frame) => {
    p.rect(1, 1, 5, 7, frame === 0 ? '#4a4450' : '#f4fbfc');
    if (frame) p.rect(2, 2, 3, 5, frame === 2 ? '#e8912f' : CHAI);
  } },
  till: { w: 48, h: 36, frames: 2, outline: true, draw: (p, frame) => {
    drum(p, 3, 12, 42, 22, '#d2453a', '#f08a74', '#8a2620');
    p.oval(24, 12, 20, 4, '#5a1c1a');
    p.oval(24, 12, 16, 3, '#1d1719');
    if (frame) for (const [x, y] of [[16, 11], [23, 12], [30, 11], [26, 9]]) p.oval(x, y, 3, 2, '#f0c04a');
    p.rect(9, 19, 30, 9, '#fdf3dc');
    label(p, 24, 21, 'BISCUIT', '#8a2620');
  } },
  coin: { w: 11, h: 11, frames: 4, outline: true, draw: (p, frame) => {
    const half = [4, 3, 1, 3][frame];
    p.oval(5, 5, half, 4, '#e8b83a');
    p.oval(5 - (half > 1 ? 1 : 0), 4, Math.max(0, half - 2), 2, '#ffe9a0');
    p.rect(5 + half - 1, 3, 1, 4, '#a8741c');
  } },
  note: { w: 20, h: 12, outline: true, draw: p => {
    p.rect(1, 1, 18, 10, '#c98a5a');
    p.rect(2, 2, 16, 8, '#e8bc8a');
    p.oval(6, 5, 2, 2, '#a8623a');
    p.text(11, 3, '20', '#7a3f28');
  } },
  slate: { w: 44, h: 52, outline: true, draw: p => {
    p.rect(1, 1, 42, 50, '#8d6244');
    p.rect(1, 1, 42, 1, '#c49468');
    p.rect(3, 3, 38, 46, '#2c3a36');
    label(p, 22, 6, 'PRICES', '#ffd98a');
    [['HALF', '10'], ['FULL', '15'], ['BUN', '20'], ['SAMOSA', '15']].forEach(([name, price], i) => {
      p.text(5, 14 + i * 8, name, '#e8f0e4');
      p.text(32, 14 + i * 8, price, '#e8f0e4');
    });
    p.rect(5, 45, 14, 1, '#e8f0e4', 0.4);
  } },
} satisfies SpriteSet;

export const glasses = Object.fromEntries(Object.entries(SHAPES).map(([id, shape]) => [id, glassSprite(shape)])) as Record<GlassId, Sprite>;
export const heightOf = (glass: GlassId): number => SHAPES[glass].h;

// --- What they ask for ---

const cube = (p: Pix, x: number, y: number): void => {
  p.rect(x, y, 5, 5, '#fdfaf4');
  p.rect(x + 3, y + 1, 2, 4, '#cfc8d4');
  p.rect(x, y, 5, 1, '#ffffff');
  for (let i = 0; i < 5; i++) for (const [dx, dy] of [[i, -1], [i, 5], [-1, i], [5, i]]) p.dot(x + dx, y + dy, '#5a5468');
};
const tiny = (id: GlassId) => (p: Pix): void => {
  const { clay, line } = SHAPES[id];
  const [top, half] = id === 'full' ? [0, 5] : [3, 4];
  for (let y = top; y < 13; y++) {
    const w = half - Math.round((y - top) * 0.12);
    const wet = 12 - y <= line * (12 - top);
    p.rect(7 - w, y, w * 2, 1, INK);
    if (y > top && y < 12) p.rect(8 - w, y, w * 2 - 2, 1, clay ? wet ? '#a8583a' : '#dd9468' : wet ? CHAI : '#e8f4f6');
  }
};

/** Fourteen pixels square, for the bubbles. */
export const wishes = {
  half: { w: 14, h: 14, draw: tiny('half') },
  full: { w: 14, h: 14, draw: tiny('full') },
  clay: { w: 14, h: 14, draw: tiny('clay') },
  'sugar-0': { w: 14, h: 14, draw: p => {
    cube(p, 5, 5);
    for (let i = 0; i < 12; i++) p.rect(1 + i, 12 - i, 2, 1, '#d2352a');
  } },
  'sugar-1': { w: 14, h: 14, draw: p => cube(p, 5, 5) },
  'sugar-2': { w: 14, h: 14, draw: p => { cube(p, 1, 7); cube(p, 8, 4); } },
  'sugar-3': { w: 14, h: 14, draw: p => { cube(p, 1, 8); cube(p, 8, 8); cube(p, 4, 1); } },
  ginger: { w: 14, h: 14, draw: p => {
    p.oval(6, 8, 5, 3, INK);
    p.oval(9, 4, 3, 3, INK);
    p.oval(6, 8, 4, 2, '#d8a860');
    p.oval(9, 4, 2, 2, '#e0b878');
    p.rect(3, 7, 3, 1, '#f4dcaa');
    p.line(6, 10, 8, 7, '#a87a3a');
  } },
  spice: { w: 14, h: 14, draw: p => {
    for (const [x, y] of [[4, 4], [9, 9]]) {
      p.oval(x, y, 4, 3, INK);
      p.oval(x, y, 3, 2, '#8fae5a');
      p.line(x - 2, y - 1, x + 2, y, '#d4e6a4');
    }
    p.rect(9, 1, 3, 4, '#8a4a2a');
    p.rect(1, 9, 3, 4, '#8a4a2a');
  } },
  leaf: { w: 14, h: 14, draw: p => {
    p.oval(6, 7, 6, 5, INK);
    p.oval(6, 7, 5, 4, '#5a321f');
    p.oval(5, 5, 2, 1, '#8a5232');
    p.specks(3, 5, 8, 6, ['#2f1b16', '#7a4a2e'], 12, 3);
  } },
  bun: { w: 14, h: 14, draw: p => {
    p.oval(6, 7, 6, 5, INK);
    p.oval(6, 6, 5, 3, '#c67f42');
    p.oval(5, 5, 3, 1, '#eab377');
    p.rect(1, 8, 12, 2, '#fff0b8');
    p.rect(2, 10, 10, 1, '#b9713a');
  } },
  samosa: { w: 14, h: 14, draw: p => {
    for (let i = 0; i < 12; i++) p.rect(6 - Math.floor(i * 0.55), 1 + i, 2 + Math.floor(i * 0.55) * 2, 1, INK);
    for (let i = 1; i < 11; i++) p.rect(7 - Math.floor(i * 0.5), 1 + i, Math.floor(i * 0.5) * 2, 1, i > 8 ? '#a8682c' : '#d99a45');
    p.line(6, 5, 4, 9, '#f3c87a');
  } },
  tick: { w: 14, h: 14, draw: p => {
    for (const [dx, color] of [[0, INK], [0, '#3fae62']] as const) {
      const fat = color === INK ? 4 : 2;
      for (let i = 0; i < 4; i++) p.rect(2 + i + dx, 6 + i - (fat > 2 ? 1 : 0), 2 + (fat > 2 ? 1 : 0), fat, color);
      for (let i = 0; i < 7; i++) p.rect(5 + i, 9 - i - (fat > 2 ? 1 : 0), 2 + (fat > 2 ? 1 : 0), fat, color);
    }
  } },
} satisfies SpriteSet;
export type Wish = keyof typeof wishes;
