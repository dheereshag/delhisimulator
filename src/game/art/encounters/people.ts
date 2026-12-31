import { sprite, type Folk } from '../landmarks/folk.ts';
import type { Sprite } from '../pix.ts';

/** People he meets once and tells other people about. They have the same frames as art/landmarks/folk.ts. */
const LOOKS = {
  magician: { top: '#3a2a5a', low: '#26242f', cap: '#26242a', drape: '#b0409a', beard: '#2a2220', skin: '#a87048' },
  groom: { top: '#f3e3bd', low: '#efe9d8', wear: 'dhoti', turban: '#c43c4a', drape: '#e8a13f', skin: '#b67d54' },
  partyUncle: { top: '#e86a8a', low: '#efe9d8', wear: 'dhoti', turban: '#f0903a', beard: '#8b8784', skin: '#a87048' },
  partyAunt: { top: '#7a1f6a', low: '#d84a9a', wear: 'saree', drape: '#ffd06a', bun: true, skin: '#8f5b38' },
  partyGirl: { top: '#2fa89a', low: '#e8782a', wear: 'saree', drape: '#f7d9ef', longHair: true, skin: '#c28a60' },
  bandsman: { top: '#c8342c', low: '#f1f1ec', cap: '#f1f1ec', drape: '#f0c04a', skin: '#96623e' },
  reporter: { top: '#2f5ab0', low: '#26242f', vest: '#3a6fd0', longHair: true, skin: '#a87048' },
  cameraman: { top: '#4a4650', low: '#59493a', cap: '#26242a', vest: '#6a6452', skin: '#7d4e33' },
  director: { top: '#26242a', low: '#4a4440', cap: '#7a2f3a', drape: '#e8e2d0', glasses: true, beard: '#4a4240', skin: '#b67d54' },
  snakeCatcher: { top: '#7a8a4a', low: '#5a4a3a', vest: '#a8843f', bun: true, skin: '#8f5b38' },
  pigeonKeeper: { top: '#efe9d8', low: '#3f7a8a', wear: 'dhoti', cap: '#f4f1e6', beard: '#dcd8d0', skin: '#96623e' },
  chessMan: { top: '#8a5a3a', low: '#6d6a62', vest: '#3f6a5a', hair: '#dcd8d0', glasses: true, skin: '#a87048' },
  chessGirl: { top: '#8a5ac0', low: '#34507a', wear: 'skirt', kid: true, longHair: true, glasses: true, skin: '#a87048' },
  auctioneer: { top: '#3f8f5a', low: '#efe9d8', wear: 'dhoti', cap: '#f0c04a', skin: '#7d4e33' },
  buyer: { top: '#c9b48a', low: '#6b4a34', wear: 'dhoti', beard: '#4a4240', turban: '#e8e2d0', skin: '#96623e' },
  agent: { top: '#6a5aa8', low: '#26242f', vest: '#8d7ac8', hair: '#1a1616', glasses: true, skin: '#c28a60' },
  nurse: { top: '#f4f7f8', low: '#a8d0e0', wear: 'salwar', veil: '#f4f7f8', skin: '#7d4e33' },
  driver: { top: '#a89a6a', low: '#7a6c42', skin: '#96623e' },
  driverOld: { top: '#a89a6a', low: '#7a6c42', beard: '#dcd8d0', cap: '#efe9d8', skin: '#a87048' },
  traveller: { top: '#e8a13f', low: '#4a6fb0', bag: '#3f7a4a', longHair: true, hair: '#8a4a2a', skin: '#e0b48f' },
  lostBoy: { top: '#f0c04a', low: '#2f6fb0', wear: 'shorts', kid: true, bag: '#e8482f', skin: '#a87048' },
  mother: { top: '#e8782a', low: '#efe6cf', wear: 'salwar', drape: '#3fa8a0', longHair: true, skin: '#a87048' },
  busDriver: { top: '#7a8fa8', low: '#3a4a5a', drape: '#c43c4a', hair: '#211b1a', skin: '#7d4e33' },
  grandpa: { top: '#6a5a4a', low: '#e4dcc8', wear: 'dhoti', cap: '#5f8a7a', drape: '#a83a3a', hair: '#dcd8d0', skin: '#96623e' },
  photographer: { top: '#e8e2d0', low: '#6d6a62', vest: '#4a4440', hair: '#dcd8d0', glasses: true, skin: '#8f5b38' },
  sleeper: { top: '#c8dcec', low: '#26303f', drape: '#3a4a7a', bag: '#26242a', skin: '#b07a52' },
  goalGirl: { top: '#3fc0a8', low: '#26303f', wear: 'shorts', kid: true, longHair: true, band: '#e8482f', skin: '#8f5b38' },
  striker: { top: '#e8482f', low: '#f1f1ec', wear: 'shorts', kid: true, band: '#f0c04a', skin: '#7d4e33' },
  khanna: { top: '#8a2f3a', low: '#8a2f3a', wear: 'saree', drape: '#e8c08a', hair: '#dcd8d0', glasses: true, skin: '#cb9a72' },
  secretary: { top: '#d8e0c8', low: '#4a4440', vest: '#8a6a4a', hair: '#8b8784', glasses: true, bag: '#c8a070', skin: '#a87048' },
  nervous: { top: '#f4f4ee', low: '#26303f', drape: '#b5423a', skin: '#8f5b38' },
  scientist: { top: '#f1f1ec', low: '#2f4a7a', wear: 'skirt', kid: true, longHair: true, glasses: true, skin: '#a87048' },
  adviser: { top: '#f4e8c8', low: '#e4dcc8', wear: 'dhoti', drape: '#d9483c', beard: '#efece4', hair: '#efece4', skin: '#96623e' },
  donor: { top: '#b8322c', low: '#34507a', longHair: true, bag: '#e8e2d0', skin: '#7d4e33' },
} satisfies Record<string, Folk>;

export type StrangerId = keyof typeof LOOKS;
export const strangers = Object.fromEntries(Object.entries(LOOKS).map(([id, look]) => [id, sprite(look)])) as Record<StrangerId, Sprite>;
