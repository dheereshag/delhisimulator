import { sprite } from '../landmarks/folk.ts';
import type { SpriteSet } from '../pix.ts';
import { INK } from '../landmarks/kit.ts';
import { write } from '../handwriting.ts';

/** Everybody who walks about in the three gyms. */
export const members = {
  hari: sprite({ top: '#d8cfbd', low: '#4a4038', skin: '#7d4e33', hair: '#a19b96', beard: '#c9c2ba' }),
  meenakshi: sprite({ top: '#e9e2d2', low: '#7a3f6a', wear: 'salwar', bun: true, skin: '#96623e', hair: '#b8b2ac', glasses: true }),
  bunty: sprite({ top: '#c9503c', low: '#33333c', skin: '#a87048', beard: '#2a2220' }),
  tanvi: sprite({ top: '#e2701f', low: '#2b2e3a', longHair: true, skin: '#a87048' }),
  kunal: sprite({ top: '#d93a7c', low: '#2f3038', skin: '#cb9a72', hair: '#2a2024' }),
  vicky: sprite({ top: '#1d1b22', low: '#7a7f8a', wear: 'shorts', skin: '#b97f56', hair: '#694629' }),
  farah: sprite({ top: '#3f8f8a', low: '#26303f', longHair: true, hair: '#3f281f', band: '#1d1b22', skin: '#b97f56' }),
  zoya: sprite({ top: '#e8f2f6', low: '#26303a', longHair: true, skin: '#cb9a72' }),
  harish: sprite({ top: '#33506e', low: '#232a36', cap: '#232a36', skin: '#643d29' }),
  leela: sprite({ top: '#7fb8a8', low: '#33506e', longHair: true, band: '#eaffff', skin: '#7d4e33' }),
  joseph: sprite({ top: '#f4efe4', low: '#5a5f66', skin: '#4a2d20', band: '#f0c04a' }),
  shoes: sprite({ top: '#c8a8f0', low: '#f2ece4', longHair: true, skin: '#dcb491' }),
} satisfies SpriteSet;
export type MemberId = keyof typeof members;

/** Furniture that people walk behind. */
export const furniture = {
  'desk-popular': { w: 50, h: 26, outline: true, draw: p => {
    p.rect(1, 4, 48, 5, '#8a6a4a');
    p.rect(1, 4, 48, 1, '#b08a62');
    p.rect(3, 9, 44, 15, '#5a3f2c');
    p.rect(5, 11, 40, 4, '#46301f');
    p.rect(6, 1, 11, 4, '#c43c33');
    p.rect(7, 2, 9, 1, '#f2ece4');
    p.oval(38, 3, 3, 1, '#d8dde2');
    p.rect(27, 0, 4, 5, '#f0c04a');
  } },
  'desk-fittown': { w: 76, h: 32, outline: true, draw: p => {
    p.rect(1, 6, 74, 5, '#ffffff');
    p.rect(1, 11, 74, 19, '#d93a7c');
    p.rect(1, 25, 74, 2, '#e2701f');
    p.rect(8, 14, 37, 8, '#ffffff');
    p.text(11, 16, 'JOIN NOW', '#d93a7c');
    p.rect(48, 0, 9, 8, '#23212a');
    p.rect(49, 1, 7, 2, '#d8a03a');
    p.rect(60, 0, 9, 8, '#23212a');
    p.rect(61, 1, 7, 2, '#d8a03a');
    p.rect(14, 2, 12, 5, '#2b2e3a');
  } },
  'desk-twentyfour': { w: 76, h: 30, outline: true, draw: p => {
    p.rect(1, 5, 74, 4, '#eaffff');
    p.rect(1, 9, 74, 19, '#22303b');
    p.rect(1, 27, 74, 1, '#bff3ff');
    for (let i = 0; i < 9; i++) p.rect(4 + i * 8, 11, 1, 15, '#33454f');
    p.rect(46, 1, 13, 5, '#0c141c');
    p.rect(47, 2, 11, 3, '#7fd0ea');
    p.rect(14, 3, 12, 3, '#f4efe4');
    p.rect(16, 2, 8, 1, '#c43c33');
  } },
  bar: { w: 86, h: 26, outline: true, draw: p => {
    p.rect(1, 2, 84, 4, '#eaffff');
    p.rect(1, 6, 84, 18, '#22303b');
    p.rect(1, 22, 84, 1, '#bff3ff');
    write(p, 28, 11, 'juice', '#bff3ff');
  } },
  /** Lent by the man who sells onions. */
  scale: { w: 26, h: 24, outline: true, draw: p => {
    p.rect(3, 19, 20, 4, '#4f7a4a');
    p.rect(3, 19, 20, 1, '#7fa877');
    p.rect(11, 7, 3, 12, '#4f7a4a');
    p.oval(12, 6, 5, 5, '#f0e2c4');
    p.line(12, 6, 15, 3, '#c43c33');
    p.oval(12, 18, 8, 2, '#4c5560');
    p.rect(8, 16, 9, 1, '#7d8a99');
  } },
} satisfies SpriteSet;

/** Small things that end up on benches. */
export const small = {
  towel: { w: 13, h: 7, outline: true, draw: p => {
    p.rect(1, 1, 11, 5, '#dfe8ec');
    p.rect(1, 4, 11, 1, '#9ab4c0');
    p.rect(3, 1, 1, 5, '#c4d4da');
  } },
  plates: { w: 14, h: 9, outline: true, draw: p => {
    p.oval(5, 5, 4, 2, '#4c5560');
    p.oval(8, 3, 4, 2, '#7d5c34');
    p.dot(8, 3, INK);
  } },
} satisfies SpriteSet;
