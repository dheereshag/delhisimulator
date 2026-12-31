import { POSE, sprite, type Folk } from '../landmarks/folk.ts';
import { INK } from '../landmarks/kit.ts';
import type { Pix, Sprite, SpriteSet } from '../pix.ts';
import type { TripId } from '../../life/outings/places.ts';
import { rickshawBody } from './oldDelhi.ts';

/** Somebody out of the usual cupboard, with one thing that nobody else has. */
const carrying = (look: Folk, extra: (p: Pix, frame: number) => void): Sprite => {
  const base = sprite(look);
  return { ...base, draw: (p, frame) => { base.draw(p, frame); extra(p, frame); } };
};

const isFront = (frame: number): boolean => frame < 3 || frame >= 12;

/** A long-necked lute, held as if it might be taken away. */
function lute(p: Pix, frame: number): void {
  if (!isFront(frame)) return;
  const y = frame === POSE.sit ? 17 : 13;
  p.oval(6, y + 1, 3, 2, '#b5673f');
  p.rect(5, y, 2, 1, '#e0a06a');
  p.line(8, y, 13, y - 5, '#5a3a22');
  p.dot(13, y - 6, '#e8c060');
}

/** The skirt goes up when the arms do. */
const dancer = (top: string, skirt: string, hem: string): Sprite => carrying(
  { top, low: skirt, wear: 'saree', drape: hem, bun: true, skin: '#b07a52' },
  (p, frame) => {
    const wide = frame === POSE.cheer ? 7 : frame === POSE.clap ? 5 : 4;
    for (let i = 0; i < 7; i++) p.rect(8 - Math.round(3 + (wide - 3) * i / 6), 14 + i, Math.round(3 + (wide - 3) * i / 6) * 2, 1, i > 4 ? hem : i % 3 ? skirt : '#fff0c8');
    if (frame !== POSE.sit && frame !== POSE.bend) p.rect(7, 1, 2, 1, '#f4a0c0');
  },
);

/** The same three faces the whole time: one looks up, one grazes, and nobody has seen the third move. */
const deer: Sprite = {
  w: 32, h: 27, frames: 5, outline: true,
  draw: (p, frame) => {
    const [coat, light, dark] = ['#b5773f', '#dca468', '#7d4c28'];
    const up = frame === 4 ? 3 : 0;
    p.oval(13, 13 - up, 8, 4, coat);
    p.rect(6, 10 - up, 13, 2, light);
    for (const [x, y] of [[8, 12], [12, 11], [16, 12], [10, 14], [14, 14]] as const) p.dot(x, y - up, '#fff0d8');
    p.rect(4, 10 - up, 2, 4, '#fff0d8');
    const step = [0, 0, 2, -2, 5][frame];
    for (const [x, s] of [[7, 1], [10, -1], [16, 1], [19, -1]] as const) p.line(x, 16 - up, x + s * step * (frame === 4 ? Math.sign(x - 13) * s : 1) * 0.8, 25 - up, x % 2 ? coat : dark);
    if (frame === 1) {
      p.line(20, 12, 25, 19, coat);
      p.line(21, 12, 26, 19, coat);
      p.rect(24, 19, 5, 3, coat);
      p.rect(28, 21, 2, 1, INK);
      return;
    }
    p.line(20, 11 - up, 23, 5 - up, coat);
    p.line(21, 12 - up, 24, 5 - up, coat);
    p.line(19, 12 - up, 22, 6 - up, light);
    p.rect(22, 3 - up, 5, 4, coat);
    p.rect(26, 5 - up, 2, 2, light);
    p.dot(28, 5 - up, INK);
    p.dot(24, 4 - up, INK);
    for (const [x, y] of [[21, 2], [24, 1]] as const) p.rect(x, y - up, 1, 2, light);
    p.line(22, 2 - up, 21, 0, '#7d6344');
  },
};

/** Somebody else's legs, two passengers and a bell. */
const puller: Sprite = {
  w: 62, h: 44, frames: 4, outline: true,
  draw: (p, frame) => {
    rickshawBody(p, 1, 7, frame * Math.PI / 8);
    p.rect(8, 15, 6, 6, '#a87048');
    p.rect(8, 14, 6, 2, '#211b1a');
    p.rect(7, 21, 8, 5, '#d8a13f');
    p.rect(33, 7, 6, 6, '#8a5a3c');
    p.rect(33, 5, 6, 3, '#c8493c');
    p.dot(38, 10, INK);
    p.rect(32, 13, 7, 9, '#c9d2d4');
    p.line(38, 15, 44, 19, '#c9d2d4');
    const down = [0, 2, 4, 2][frame];
    p.line(35, 21, 38, 26, '#4a4440');
    p.line(38, 26, 35, 30 + down / 2, '#4a4440');
    p.line(36, 21, 40, 25, '#6a625c');
    p.line(40, 25, 37, 32 - down / 2, '#6a625c');
  },
};

const balloon: Sprite = {
  w: 11, h: 30,
  draw: (p) => {
    p.line(5, 13, 5, 29, '#d9d4c6');
    p.oval(5, 6, 4, 5, '#2f7ad0');
    p.rect(3, 3, 2, 3, '#a8d0ff');
    p.dot(5, 12, '#1a4f94');
  },
};

const locals = {
  naseem: sprite({ top: '#efe9d8', low: '#d8d0bc', wear: 'dhoti', cap: '#f4f1e6', beard: '#e8e4dc', vest: '#6b4a34', skin: '#a87048', glasses: true }),
  harpal: sprite({ top: '#f1f1ec', low: '#33415e', turban: '#2f5a9a', beard: '#c9c5bd', vest: '#33415e', skin: '#b67d54' }),
  thapar: sprite({ top: '#8a5a3a', low: '#5a544c', hair: '#c9c5bd', glasses: true, skin: '#c28a60' }),
  arun: sprite({ top: '#4a7ba8', low: '#5a5f52', hair: '#e4e0d8', beard: '#e4e0d8', skin: '#8f5b38' }),
  meera: sprite({ top: '#1f4f8a', low: '#2f6fc0', wear: 'saree', drape: '#8fc0f0', bun: true, hair: '#a8a29a', skin: '#a87048' }),
  busker: carrying({ top: '#7a2f3a', low: '#3a3a44', hair: '#2a2220', beard: '#2a2220', longHair: true, skin: '#a87048' }, lute),
  drummer: carrying({ top: '#e8a13f', low: '#efe9d8', wear: 'dhoti', turban: '#c8342c', skin: '#96623e' }, (p, frame) => {
    if (!isFront(frame)) return;
    p.box(3, 14, 10, 6, '#7a2424', '#c8483c', '#4a1616');
    p.rect(3, 14, 2, 6, '#f1e6d0');
    p.rect(11, 14, 2, 6, '#f1e6d0');
  }),
  'dancer-red': dancer('#8e1f3a', '#d8342c', '#f0c04a'), 'dancer-green': dancer('#1f5a4a', '#2f9a6a', '#ff9ac0'), 'dancer-blue': dancer('#3a2f7a', '#e8812f', '#5fd0c0'),
  painter: sprite({ top: '#d8d0bc', low: '#4a5a6a', cap: '#7a2f3a', beard: '#8b8784', skin: '#b67d54' }),
  potter: sprite({ top: '#c9603f', low: '#e4dcc8', wear: 'dhoti', band: '#f0c04a', skin: '#7d4e33' }),
  deer, puller, 'blue-balloon': balloon,
} satisfies SpriteSet;

const only = (...names: (keyof typeof locals)[]): SpriteSet => Object.fromEntries(names.map(name => [name, locals[name]]));

/** Who lives where. Meera and Arun meet at India Gate in the end. */
export const cast: Readonly<Record<TripId, SpriteSet>> = {
  chandni: only('naseem', 'puller'),
  indiagate: only('harpal', 'meera', 'arun', 'blue-balloon'),
  cp: only('thapar', 'busker'),
  hauzkhas: only('arun', 'painter', 'deer'),
  dillihaat: only('meera', 'drummer', 'dancer-red', 'dancer-green', 'dancer-blue', 'potter'),
};
