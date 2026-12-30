import { sprite, type Folk } from '../landmarks/folk.ts';
import type { Sprite } from '../pix.ts';

const NAVY = '#27324f';
const GREEN = '#1f6b57';
const GREY = '#8d8a88';

/** Everybody with a name between his door and the belt at the other end. */
export const LOOKS = {
  constable: { top: '#b9a06a', low: '#8a7348', cap: '#6a5a3a', skin: '#a87048', beard: '#3a2a22' },
  helper: { top: '#e6dcc0', low: '#4a4440', vest: '#f0c04a', skin: '#b07a52', glasses: true },
  lobo: { top: GREEN, low: NAVY, drape: '#f2b33d', bun: true, skin: '#a87048' },
  bhatia: { top: '#e9e6dc', low: NAVY, cap: NAVY, skin: '#c28a60', glasses: true, beard: GREY, hair: GREY },
  officer: { top: '#e9e6dc', low: NAVY, cap: NAVY, skin: '#875433' },
  gloves: { top: NAVY, low: NAVY, vest: '#3c8fd0', skin: '#a87048' },
  madam: { top: NAVY, low: NAVY, vest: '#3c8fd0', skin: '#c28a60', bun: true },
  dosa: { top: '#ffffff', low: '#4a4440', cap: '#c43c33', skin: '#875433' },
  books: { top: '#7a4a6a', low: '#3a3f4c', skin: '#b07a52', glasses: true, hair: GREY },
  duty: { top: '#23252e', low: '#23252e', drape: '#c9a24a', longHair: true, skin: '#d3a47c' },
  doorman: { top: '#6a2436', low: '#2a2228', cap: '#6a2436', skin: '#875433', beard: GREY },
  dsouza: { top: GREEN, low: NAVY, drape: '#f2b33d', longHair: true, skin: '#c28a60', glasses: true },
  thomas: { top: '#8a9a6a', low: '#5a5048', skin: '#96623e', hair: '#dedad2', glasses: true, vest: '#5f6f4a' },
  farida: { top: '#4a7a8a', low: '#33505c', wear: 'saree', veil: '#a8d0d0', skin: '#c28a60' },
  zoya: { top: '#f0c04a', low: '#e0608a', wear: 'skirt', kid: true, longHair: true, skin: '#c28a60' },
  pinto: { top: '#c9d2dc', low: '#4a5470', skin: '#a87048', hair: GREY, glasses: true, vest: '#4a5470' },
  steward: { top: GREEN, low: NAVY, vest: '#174f41', skin: '#b07a52' },
  stewardess: { top: GREEN, low: NAVY, wear: 'skirt', drape: '#f2b33d', bun: true, skin: '#875433' },
  bunty: { top: '#d2653a', low: '#34507a', skin: '#b07a52', cap: '#34507a', beard: '#2a211d' },
  local: { top: '#3f4a5c', low: '#2b303c', skin: '#e0b490', hair: '#4a3a2a' },
  tracer: { top: '#5a6a7a', low: '#30333f', skin: '#d3a47c', bun: true, glasses: true },
  handler: { top: '#4a5a3a', low: '#3a3f34', cap: '#4a5a3a', skin: '#c28a60' },
  driver: { top: '#d8c9a4', low: '#6a5a4a', skin: '#875433', hair: GREY, drape: '#a8322b' },
} as const satisfies Record<string, Folk>;
export type FlyerId = keyof typeof LOOKS;

/** People with a bag in one hand and a boarding pass in their teeth. */
const CROWD: readonly Folk[] = [
  { top: '#c25a7a', low: '#8e3550', wear: 'saree', drape: '#f0c04a', bun: true, skin: '#a87048', bag: '#3f6fb0' },
  { top: '#3a4458', low: '#2a2f3a', skin: '#c28a60', bag: '#26242a', glasses: true },
  { top: '#d9d2c0', low: '#7a6a54', skin: '#875433', cap: '#c43c33', bag: '#7a4a34' },
  { top: '#7a9a5a', low: '#46415c', longHair: true, skin: '#d3a47c', bag: '#e8a13f' },
  { top: '#e8e2d0', low: '#444a58', bag: '#7a4a34', hair: GREY, skin: '#a87048' },
  { top: '#e9a63a', low: '#7a5ac0', kid: true, skin: '#a87048', bag: '#e0608a' },
  { top: '#4a5a8a', low: '#23252e', skin: '#d3a47c', beard: '#2a211d', bag: '#5a6a7a' },
  { top: '#b59ae0', low: '#4a5470', wear: 'salwar', veil: '#b59ae0', skin: '#c28a60' },
  { top: '#3f8f8a', low: '#d8d2c0', skin: '#c28a60', hair: GREY, glasses: true, vest: '#6a5a4a' },
  { top: '#e8608a', low: '#3f6fb0', wear: 'salwar', longHair: true, skin: '#c28a60', bag: '#f0c04a' },
  { top: '#ffffff', low: '#23252e', skin: '#e0b490', hair: '#8a5a2a', bag: '#c43c33' },
  { top: '#a8322b', low: '#2c3656', skin: '#875433', bag: '#2c3656' },
  { top: '#efe6d0', low: '#6a5a4a', turban: '#4a7ba8', beard: GREY, skin: '#a87048' },
  { top: '#5f6f86', low: '#3a3f4c', skin: '#643d29', bag: '#1f2430', glasses: true },
  { top: '#f0e4c8', low: '#a85a3a', wear: 'skirt', longHair: true, skin: '#e0b490', hair: '#c9a04a' },
  { top: '#5fa8d8', low: '#c43c33', wear: 'skirt', kid: true, longHair: true, skin: '#c28a60' },
];
export const TRAVELLERS = CROWD.length;

export const flyerSprites = (): Record<string, Sprite> => ({
  ...Object.fromEntries(Object.entries(LOOKS).map(([id, look]) => [id, sprite(look)])),
  ...Object.fromEntries(CROWD.map((look, i) => [`crowd${i}`, sprite(look)])),
});
