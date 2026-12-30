import { sprite, type Folk } from '../landmarks/folk.ts';
import type { Sprite } from '../pix.ts';

const GREY = '#8d8a88';
const WHITE = '#dedad2';

/** Everybody with a name at the Permit House, and the people who come home to him because of it. */
export const LOOKS = {
  rana: { top: '#6a7a9a', low: '#2c3656', cap: '#34456e', skin: '#a87048', bun: true, hair: '#4a3a36', band: '#c43c33' },
  bobby: { top: '#e07a4a', low: '#34507a', skin: '#c28a60', glasses: true },
  tuteja: { top: '#e6e0cc', low: '#6a5a4a', skin: '#c28a60', hair: GREY, glasses: true, beard: '#6d6a68' },
  sahay: { top: '#7a4a6a', low: '#7a4a6a', wear: 'saree', drape: '#e0c88a', skin: '#a87048', hair: '#b9b5ae', bun: true, glasses: true },
  corridor: { top: '#d8d2c0', low: '#4e4a52', skin: '#b07a52', vest: '#5a5048', bag: '#c9a76a' },
  vohra: { top: '#9cb37a', low: '#4c5260', skin: '#b07a52', hair: GREY },
  sunny: { top: '#f0c04a', low: '#30333f', skin: '#c28a60', glasses: true, band: '#30333f' },
  jaggi: { top: '#c43c33', low: '#3a3f4c', skin: '#b07a52', turban: '#e8873a', beard: '#3a2a22' },
  yadunath: { top: '#c9b27a', low: '#8a7348', skin: '#a87048', hair: GREY, longHair: true, beard: GREY, glasses: true },
  dahiya: { top: '#c9b27a', low: '#a08a58', cap: '#8a7348', skin: '#a87048', beard: '#4a3a30' },
  kishan: { top: '#c49a5a', low: '#a07c42', cap: '#c49a5a', skin: '#875433', bag: '#6a4a34', hair: WHITE },
  sneha: { top: '#5fa89a', low: '#3a3f57', longHair: true, skin: '#c28a60', bag: '#d84a7c' },
  kamla: { top: '#efe6d0', low: '#efe6d0', wear: 'saree', drape: '#c98f9a', veil: '#efe6d0', skin: '#a87048', hair: WHITE, glasses: true },
  grover: { top: '#8fa8b8', low: '#e4dcc8', skin: '#d3a47c', hair: WHITE, glasses: true, vest: '#8a5a3c' },
  desk1: { top: '#efe9dc', low: '#23252e', vest: '#7a5a8a', skin: '#c28a60', longHair: true },
  desk2: { top: '#ffffff', low: '#23252e', vest: '#c43c33', skin: '#d3a47c', glasses: true },
  desk3: { top: '#30333f', low: '#30333f', skin: '#d3a47c', band: '#1d1719' },
  desk4: { top: '#5a6a7a', low: '#30333f', skin: '#e0b490', hair: '#a8804a', glasses: true },
  desk5: { top: '#6a4a3a', low: '#30333f', skin: '#e0b490', hair: '#8a4a2a', bun: true },
} as const satisfies Record<string, Folk>;
export type LookId = keyof typeof LOOKS;

/** And everybody without one. */
const CROWD: readonly Folk[] = [
  { top: '#c25a7a', low: '#8e3550', wear: 'saree', drape: '#f0c04a', bun: true, skin: '#a87048' },
  { top: '#5a7a9a', low: '#3a3f4c', skin: '#875433', hair: '#2b2220' },
  { top: '#d8c9a4', low: '#e4dcc8', wear: 'dhoti', turban: '#d2653a', beard: WHITE, skin: '#875433' },
  { top: '#7a9a5a', low: '#46415c', longHair: true, glasses: true },
  { top: '#e8e2d0', low: '#444a58', bag: '#7a4a34', hair: GREY },
  { top: '#e9a63a', low: '#7a5ac0', kid: true, skin: '#a87048' },
  { top: '#4a5a8a', low: '#23252e', skin: '#d3a47c', beard: '#2a211d', cap: '#f4f1ea' },
  { top: '#b59ae0', low: '#4a5470', wear: 'salwar', veil: '#b59ae0' },
  { top: '#3f8f8a', low: '#d8d2c0', skin: '#c28a60', hair: GREY, glasses: true, vest: '#6a5a4a' },
  { top: '#e8608a', low: '#3f6fb0', wear: 'salwar', longHair: true, skin: '#c28a60', bag: '#f0c04a' },
  { top: '#c9d2a0', low: '#c9d2a0', wear: 'saree', drape: '#4a7a5a', bun: true, hair: GREY, skin: '#875433' },
  { top: '#a8322b', low: '#2c3656', skin: '#d3a47c', hair: '#4a2f22', band: '#efe7d4' },
  { top: '#efe6d0', low: '#6a5a4a', turban: '#4a7ba8', beard: GREY, skin: '#a87048', glasses: true },
  { top: '#f0c04a', low: '#3a3f4c', skin: '#875433', cap: '#2f6fb0' },
  { top: '#6a4a7a', low: '#30333f', skin: '#c28a60', beard: '#2a211d', bag: '#4a5a6a' },
  { top: '#5fa8d8', low: '#c43c33', wear: 'skirt', kid: true, longHair: true, skin: '#c28a60' },
];
export const CROWD_SIZE = CROWD.length;

export const folkSprites = (): Record<string, Sprite> => ({
  ...Object.fromEntries(Object.entries(LOOKS).map(([id, look]) => [id, sprite(look)])),
  ...Object.fromEntries(CROWD.map((look, i) => [`crowd${i}`, sprite(look)])),
});
