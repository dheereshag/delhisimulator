import { Pix, type Sprite, type SpriteSet } from '../../art/pix.ts';
import { SPOONS, type Bowl, type Dish, type Metal } from './table.ts';

type Tones = readonly [base: string, light: string, dark: string];
const METAL: Record<Metal, Tones> = {
  silver: ['#c3ccd6', '#ffffff', '#7d8a99'], gold: ['#e0b04a', '#fff0b4', '#94681c'], wood: ['#a8703f', '#d9a468', '#6d4526'], pearl: ['#f2e2ea', '#ffffff', '#b99ab0'],
};
export const SPOON = { w: 20, h: 62 } as const;

const BOWL: Record<Bowl, (p: Pix, tones: Tones) => void> = {
  round: (p, [base, light, dark]) => { p.oval(10, 11, 7, 8, dark); p.oval(10, 10, 7, 8, base); p.oval(8, 8, 3, 4, light); },
  long: (p, [base, light, dark]) => { p.oval(10, 13, 4, 12, dark); p.oval(10, 12, 4, 12, base); p.oval(9, 9, 1, 6, light); },
  square: (p, [base, light, dark]) => { p.rect(3, 3, 14, 17, dark); p.rect(3, 3, 14, 15, base); p.rect(5, 5, 4, 9, light); },
  pierced: (p, [base, light, dark]) => {
    p.oval(10, 11, 8, 9, dark);
    p.oval(10, 10, 8, 9, base);
    p.rect(4, 5, 3, 1, light);
    for (const [x, y] of [[7, 7], [12, 7], [9, 11], [6, 13], [13, 12]]) p.rect(x, y, 2, 2, '#4a4148');
  },
  tiny: (p, [base, light, dark]) => { p.oval(10, 18, 3, 3, dark); p.oval(10, 17, 3, 3, base); p.dot(9, 16, light); },
  forked: (p, [base, light, dark]) => {
    p.oval(10, 14, 7, 7, dark);
    p.oval(10, 13, 7, 7, base);
    for (const x of [4, 9, 14]) { p.rect(x, 2, 2, 9, base); p.rect(x, 2, 1, 7, light); }
  },
  deep: (p, [base, light, dark]) => { p.oval(10, 11, 8, 9, dark); p.oval(10, 10, 8, 9, base); p.oval(10, 9, 6, 6, dark); p.oval(9, 8, 3, 2, light); },
};

const spoon = ({ bowl, metal }: typeof SPOONS[number]): Sprite => ({
  ...SPOON, outline: true,
  draw: p => {
    const [base, light, dark] = METAL[metal];
    p.rect(9, 18, 3, 40, base);
    p.rect(9, 18, 1, 40, light);
    p.rect(11, 20, 1, 38, dark);
    p.oval(10, 57, 2, 3, base);
    BOWL[bowl](p, METAL[metal]);
  },
});

const DISHES: Record<Dish, (p: Pix) => void> = {
  soup: p => { p.oval(32, 15, 13, 5, '#d9793a'); p.oval(30, 14, 5, 1, '#f6c08a'); },
  pea: p => { p.oval(32, 15, 2, 2, '#7fb84a'); p.dot(31, 14, '#d6f0a8'); },
  foam: p => { for (const [x, y, r] of [[28, 14, 4], [33, 11, 5], [37, 15, 4]]) p.oval(x, y, r, r - 1, '#f3f7f4'); p.specks(26, 8, 14, 9, ['#cfe4dc', '#ffffff'], 16, 3); },
  egg: p => { p.oval(32, 12, 5, 7, '#fbf3e4'); p.oval(30, 9, 2, 2, '#ffffff'); p.oval(32, 18, 7, 2, '#c8a0c4'); },
  fish: p => { for (const y of [11, 17]) { p.oval(32, y, 9, 3, '#e79a86'); p.rect(40, y - 2, 4, 5, '#c9705c'); p.dot(26, y - 1, '#1d1719'); } },
  ice: p => { p.oval(32, 13, 6, 5, '#bfe4ee'); p.line(28, 5, 30, 1, '#f1f6f7'); p.line(35, 5, 33, 0, '#f1f6f7'); },
  cube: p => p.box(28, 9, 8, 8, '#7a3f2a', '#b5694a', '#4f2618'),
  broth: p => { p.oval(32, 15, 13, 5, '#b98a3e'); for (const x of [27, 34, 38]) p.dot(x, 14, '#f6dc98'); },
  jelly: p => { p.box(25, 8, 14, 11, '#d9637f', '#f7b0bf', '#a03a55'); p.oval(32, 14, 2, 2, '#ffe0a0'); },
  cake: p => { p.box(24, 10, 16, 9, '#5f3a2a', '#8a5a40', '#3a2018'); p.rect(24, 8, 16, 3, '#fbf0dc'); p.rect(31, 4, 2, 4, '#d8402f'); },
};

const plate = (dish: Dish): Sprite => ({
  w: 64, h: 28, outline: true,
  draw: p => {
    p.oval(32, 18, 30, 8, '#c9bfae');
    p.oval(32, 16, 30, 8, '#ffffff');
    p.oval(32, 16, 22, 5, '#ece4d6');
    DISHES[dish](p);
  },
});

const cloche: Sprite = {
  w: 64, h: 40, outline: true,
  draw: p => {
    p.oval(32, 32, 30, 6, '#7d8a99');
    for (let y = 0; y < 26; y++) {
      const half = Math.round(28 * Math.sqrt(1 - ((26 - y) / 27) ** 2));
      p.rect(32 - half, 7 + y, half * 2, 1, '#c3ccd6');
      p.rect(32 - half + 4, 7 + y, Math.max(1, Math.round(half * 0.35)), 1, '#ffffff', 0.7);
      p.rect(32 + Math.round(half * 0.6), 7 + y, Math.round(half * 0.4), 1, '#8f9cab');
    }
    p.oval(32, 5, 3, 3, '#e0b04a');
  },
};

const hand = (skin: string, sleeve: string): Sprite => ({
  w: 24, h: 30, outline: true,
  draw: p => {
    p.rect(6, 17, 12, 12, sleeve);
    p.rect(7, 15, 10, 3, '#fffaf0');
    p.oval(12, 11, 6, 5, skin);
    for (const [i, x] of [6, 9, 12, 15].entries()) p.rect(x, 2 + Math.abs(i - 1), 2, 9, skin);
    p.rect(17, 9, 4, 2, skin);
  },
});

export const dinnerSprites = (skin: string, sleeve: string): SpriteSet => ({
  ...Object.fromEntries(SPOONS.map((each, i) => ['spoon-' + i, spoon(each)])),
  ...Object.fromEntries((Object.keys(DISHES) as Dish[]).map(dish => ['dish-' + dish, plate(dish)])),
  cloche, mine: hand(skin, sleeve), hers: hand('#dcb491', '#8f2547'),
});

/** The dining room of the Palmyra from a chair, down to a tablecloth that begins at `edge`. */
export function paintRoom(w: number, h: number, edge: number): Pix {
  const p = new Pix(w, h);
  p.rect(0, 0, w, edge, '#5b2038');
  for (let x = 0; x < w; x += 16) p.rect(x, 0, 8, edge, '#64263f');
  for (let x = 24; x < w; x += 92) {
    p.box(x - 3, 12, 48, 48, '#b98f45', '#f0cf86', '#7a5a26');
    for (let y = 0; y < 42; y++) p.rect(x, 15 + y, 42, 1, y < 22 ? '#33304f' : '#4a3a58');
    p.specks(x, 32, 42, 25, ['#ffd98c', '#ffbe6a'], 26, x + 1);
  }
  p.rect(0, edge - 26, w, 2, '#c9a45a');
  p.rect(0, edge - 24, w, 24, '#451a2a');
  p.rect(0, edge, w, h - edge, '#f3ecdc');
  p.specks(0, edge, w, h - edge, ['#fffaf0', '#e6dcc6'], Math.round(w * (h - edge) / 34), 9);
  p.rect(0, edge, w, 2, '#ffffff');
  p.rect(0, edge + 2, w, 3, '#d9cdb4', 0.5);
  for (const x of [w * 0.2, w * 0.76]) candle(p, Math.round(x), edge + 4);
  return p;
}

function candle(p: Pix, x: number, y: number): void {
  p.oval(x, y + 8, 7, 3, '#c9a45a');
  p.rect(x - 2, y - 14, 5, 21, '#fffaf0');
  p.rect(x + 2, y - 14, 1, 21, '#d9cdb4');
  p.oval(x, y - 19, 1, 4, '#ffcf5a');
  p.dot(x, y - 18, '#ffffff');
}
