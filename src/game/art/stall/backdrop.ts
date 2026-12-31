import { mix } from '../figure/solid.ts';
import { bulbs, leaves, shine, title, wire } from '../landmarks/kit.ts';
import type { Pix, Sprite, SpriteSet } from '../pix.ts';

export type PlaceId = 'market' | 'metro' | 'campus';
/** Height of what lies behind the counter. The street runs along its lower edge. */
export const VIEW = 172;
const STREET = 138;
/** Things across the road are paler than things at hand. */
const far = (color: string): string => mix(color, '#d9c9b8', 0.34);

type Backdrop = { day: (p: Pix, w: number) => void; lit: (p: Pix, w: number) => void };

function ground(p: Pix, w: number): void {
  p.rect(0, STREET - 8, w, 8, far('#b7a48f'));
  p.rect(0, STREET, w, 2, far('#8a7a70'));
  p.rect(0, STREET + 2, w, VIEW - STREET, far('#5d5a66'));
  for (let x = 6; x < w; x += 44) p.rect(x, STREET + 17, 20, 2, far('#e9dfc8'));
}

// --- The market ---

interface Shop { w: number; wall: string; sign: string; ink: string; name: string; inside: string }
const SHOPS: readonly Shop[] = [
  { w: 88, wall: '#cda07a', sign: '#2f7d88', ink: '#fff3d1', name: 'SEEDS', inside: '#4a3a3a' },
  { w: 76, wall: '#d9b98a', sign: '#c43c33', ink: '#fff3d1', name: 'BULBS', inside: '#5a4030' },
  { w: 96, wall: '#a9b49a', sign: '#f0c04a', ink: '#5a2f1c', name: 'TAILOR', inside: '#3f3f4a' },
  { w: 82, wall: '#d6a48c', sign: '#4a5a8a', ink: '#fdf3dc', name: 'RADIOS', inside: '#40343f' },
  { w: 90, wall: '#c9b48c', sign: '#7a4b8f', ink: '#fff3d1', name: 'SWEETS', inside: '#5a3f2c' },
];

function eachShop(w: number, use: (shop: Shop, x: number, i: number) => void): void {
  for (let [x, i] = [-14, 0]; x < w; i++) {
    const shop = SHOPS[i % SHOPS.length];
    use(shop, x, i);
    x += shop.w;
  }
}

function shopFront(p: Pix, shop: Shop, x: number, i: number): void {
  const { w, wall, sign, ink, name, inside } = shop;
  p.rect(x, 24, w, STREET - 32, far(wall));
  p.rect(x + w - 2, 24, 2, STREET - 32, far(mix(wall, '#3a2a30', 0.4)));
  p.rect(x, 24, w, 3, far(mix(wall, '#ffffff', 0.4)));
  for (let k = 0; k < 2; k++) {
    const wx = x + 12 + k * (w / 2);
    p.rect(wx, 34, 18, 22, far(mix(wall, '#3a2a30', 0.45)));
    p.rect(wx + 2, 36, 14, 18, far('#6a7f8a'));
    p.rect(wx + 8, 36, 2, 18, far(wall));
    if ((i + k) % 3 === 0) p.rect(wx - 2, 54, 22, 6, far('#c9beb4'));
  }
  p.rect(x + 4, 66, w - 8, 18, far(sign));
  p.rect(x + 4, 66, w - 8, 1, '#ffffff', 0.4);
  title(p, x + w / 2, 70, name, far(ink), far(mix(sign, '#1d1719', 0.5)));
  p.rect(x + 7, 86, w - 14, STREET - 94, far(inside));
  for (let row = 0; row < 3; row++) {
    p.rect(x + 9, 98 + row * 11, w - 18, 1, far('#a88a6a'));
    for (let k = 0; k * 6 < w - 24; k++) p.rect(x + 11 + k * 6, 92 + row * 11 + (k % 2), 4, 6 - (k % 2), far(['#d96a2f', '#e8c45a', '#6fae8a', '#c25a72', '#7f9fc4'][(k * 3 + row + i) % 5]));
  }
}

const poles = (w: number): number[] => [w * 0.22, w * 0.8].map(Math.round);
const strings = (w: number): Array<[number, number]> => bulbs(0, 62, w, 60, 5, 13);

const market: Backdrop = {
  day: (p, w) => {
    p.rect(0, 0, w, 40, '#e7d4bd');
    eachShop(w, (shop, x, i) => shopFront(p, shop, x, i));
    ground(p, w);
    for (const x of poles(w)) p.rect(x, 0, 3, STREET - 2, far('#5a5058'));
    for (const y of [16, 20, 27]) wire(p, 0, y, w, y + 5, 3, far('#4a4048'));
    wire(p, 0, 61, w, 59, 5, far('#4a4048'));
  },
  lit: (p, w) => {
    eachShop(w, ({ w: wide }, x, i) => {
      if (i % 4 === 3) return;
      p.rect(x + 7, 86, wide - 14, STREET - 94, '#ffb45a', 0.42);
      if (i % 2) p.rect(x + 14, 36, 14, 18, '#ffd27a', 0.6);
    });
    shine(p, strings(w));
  },
};

// --- Under the metro ---

function pillar(p: Pix, x: number): void {
  p.rect(x, 52, 34, STREET - 58, far('#a9a4a0'));
  p.rect(x, 52, 7, STREET - 58, far('#c9c4be'));
  p.rect(x + 27, 52, 7, STREET - 58, far('#7f7a7a'));
  p.rect(x - 12, 44, 58, 10, far('#b7b1aa'));
  p.rect(x + 9, 78, 16, 22, far('#3f7fae'));
  p.rect(x + 11, 80, 12, 14, far('#fdf3dc'));
}
const pillars = (w: number): number[] => Array.from({ length: Math.ceil(w / 150) }, (_, i) => 40 + i * 150);

const metro: Backdrop = {
  day: (p, w) => {
    p.rect(0, 0, w, STREET, '#e2d3c4');
    for (let i = 0; i * 34 < w; i++) p.rect(i * 34, 70 - (i * 17) % 22, 26, 80, far(i % 2 ? '#c4b2a4' : '#b3a5a0'));
    p.rect(0, 24, w, 22, far('#b3ada8'));
    p.rect(0, 24, w, 3, far('#dcd6ce'));
    p.rect(0, 42, w, 4, far('#77727a'));
    pillars(w).forEach(x => pillar(p, x));
    p.rect(w * 0.56, 66, 120, 64, far('#5f6f7c'));
    p.rect(w * 0.56, 62, 120, 18, far('#2f5f9a'));
    title(p, w * 0.56 + 60, 66, 'METRO', '#f6efe2', far('#1f3f6a'));
    for (let i = 0; i < 6; i++) p.rect(w * 0.56 + 6 + i * 19, 84, 15, 44, far(i % 2 ? '#8fa9b6' : '#9fb9c4'));
    ground(p, w);
  },
  lit: (p, w) => {
    p.rect(w * 0.56 + 4, 84, 112, 44, '#cfe8ff', 0.4);
    title(p, w * 0.56 + 60, 66, 'METRO', '#ffffff');
    for (const x of pillars(w)) p.oval(x + 17, 60, 15, 6, '#ffe2a8', 0.5);
  },
};

// --- Outside the offices ---

const campus: Backdrop = {
  day: (p, w) => {
    p.rect(0, 0, w, STREET, '#dfe0dc');
    for (let i = 0; i * 118 < w; i++) officeBlock(p, i * 118 - 20, 20 + (i % 2) * 14, i);
    ground(p, w);
    p.rect(0, STREET - 16, w, 9, far('#6f9a5a'));
    for (let i = 0; i * 74 < w; i++) {
      p.rect(28 + i * 74, 98, 3, 28, far('#6a5040'));
      leaves(p, 29 + i * 74, 88, 17, 14, [far('#3f6a44'), far('#5a8a50'), far('#7fae62'), far('#a8cc82')], i + 1);
    }
  },
  lit: (p, w) => {
    for (let i = 0; i * 118 < w; i++) for (let k = 0; k < 40; k++) {
      if ((k * 7 + i * 5) % 3 === 0) p.rect(i * 118 - 14 + (k % 8) * 12, 28 + (i % 2) * 14 + Math.floor(k / 8) * 16, 9, 10, '#d8ecff', 0.55);
    }
  },
};

function officeBlock(p: Pix, x: number, y: number, i: number): void {
  const wall = far(i % 2 ? '#8fa9b6' : '#b7a894');
  p.rect(x, y, 104, STREET - y - 8, wall);
  p.rect(x, y, 104, 3, '#ffffff', 0.4);
  for (let k = 0; k < 48; k++) {
    const [wx, wy] = [x + 6 + (k % 8) * 12, y + 8 + Math.floor(k / 8) * 16];
    if (wy + 10 > STREET - 10) continue;
    p.rect(wx, wy, 9, 10, far('#5f8296'));
    p.line(wx + 1, wy + 7, wx + 6, wy + 1, '#ffffff', 0.35);
  }
}

const PLACES: Record<PlaceId, Backdrop> = { market, metro, campus };

/** What he sees over their shoulders, painted by day. */
export const backdrop = (place: PlaceId, w: number): Sprite => ({ w, h: VIEW, draw: p => PLACES[place].day(p, w) });
export const nightLights = (place: PlaceId, w: number): Sprite => ({ w, h: VIEW, draw: p => PLACES[place].lit(p, w) });

const WHEEL = '#2a2326';

function wheel(p: Pix, x: number, y: number, r: number): void {
  p.oval(x, y, r, r, far(WHEEL));
  p.oval(x, y, r - 3, r - 3, far('#9a949c'));
}

/** Head and shoulders of somebody inside, seen from the side. */
function rider(p: Pix, x: number, y: number, shirt: string, hair: string): void {
  p.rect(x - 1, y + 6, 8, 9, far(shirt));
  p.oval(x + 3, y + 3, 3, 3, far('#a9785a'));
  p.rect(x, y, 6, 2, far(hair));
}

function autoRickshaw(p: Pix): void {
  p.rect(8, 3, 34, 3, far('#f0c860'));
  p.rect(5, 6, 40, 9, far('#e8b83a'));
  p.rect(7, 15, 40, 12, far('#4a4048'));
  rider(p, 16, 13, '#c25a72', '#2a2326');
  rider(p, 33, 13, '#b9a88a', '#2a2326');
  p.rect(26, 15, 2, 12, far('#3f8f5a'));
  for (let i = 0; i < 9; i++) p.rect(43 + Math.floor(i / 2), 6 + i * 2, 2, 2, far('#e8f0f2'));
  p.rect(4, 26, 46, 9, far('#3f8f5a'));
  p.rect(4, 26, 46, 2, far('#6fb884'));
  p.rect(46, 24, 6, 9, far('#357a4c'));
  p.rect(51, 26, 2, 4, far('#fff2c0'));
  p.rect(9, 30, 14, 2, far('#f0c04a'));
  wheel(p, 14, 36, 5);
  wheel(p, 45, 36, 5);
}

function bus(p: Pix): void {
  p.rect(2, 3, 126, 48, far('#c4553a'));
  p.rect(2, 3, 126, 4, far('#e8d9b8'));
  p.rect(2, 36, 126, 4, far('#e8d9b8'));
  for (let i = 0; i < 7; i++) {
    p.rect(7 + i * 14, 12, 12, 17, far('#4a5a68'));
    if (i % 3 !== 1) rider(p, 10 + i * 14, 14, ['#6fae8a', '#e8c45a', '#7f9fc4'][i % 3], '#2a2326');
    p.line(8 + i * 14, 18, 13 + i * 14, 13, '#ffffff', 0.35);
  }
  p.rect(106, 12, 10, 38, far('#6a4038'));
  p.rect(107, 13, 8, 20, far('#6a7f8a'));
  p.rect(119, 10, 9, 20, far('#9fb9c4'));
  p.rect(126, 41, 3, 4, far('#fff2c0'));
  wheel(p, 24, 52, 8);
  wheel(p, 98, 52, 8);
}

function scooter(p: Pix, helmet: string, shirt: string): void {
  p.rect(5, 27, 20, 7, far('#7f9fc4'));
  p.rect(6, 24, 14, 3, far('#33333c'));
  p.rect(22, 32, 12, 3, far('#5f7fa4'));
  p.line(35, 32, 31, 16, far('#5f7fa4'));
  p.line(36, 32, 32, 16, far('#7f9fc4'));
  p.rect(29, 15, 6, 2, far('#33333c'));
  p.rect(34, 18, 2, 3, far('#fff2c0'));
  p.rect(12, 13, 9, 12, far(shirt));
  p.line(19, 16, 29, 17, far(shirt));
  p.line(19, 17, 29, 18, far(shirt));
  p.rect(16, 24, 11, 4, far('#4a4a5a'));
  p.rect(24, 26, 4, 8, far('#4a4a5a'));
  p.oval(17, 8, 5, 5, far(helmet));
  p.rect(18, 7, 5, 3, far('#3a3f4a'));
  wheel(p, 9, 36, 5);
  wheel(p, 36, 36, 5);
}

/** Somebody on the far side with somewhere to be. */
interface Goer { shirt: string; low: string; hair: string; long?: boolean; umbrella?: string }

function goer(p: Pix, { shirt, low, hair, long, umbrella }: Goer, frame: number): void {
  const swing = [3, 0, -3, 0][frame];
  const dip = frame % 2;
  p.rect(9 + Math.max(0, swing), 27, 3, 12, far(low));
  p.rect(9 + Math.min(0, swing), 27, 3, 12, far(mix(low, '#1d1719', 0.25)));
  p.rect(7, 14 + dip, 8, 14, far(shirt));
  if (long) p.rect(6, 22 + dip, 10, 11, far(shirt));
  p.rect(7, 14 + dip, 2, 14, far(mix(shirt, '#1d1719', 0.2)));
  p.rect(10 - swing / 2, 17 + dip, 3, 9, far(mix(shirt, '#1d1719', 0.3)));
  p.oval(11, 9 + dip, 3, 4, far('#a9785a'));
  p.rect(7, 4 + dip, 7, 4, far(hair));
  p.rect(7, 5 + dip, 2, long ? 9 : 4, far(hair));
  if (!umbrella) return;
  p.rect(14, 5 + dip, 1, 14, far('#4a4048'));
  for (const [y, inset] of [7, 4, 2, 1, 0].entries()) p.rect(1 + inset, y + dip, 23 - inset * 2, 1, far(umbrella));
  for (const x of [1, 8, 15, 22]) p.rect(x, 5 + dip, 2, 1, far(mix(umbrella, '#1d1719', 0.3)));
}

const GOERS: Record<string, Goer> = {
  clerk: { shirt: '#e8e2d2', low: '#4a5068', hair: '#2a2326' },
  shopper: { shirt: '#c25a72', low: '#8a3a52', hair: '#2a2326', long: true },
  pupil: { shirt: '#7f9fc4', low: '#5a5a6a', hair: '#211b1a' },
  walker: { shirt: '#e8b83a', low: '#5a4a4a', hair: '#8a8088', long: true },
};
const UMBRELLAS = ['#3a5a8a', '#c43c33', '#3a3f4a', '#6f9a5a'] as const;
const walking = (look: Goer): Sprite => ({ w: 25, h: 40, frames: 4, draw: (p, frame) => goer(p, look, frame) });

/** People on the pavement across the road, by name, and the same people when it rains. */
export const people: SpriteSet = Object.fromEntries(Object.entries(GOERS).flatMap(([name, look], i) =>
  [[name, walking(look)], [name + '-wet', walking({ ...look, umbrella: UMBRELLAS[i] })]]));
export const PEOPLE = Object.keys(GOERS);

/** Traffic going by to the right, out of focus. */
export const passing = {
  auto: { w: 56, h: 42, draw: autoRickshaw },
  bus: { w: 132, h: 61, draw: bus },
  rider: { w: 42, h: 42, draw: p => scooter(p, '#d2453a', '#5a6fa8') },
  courier: { w: 42, h: 42, draw: (p) => {
    scooter(p, '#33333c', '#d96a2f');
    p.rect(1, 11, 11, 13, far('#d96a2f'));
    p.rect(1, 11, 11, 2, far('#f0a13c'));
  } },
} satisfies SpriteSet;

/** One streak of rain, seen from the dry side of the counter. */
export const streak: Sprite = { w: 2, h: 9, draw: (p) => {
  p.rect(1, 0, 1, 5, '#dfe9f2', 0.75);
  p.rect(0, 5, 1, 4, '#dfe9f2', 0.45);
} };
