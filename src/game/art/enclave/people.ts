import { sprite, type Folk } from '../landmarks/folk.ts';
import type { Pix, Sprite, SpriteSet } from '../pix.ts';
import { INK } from '../landmarks/kit.ts';

const UNIFORM = { top: '#5f8f8a', low: '#efe9dc', wear: 'salwar' } as const;

/** Everybody with a name. The staff outnumber the residents four to one, and know all of theirs. */
const LOOKS = {
  mahipal: { top: '#3f4f6a', low: '#2c3648', cap: '#26304a', beard: '#dcd8d0', hair: '#c9c2b6', skin: '#a87048', band: '#26304a' },
  rukmini: { top: '#d9a45c', low: '#4a5f7a', wear: 'saree', vest: '#3f4f6a', bun: true, skin: '#8f5b38', glasses: true },
  ambika: { top: '#1f1d24', low: '#1f1d24', wear: 'skirt', drape: '#e9c46a', longHair: true, skin: '#c99468' },
  shirin: { top: '#b9a2d6', low: '#cfc0e4', wear: 'saree', vest: '#7f6aa8', bun: true, hair: '#efece6', skin: '#dcb491', glasses: true },
  hemlata: { ...UNIFORM, bun: true, drape: '#e9795a', skin: '#8f5b38' },
  savita: { ...UNIFORM, longHair: true, skin: '#a87048' },
  joyce: { ...UNIFORM, bun: true, hair: '#6a5a50', skin: '#7d4e33' },
  arnav: { top: '#f4f1e8', low: '#f4f1e8', kid: true, cap: '#2f5f9a', skin: '#c28a60' },
  rohan: { top: '#e9795a', low: '#33384a', beard: '#2a2220', bag: '#26242a', skin: '#b67d54', glasses: true },
  bashir: { top: '#f4f1e8', low: '#f4f1e8', cap: '#f4f1e8', beard: '#8b8784', hair: '#8b8784', skin: '#96623e' },
  sen: { top: '#7fb0a8', low: '#3a4a5a', bun: true, hair: '#4a4240', bag: '#6b4a34', skin: '#a87048', glasses: true },
  irfan: { top: '#8f2547', low: '#26242a', vest: '#6d1a34', skin: '#b07a52', hair: '#1d1719', beard: '#1d1719' },
  rebello: { top: '#33584a', low: '#d9d2bf', vest: '#26443a', hair: '#dcd8d0', skin: '#b97f56', glasses: true },
  lakhan: { top: '#f4eee0', low: '#7a8a4a', cap: '#33584a', bag: '#8a5a3a', hair: '#8b8784', skin: '#7d4e33' },
  gavel: { top: '#26242a', low: '#26242a', wear: 'skirt', bun: true, hair: '#b9402f', skin: '#dcb491', glasses: true, drape: '#efeae0' },
  nina: { top: '#efeae0', low: '#26242a', longHair: true, hair: '#8f3a2a', skin: '#cb9a72' },
  nandini: { top: '#f1ead8', low: '#5b7460', vest: '#c96f4a', bun: true, band: '#f1ead8', skin: '#a87048' },
  percival: { top: '#1f1d24', low: '#1f1d24', vest: '#f4f1e8', hair: '#3a3335', skin: '#cb9a72' },
  ines: { top: '#dfeee6', low: '#dfeee6', wear: 'salwar', bun: true, skin: '#b67d54' },
  sol: { top: '#f0c84a', low: '#33284a', longHair: true, hair: '#2a2220', skin: '#96623e' },
  devi: { top: '#8a5a3a', low: '#d9c9a0', cap: '#4a3426', longHair: true, skin: '#8f5b38' },
  shopgirl: { top: '#d9637f', low: '#26242a', wear: 'skirt', bun: true, skin: '#c28a60' },
  watchman: { top: '#4a5f7a', low: '#26304a', hair: '#8b8784', skin: '#dcb491', glasses: true },
  copyist: { top: '#e8a13f', low: '#4a4440', cap: '#c43c33', beard: '#2a2220', skin: '#96623e', bag: '#33302f' },
} satisfies Record<string, Folk>;
export type PersonId = keyof typeof LOOKS;

/** Residents out for air that has already been filtered. */
const STROLLERS = {
  linen: { top: '#efe6d2', low: '#d9cdb2', hair: '#a39d95', skin: '#cb9a72', glasses: true },
  tennis: { top: '#ffffff', low: '#ffffff', wear: 'skirt', longHair: true, band: '#e9795a', skin: '#c28a60' },
  pearls: { top: '#8fa8c8', low: '#6f88a8', wear: 'saree', bun: true, hair: '#dcd8d0', drape: '#ffffff', skin: '#dcb491' },
  runner: { top: '#26c0a8', low: '#26242a', band: '#ffffff', skin: '#96623e' },
  blazer: { top: '#26304a', low: '#d9cdb2', vest: '#33406a', skin: '#a87048', beard: '#8b8784', hair: '#8b8784' },
  gardener: { top: '#7a8a4a', low: '#5a4a3a', cap: '#e4dcc8', skin: '#8f5b38' },
} satisfies Record<string, Folk>;
export type StrollerId = keyof typeof STROLLERS;

const setOf = (looks: Record<string, Folk>): SpriteSet => Object.fromEntries(Object.entries(looks).map(([id, look]) => [id, sprite(look)]));

/** Small, warm and overdressed. Frames: walk, walk, sitting, having an opinion. All face right. */
function lapdog(coat: string, light: string, jacket: string, trim: string): Sprite {
  return {
    w: 16, h: 13, frames: 4, outline: true,
    draw: (p, frame) => {
      const sits = frame === 2;
      const step = Number(frame === 1);
      if (sits) p.rect(4, 9, 6, 3, coat);
      else for (const x of [3 + step, 6 - step, 9 + step]) p.rect(x, 9, 1, 3, coat);
      p.rect(3, sits ? 5 : 6, 8, 4, jacket);
      p.rect(3, sits ? 5 : 6, 8, 1, trim);
      p.rect(6, sits ? 5 : 6, 1, 4, trim);
      p.line(3, 6, 1, 3 + step, light);
      lapHead(p, 9, sits ? 1 : 2, coat, light, frame === 3);
    },
  };
}

function lapHead(p: Pix, x: number, y: number, coat: string, light: string, barking: boolean): void {
  p.rect(x, y, 5, 5, coat);
  p.rect(x, y, 5, 1, light);
  p.rect(x - 1, y + 1, 1, 4, light);
  p.rect(x + 4, y + 2, 2, 2, light);
  p.dot(x + 3, y + 2, INK);
  p.dot(x + 5, y + 2, INK);
  if (barking) p.rect(x + 4, y + 4, 2, 1, '#d9637f');
}

export const dogs = {
  'dog-kevin': lapdog('#e8dcc4', '#ffffff', '#8f2547', '#e9c46a'),
  'dog-biscuit': lapdog('#b5794a', '#dca878', '#33584a', '#f1ead8'),
  'dog-senator': lapdog('#4a4246', '#7d757a', '#e9795a', '#fff1cf'),
} satisfies SpriteSet;

/** Tax Refund: sixteen hands, eleven years late. Frames: standing, walking, walking, eating, ridden, ridden. */
const horse: Sprite = {
  w: 46, h: 44, frames: 6, outline: true,
  draw: (p, frame) => {
    const [coat, light, dark, mane] = ['#8a5232', '#b87a4c', '#5f3420', '#2e1c16'];
    const stride = [0, 3, -3, 0, 3, -3][frame];
    for (const [x, back] of [[9, true], [14, false], [27, true], [32, false]] as const) {
      p.rect(x + (back ? stride : -stride), 29, 3, 12, back ? dark : coat);
      p.rect(x + (back ? stride : -stride), 40, 3, 2, INK);
    }
    p.oval(21, 24, 14, 6, coat);
    p.oval(18, 21, 10, 2, light);
    p.rect(9, 28, 22, 2, dark);
    p.line(7, 21, 4, 31, mane);
    p.line(6, 21, 3, 30, mane);
    if (frame === 3) return grazing(p, coat, light, mane);
    for (let i = 0; i < 12; i++) p.rect(29 + i * 0.6, 21 - i, 6, 1, i > 6 ? light : coat);
    p.rect(36, 7, 5, 5, coat);
    p.rect(39, 9, 6, 4, light);
    p.dot(39, 9, INK);
    p.dot(44, 11, INK);
    p.rect(36, 5, 2, 2, dark);
    for (let i = 0; i < 11; i++) p.rect(28 + i * 0.6, 19 - i, 2, 2, mane);
    if (frame > 3) p.rect(14, 17, 10, 4, '#6d2741');
  },
};

function grazing(p: Pix, coat: string, light: string, mane: string): void {
  for (let i = 0; i < 12; i++) p.rect(31 + i * 0.5, 21 + i, 6, 1, coat);
  p.rect(36, 32, 5, 7, light);
  p.rect(36, 32, 2, 5, coat);
  p.dot(39, 34, INK);
  p.line(33, 19, 38, 31, mane);
}

export const crowd: SpriteSet = { ...setOf(LOOKS), ...setOf(STROLLERS), ...dogs, horse };
