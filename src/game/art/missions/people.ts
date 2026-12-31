import { castSprite, type CastId } from '../gig/cast.ts';
import { family, friends } from '../friends.ts';
import { oddments } from '../homes.ts';
import { folk, FOLK_FRAMES, sprite, type Folk } from '../landmarks/folk.ts';
import { villagers } from '../country/villagers.ts';
import { animals } from '../gali/neighbours.ts';
import { people } from '../people.ts';
import type { Sprite } from '../pix.ts';

/** People who only know him because of a telephone call. */
const LOOKS = {
  savitri: { top: '#6f7f9c', low: '#9a3f52', wear: 'saree', drape: '#d9c08a', bun: true, hair: '#d6d2cc', glasses: true, skin: '#a87048' },
  farida: { top: '#2f7f8c', low: '#23324a', wear: 'salwar', drape: '#f2b84a', longHair: true, hair: '#2a1c1c', skin: '#b67d54' },
  leela: { top: '#f4f7f8', low: '#6fa8b8', wear: 'salwar', bun: true, hair: '#1d1719', bag: '#c8506a', skin: '#643d29' },
  dsouza: { top: '#b5423a', low: '#2b2f3a', vest: '#8d2f2c', longHair: true, hair: '#211b1a', glasses: true, skin: '#c28a60' },
  carrier: { top: '#c9a24a', low: '#5a5f52', beard: '#2a2220', drape: '#a83a3a', skin: '#8f5b38' },
  records: { top: '#dfe6ea', low: '#4a5160', vest: '#5f7a6a', hair: '#8b8784', glasses: true, skin: '#96623e' },
  peon: { top: '#a89a6a', low: '#7a6c42', cap: '#efe9d8', skin: '#7d4e33' },
  wife: { top: '#e39a5a', low: '#3f6f6a', wear: 'salwar', drape: '#f4e3c0', longHair: true, skin: '#b67d54' },
  husband: { top: '#5a7fae', low: '#3a3530', glasses: true, skin: '#a87048' },
  aunt: { top: '#7a3a6a', low: '#c8506a', wear: 'saree', drape: '#f0c04a', bun: true, hair: '#8b8784', skin: '#8f5b38' },
  cousinBoy: { top: '#e8482f', low: '#34507a', cap: '#2f4a7a', skin: '#8f5b38' },
  stranger: { top: '#4a4650', low: '#26242f', cap: '#6d6a62', drape: '#8a8272', beard: '#4a4240', skin: '#a87048' },
  surveyor: { top: '#e6dcc6', low: '#6d6a62', vest: '#8a6a4a', cap: '#c9b48a', glasses: true, skin: '#b67d54' },
  bank: { top: '#e8ecf0', low: '#33405f', bag: '#3a2f2a', hair: '#211b1a', glasses: true, skin: '#9c6843' },
  follower: { top: '#8fa06a', low: '#4a4440', hair: '#2a2220', bag: '#c43c33', skin: '#8f5b38' },
  newsboy: { top: '#3f9ab0', low: '#6b4a34', wear: 'shorts', kid: true, cap: '#e8482f', skin: '#96623e' },
  rider: { top: '#f07c1e', low: '#33405f', cap: '#e8e2d0', bag: '#d2602a', skin: '#8f5b38' },
  riderWoman: { top: '#f07c1e', low: '#4a4440', longHair: true, cap: '#e8e2d0', bag: '#d2602a', skin: '#b67d54' },
} satisfies Record<string, Folk>;

/** Somebody drawn with fewer poses stands where a pose is missing. */
const posed = (from: Sprite): Sprite => ({ ...from, frames: FOLK_FRAMES, draw: (p, frame) => from.draw(p, frame < 12 ? frame : 0) });

const CAST = ['raghu', 'aunty', 'uncle', 'guard', 'professor'] as const satisfies readonly CastId[];

export const missionPeople = {
  ...Object.fromEntries(Object.entries(LOOKS).map(([id, look]) => [id, sprite(look)])) as Record<keyof typeof LOOKS, Sprite>,
  ...Object.fromEntries(CAST.map(id => ['m-' + id, posed(castSprite(id))])) as Record<`m-${typeof CAST[number]}`, Sprite>,
  'm-imran': posed(friends['person-out-imran']), 'm-priya': posed(friends['person-out-priya']), 'm-rohit': posed(friends['person-out-rohit']),
  'm-boss': posed(people['person-boss']), 'm-police': posed(people['person-police']), 'm-guddi': posed(family.guddi),
  'm-dharampal': villagers.dharampal, 'm-uncle-sit': folk.uncleSweater,
  'm-bittu': posed(oddments['homes-bittu'] as Sprite),
  duchess: animals.buffalo,
} satisfies Record<string, Sprite>;
export type MissionLook = keyof typeof missionPeople;
