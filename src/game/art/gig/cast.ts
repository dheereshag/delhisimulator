import { person, type Look } from '../people.ts';
import { Pix, type Sprite, type SpriteSet } from '../pix.ts';

/** Draws over a finished figure. `dir` is 0 down, 1 up, 2 left, 3 right; `y` is 1 when standing still. */
type Extra = (p: Pix, dir: number, y: number) => void;

export interface Dress extends Look {
  extras?: readonly Extra[];
  child?: boolean;
}

const turban = (color: string, light: string): Extra => (p, dir, y) => {
  p.rect(4, y, 8, 3, color);
  p.rect(5, y - 1, 6, 1, color);
  p.line(5, y + 2, dir === 2 ? 11 : 10, y, light);
};

const beard = (color: string): Extra => (p, dir, y) => {
  if (dir === 0) p.rect(5, 5 + y, 6, 2, color);
  else if (dir > 1) p.rect(dir === 2 ? 5 : 8, 4 + y, 3, 3, color);
};

const bun = (color: string): Extra => (p, dir, y) => {
  if (dir === 0) p.rect(7, y - 1, 2, 1, color);
  else if (dir === 1) p.rect(6, 2 + y, 4, 3, color);
  else p.rect(dir === 2 ? 11 : 3, 1 + y, 2, 3, color);
};

const bald = (skin: string): Extra => (p, _dir, y) => {
  p.rect(6, y, 4, 2, skin);
  p.rect(7, y, 2, 1, '#e8c4a0');
};

/** A long skirt or a sari: the legs disappear and the end goes over one shoulder. */
const sari = (color: string, border: string, shoulder = true): Extra => (p, dir, y) => {
  p.rect(dir > 1 ? 5 : 4, 14, dir > 1 ? 6 : 8, 7, color);
  p.rect(dir > 1 ? 5 : 4, 20, dir > 1 ? 6 : 8, 1, border);
  if (!shoulder) return;
  if (dir === 0) for (let i = 0; i < 6; i++) p.rect(9 - i, 7 + y + i, 3, 1, i % 5 ? color : border);
  else if (dir === 1) p.rect(4, 7 + y, 3, 8 - y, border);
};

const apron = (color: string, light: string): Extra => (p, dir, y) => {
  if (dir === 1) p.rect(5, 12 + y, 6, 1, color);
  else p.rect(dir === 0 ? 5 : dir === 2 ? 5 : 8, 10 + y, dir === 0 ? 6 : 3, 7, color);
  if (dir === 0) p.rect(5, 10 + y, 6, 1, light);
};

/** Something bright on the chest: a badge, a whistle, a name tag. */
const badge = (color: string): Extra => (p, dir, y) => {
  if (dir === 0) p.rect(9, 9 + y, 2, 1, color);
};

const scarf = (color: string): Extra => (p, dir, y) => {
  p.rect(5, 7 + y, 6, 1, color);
  if (dir === 0) p.rect(5, 8 + y, 1, 5, color);
};

const parrot: Extra = (p, _dir, y) => {
  p.rect(12, 4 + y, 2, 4, '#46b04c');
  p.rect(12, 3 + y, 2, 2, '#7bd66f');
  p.rect(13, 8 + y, 1, 2, '#2c7f3b');
  p.dot(14, 4 + y, '#e0402f');
};

const headphones: Extra = (p, dir, y) => {
  p.rect(5, y - 1, 6, 1, '#d2453a');
  if (dir !== 3) p.rect(4, 2 + y, 1, 3, '#d2453a');
  if (dir !== 2) p.rect(11, 2 + y, 1, 3, '#d2453a');
};

const phoneAtEar: Extra = (p, dir, y) => {
  if (dir === 1) return;
  p.rect(dir === 2 ? 8 : 11, 2 + y, 1, 4, '#26303a');
  if (dir === 0) p.rect(12, 5 + y, 2, 4, '#c98f68');
};

/** Red and gold for the one day it is allowed. */
const garland: Extra = (p, dir, y) => {
  if (dir === 1) return;
  for (let i = 0; i < 6; i++) {
    p.dot(5 + Math.min(i, 2), 8 + y + i, i % 2 ? '#f0c04a' : '#d2453a');
    if (dir === 0) p.dot(10 - Math.min(i, 2), 8 + y + i, i % 2 ? '#f0c04a' : '#d2453a');
  }
};

const FAIR = '#d3a47c';
const WHEAT = '#c28a60';
const BROWN = '#a87048';
const DEEP = '#875433';
const GREY = '#8d8a88';
const WHITE = '#dcd8d2';

/** Everyone who orders, cooks or rides with Zaldi. */
export const CAST = {
  joseph: { shirt: '#9fc0d6', pants: '#2c3a5c', jacket: '#2f4a7a', tie: '#f0c04a', hair: GREY, moustache: true, skin: DEEP, extras: [badge('#ffffff')] },
  kulkarni: { shirt: '#6b8f5a', pants: '#b5423a', hair: '#a9a5a2', glasses: true, longHair: false, skin: WHEAT, extras: [bun('#a9a5a2'), sari('#7a9c62', '#e0a23a')] },
  colonel: { shirt: '#c7b485', pants: '#6a5a3c', hair: '#e6e2dc', moustache: true, cap: '#4d5b3a', skin: BROWN, extras: [badge('#d2453a')] },
  tanvi: { shirt: '#e6f1f2', pants: '#5a9aa8', longHair: true, skin: BROWN, extras: [scarf('#3f6f86'), badge('#e07a3a')] },
  faizan: { shirt: '#5f7f68', pants: '#3a3f4c', glasses: true, skin: WHEAT, extras: [beard('#2a211d'), badge('#fff1cf')] },
  lovely: { shirt: '#e98aa6', pants: '#46415c', longHair: true, hair: '#4a2a20', skin: FAIR, extras: [apron('#fff1e4', '#ffffff')] },
  raghavan: { shirt: '#b89a72', pants: '#4e4a52', jacket: '#7a5a44', hair: '#efece6', glasses: true, skin: DEEP, extras: [beard('#efece6')] },
  golu: { shirt: '#f0c04a', pants: '#3f6fa0', skin: BROWN, child: true, extras: [badge('#d2453a')] },
  bhim: { shirt: '#d9662b', pants: '#e8dcc0', moustache: true, skin: BROWN, extras: [(p, dir, y) => { p.rect(2, 8 + y, 2, 6, BROWN); p.rect(12, 8 + y, 2, 6, BROWN); if (dir < 2) p.rect(4, 6 + y, 8, 1, BROWN); }] },
  shalini: { shirt: '#f4f1ea', pants: '#23252e', jacket: '#23252e', tie: '#ffffff', longHair: true, skin: WHEAT, extras: [phoneAtEar] },
  vikram: { shirt: '#30333f', pants: '#9aa0ad', glasses: true, hair: '#2b2220', skin: DEEP, extras: [headphones] },
  nani: { shirt: '#f1ead8', pants: '#e9dfc6', hair: '#ecebe8', glasses: true, skin: BROWN, extras: [bun('#ecebe8'), sari('#efe6d0', '#7a5ac0'), parrot] },
  savita: { shirt: '#4a5d86', pants: '#2c3656', cap: '#34456e', longHair: true, skin: WHEAT, extras: [badge('#f0c04a')] },
  harpreet: { shirt: '#4c8fb0', pants: '#40392f', skin: WHEAT, extras: [turban('#e07a2a', '#ffb873'), beard('#33261f')] },
  ira: { shirt: '#f0e3c0', pants: '#2f6f78', longHair: true, glasses: true, hair: '#1f1a1c', skin: DEEP, extras: [scarf('#e0604f')] },

  sonu: { shirt: '#e9c46a', pants: '#4a4a55', skin: FAIR, extras: [apron('#d2453a', '#f0957a')] },
  raghu: { shirt: '#8a9a5e', pants: '#4d4a44', moustache: true, skin: FAIR, extras: [scarf('#d2453a')] },
  gupta: { shirt: '#efe6cf', pants: '#6a5a4a', hair: '#77726d', glasses: true, moustache: true, skin: WHEAT },
  raju: { shirt: '#7a5ac0', pants: '#2c2f3a', skin: BROWN, extras: [badge('#8fe0e8')] },
  chemist: { shirt: '#f4f6f6', pants: '#3b4663', jacket: '#f4f6f6', longHair: true, skin: WHEAT, extras: [badge('#d2453a')] },
  tailor: { shirt: '#d6c9a8', pants: '#44403c', hair: GREY, glasses: true, skin: BROWN, extras: [scarf('#f0c04a'), beard('#a9a5a2')] },
  dolma: { shirt: '#c8506a', pants: '#3a3f57', longHair: true, skin: FAIR, extras: [apron('#f4e9d2', '#ffffff')] },
  sethi: { shirt: '#f3efe2', pants: '#8a7f6c', skin: WHEAT, extras: [turban('#c43c4a', '#f0808a'), beard('#d9d5cf'), apron('#e0a23a', '#ffd98a')] },
  asif: { shirt: '#3f8f7a', pants: '#2e2f3a', skin: BROWN, extras: [beard('#2a211d'), apron('#30333f', '#6d7484')] },
  chandan: { shirt: '#f0a13c', pants: '#59493a', moustache: true, skin: WHEAT, extras: [scarf('#ffffff')] },
  zareena: { shirt: '#3a7f86', pants: '#d8c08a', longHair: true, skin: WHEAT, extras: [sari('#2f6d74', '#f0c04a', false), apron('#b5532f', '#e88a5a')] },

  khanna: { shirt: '#c9d6df', pants: '#7a6a55', jacket: '#8a6a4a', hair: GREY, moustache: true, skin: WHEAT, extras: [bald(WHEAT)] },
  zoya: { shirt: '#f2d24a', pants: '#3b4a8a', longHair: true, hair: '#6a2f4a', skin: FAIR, extras: [headphones] },
  sahil: { shirt: '#f0e0b8', pants: '#e8d8b0', skin: WHEAT, extras: [turban('#c4304a', '#f0c04a'), garland] },
  kabir: { shirt: '#b0483f', pants: '#30333f', jacket: '#30333f', skin: BROWN, extras: [scarf('#e8e2d0')] },
  pillai: { shirt: '#d98a3a', pants: '#7a2f4a', hair: '#dedbd6', glasses: true, skin: DEEP, extras: [bun('#dedbd6'), sari('#a5345a', '#f0c04a')] },
  tripathi: { shirt: '#bcc6cf', pants: '#4c5260', hair: '#77726d', glasses: true, tie: '#6b7a8c', skin: WHEAT },
  banne: { shirt: '#e8dcc4', pants: '#e8dcc4', jacket: '#5a3a5c', hair: WHITE, skin: BROWN, extras: [beard(WHITE)] },
  dev: { shirt: '#f1efe8', pants: '#c9b48c', skin: WHEAT, hair: '#3a2a22', extras: [scarf('#e07a3a')] },
  meher: { shirt: '#e9a63a', pants: '#3b4663', longHair: true, cap: '#f2d24a', skin: BROWN, extras: [badge('#ffffff')] },
  bunty: { shirt: '#f3efe2', pants: '#3a3f57', tie: '#d2453a', skin: DEEP, extras: [badge('#67b8ee')] },
  ritu: { shirt: '#f6f3ec', pants: '#2c2f3a', jacket: '#4a5470', longHair: true, skin: BROWN },
  gopal: { shirt: '#9cb37a', pants: '#6a5a4a', hair: '#77726d', moustache: true, skin: BROWN },

  uncle: { shirt: '#efe6cf', pants: '#8a8272', hair: GREY, moustache: true, skin: WHEAT },
  aunty: { shirt: '#c25a7a', pants: '#8e3550', hair: '#4a3a36', skin: BROWN, extras: [bun('#4a3a36'), sari('#b04a6c', '#f0c04a')] },
  mother: { shirt: '#5aa08a', pants: '#e0c88a', longHair: true, skin: WHEAT, extras: [sari('#4a8f7a', '#e0c88a', false)] },
  tara: { shirt: '#b59ae0', pants: '#4a5470', longHair: true, hair: '#3b2520', skin: BROWN },
  lad: { shirt: '#e07a4a', pants: '#34507a', skin: BROWN },
  coder: { shirt: '#5a6a9a', pants: '#2f3340', glasses: true, skin: WHEAT },
  clerk: { shirt: '#dfe6ea', pants: '#444a58', tie: '#7a3550', skin: DEEP },
  girl: { shirt: '#ef9ab2', pants: '#7a5ac0', longHair: true, skin: BROWN, child: true },
  dancer: { shirt: '#d2453a', pants: '#f0c04a', hair: '#1d1719', skin: BROWN, extras: [bun('#f3efe2'), sari('#2f8f7a', '#f0c04a')] },
  musician: { shirt: '#efe6cf', pants: '#e4dcc8', jacket: '#7a3a3a', hair: GREY, skin: BROWN, extras: [beard(GREY)] },
  guard: { shirt: '#6a7a9a', pants: '#2c3656', cap: '#34456e', moustache: true, skin: WHEAT },
  soldier: { shirt: '#6f7a4e', pants: '#59633c', cap: '#4d5b3a', skin: BROWN },
  professor: { shirt: '#e6dcc6', pants: '#5a5048', jacket: '#6a7a62', glasses: true, hair: WHITE, skin: DEEP, extras: [beard(WHITE)] },
  towel: { shirt: '#c28a60', pants: '#e8e2d0', skin: WHEAT, extras: [garland] },
} as const satisfies Record<string, Dress>;

export type CastId = keyof typeof CAST;

/** Rows a child does without: some chest and most of the knees. */
const GROWN = [10, 12, 15, 17, 18];

function small(tall: Pix, p: Pix): void {
  let row = GROWN.length;
  for (let y = 0; y < tall.h; y++) {
    if (GROWN.includes(y)) continue;
    for (let x = 0; x < tall.w; x++) {
      const [r, g, b, a] = tall.data.subarray((y * tall.w + x) * 4);
      if (a) p.dot(x, row, '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0'));
    }
    row++;
  }
}

function dressed(look: Dress): Sprite {
  const figure = person(look);
  const draw = (p: Pix, frame: number): void => {
    figure.draw(p, frame);
    const dir = Math.min(3, Math.floor(frame / 3));
    if (frame < 12) for (const extra of look.extras ?? []) extra(p, dir, frame % 3 ? 0 : 1);
  };
  if (!look.child) return { ...figure, draw };
  return {
    ...figure,
    draw: (p, frame) => {
      const tall = new Pix(figure.w, figure.h);
      draw(tall, frame);
      small(tall, p);
    },
  };
}

export const castKey = (id: CastId): string => 'zaldi-' + id;
export const castSprite = (id: CastId): Sprite => dressed(CAST[id]);

/** All of them at once, for scripts/preview-art.ts. */
export const cast = (): SpriteSet => Object.fromEntries((Object.keys(CAST) as CastId[]).map(id => [id, castSprite(id)]));
