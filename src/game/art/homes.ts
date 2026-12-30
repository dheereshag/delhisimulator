import { person, type Look } from './people.ts';
import type { Pix, Sprite, SpriteSet } from './pix.ts';
import { INK, label } from './landmarks/kit.ts';
import { blueGate, gulmohar, towerBoard, villa } from './homes/fronts.ts';

export { blueGate, gulmohar, towerBoard, villa } from './homes/fronts.ts';

const [CARD, LIGHT, DARK, TAPE] = ['#c99a5e', '#e8c08a', '#8d6234', '#e9d9a8'];

const carton = (w: number, h: number, word: string): Sprite => ({
  w: w + 2, h: h + 2, outline: true,
  draw: p => {
    p.box(1, 1, w, h, CARD, LIGHT, DARK);
    p.rect(1, 1, w, 4, LIGHT);
    p.rect(Math.floor(w / 2) - 1, 1, 4, h, TAPE);
    if (word) label(p, w / 2 + 1, h - 6, word, '#5a3420');
  },
});

const BITTU: Look = { shirt: '#e8c33a', pants: '#7a3f5a', jacket: '#4a3a5c', tie: '#d2453a', moustache: true, skin: '#a87048', hair: '#2a1d18' };

/** A yellow shirt, a purple jacket, and a pair of sunglasses for indoors. */
const bittu: Sprite = {
  ...person(BITTU),
  draw: (p, frame) => {
    person(BITTU).draw(p, frame);
    const dir = Math.min(3, Math.floor(frame / 3));
    const y = frame % 3 ? 0 : 1;
    if (dir === 0) { p.rect(5, 3 + y, 6, 2, INK); p.dot(6, 3 + y, '#8fb8dc'); p.dot(9, 3 + y, '#8fb8dc'); }
    if (dir > 1) p.rect(dir === 2 ? 5 : 8, 3 + y, 3, 2, INK);
  },
};

/** What each hidden fault looks like once somebody has found it. */
const stain = (p: Pix): void => {
  p.oval(14, 14, 12, 10, '#6f7f5a', 0.55);
  p.oval(11, 17, 8, 8, '#55644a', 0.6);
  p.oval(19, 11, 5, 4, '#8a9a6a', 0.6);
  p.specks(3, 5, 22, 20, ['#3f4a38', '#a9b48a'], 18, 4);
};

export const oddments = {
  'homes-carton': carton(17, 13, ''),
  'homes-carton-books': carton(19, 14, 'BOOKS'),
  'homes-carton-small': carton(12, 9, ''),
  'homes-carton-pans': carton(17, 12, 'PANS'),
  'homes-bittu': bittu,
  'homes-damp': { w: 28, h: 28, draw: stain },
  'homes-scorch': { w: 14, h: 12, draw: p => { p.oval(7, 6, 6, 5, '#2a2020', 0.7); p.oval(7, 6, 3, 2, '#d2743c', 0.7); } },
  'homes-puddle': { w: 24, h: 10, draw: p => { p.oval(12, 5, 11, 4, '#7fb0c0', 0.75); p.oval(9, 4, 5, 1, '#d6eef4', 0.8); } },
  'homes-drape': {
    w: 22, h: 46, draw: p => {
      p.rect(0, 0, 22, 2, '#5a3a2c');
      for (let i = 0; i < 22; i++) p.rect(i, 2, 1, 44, ['#8a4a5c', '#a05a6c', '#7a3f50', '#6a3444'][i % 4]);
    },
  },
  'homes-pillar': { w: 16, h: 48, draw: p => { p.box(0, 0, 16, 48, '#a39c90', '#cfc8ba', '#6e685e'); p.line(4, 10, 8, 26, '#6e685e'); p.rect(0, 45, 16, 3, '#6e685e'); } },
  'homes-tuba': {
    w: 28, h: 34, outline: true, draw: p => {
      p.oval(14, 9, 11, 7, '#8a6420');
      p.oval(14, 8, 10, 6, '#e0b13a');
      p.oval(14, 8, 7, 4, '#8a6420');
      p.oval(14, 9, 4, 2, '#4a3418');
      p.box(11, 14, 6, 16, '#d9a432', '#f6dc8a', '#8a6420');
      p.oval(14, 25, 9, 6, '#d9a432');
      p.oval(14, 25, 5, 3, '#7a5820');
      for (const x of [8, 12, 16]) p.rect(x, 17, 2, 4, '#f6e7b8');
      p.line(5, 20, 5, 13, '#f0cf6a');
      p.rect(4, 12, 4, 2, '#f6dc8a');
    },
  },
  'homes-jars': {
    w: 42, h: 32, outline: true, draw: p => {
      for (const [row, y] of [[0, 1], [1, 10], [2, 19]] as const) for (let i = 0; i < 5; i++) {
        const x = 2 + i * 8;
        p.box(x, y + 3, 7, 9, ['#b8862e', '#a84a26', '#7f9a3a'][(i + row) % 3], '#e8c87a', '#5a3a1c');
        p.rect(x, y + 1, 7, 2, ['#c8433a', '#e8e0cc'][(i + row) % 2]);
        p.rect(x + 2, y + 6, 3, 3, '#f4ead0');
      }
    },
  },
  'homes-lock': {
    w: 16, h: 20, outline: true, draw: p => {
      p.oval(8, 7, 5, 5, '#8f9aa0');
      p.clear(5, 5, 6, 5);
      p.box(2, 9, 12, 9, '#c9a24a', '#f0d48a', '#8a6a24');
      p.rect(7, 12, 2, 4, INK);
    },
  },
} satisfies Record<string, Sprite>;

/** Everything of this feature on one sheet, for scripts/preview-art.ts. */
export const pieces = { blueGate, gulmohar, towerBoard, villa4: villa(0, 58), villa8: villa(1, 60), villa10: villa(2, 64) } satisfies SpriteSet;

