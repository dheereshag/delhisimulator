import { bricks, INK, pot } from '../../art/landmarks/kit.ts';
import type { Pix, Sprite } from '../../art/pix.ts';
import { terraceProps } from '../../art/terrace/props.ts';
import { stamp } from '../../art/terrace/roof.ts';
import { HOME } from './match.ts';
import { SKY } from './flight.ts';

/** The strip of roofs at the bottom of the sky, and rows inside it. */
export const STRIP = { top: 640, floor: 62, wall: 84 } as const;
const H = SKY.h - STRIP.top;

interface House { from: number; to: number; wall: string; light: string; dark: string; floor: string }

const HOUSES: readonly House[] = [
  { from: 0, to: 112, wall: '#a8b7c4', light: '#cddae4', dark: '#74838f', floor: '#a39a8c' },
  { from: 116, to: 296, wall: '#d99a86', light: '#f2bda8', dark: '#a86a58', floor: '#b9a08c' },
  { from: 300, to: 440, wall: '#d8c79c', light: '#f3e6c2', dark: '#a49168', floor: '#b8a890' },
  { from: 444, to: 576, wall: '#a9b98c', light: '#cbd9ac', dark: '#7a8a60', floor: '#aca08c' },
  { from: 580, to: 768, wall: '#e0b96a', light: '#f8dc9c', dark: '#a9843c', floor: '#b8a58a' },
  { from: 772, to: 966, wall: '#c98aa0', light: '#e8b4c4', dark: '#945c70', floor: '#b3a094' },
  { from: 970, to: 1080, wall: '#9ab8b0', light: '#c4dcd4', dark: '#6a8880', floor: '#a59c8e' },
];

function roofOf(p: Pix, { from, to, light, wall, dark, floor }: House): void {
  const w = to - from;
  p.rect(from, 40, w, 12, INK);
  p.rect(from + 1, 41, w - 2, 1, light);
  p.rect(from + 1, 42, w - 2, 10, wall);
  p.rect(from + 1, 51, w - 2, 1, dark);
  p.rect(from, 52, w, STRIP.wall - 52, floor);
  p.rect(from, 52, w, 2, INK, 0.25);
  p.specks(from, 54, w, STRIP.wall - 54, [dark, '#8d8272', '#d8ccb4'], w, from + 5, 0.5);
}

/** The side of the house that looks at the lane: windows, a balcony, somebody’s bedsheet. */
function frontOf(p: Pix, { from, to, light, wall, dark }: House): void {
  const w = to - from;
  p.rect(from, 0, w, H - STRIP.wall, INK);
  p.rect(from + 1, 1, w - 2, 3, light);
  p.rect(from + 1, 4, w - 2, H, wall);
  p.rect(from + 1, 4, w - 2, 1, dark);
  for (let x = from + 12; x < to - 16; x += 26) {
    p.rect(x, 12, 13, 15, INK);
    p.rect(x + 1, 13, 11, 13, (x * 7) % 3 ? '#3a4a5c' : '#ffd98a');
    p.rect(x + 6, 13, 1, 13, dark);
    p.rect(x - 1, 27, 15, 2, light);
  }
  p.specks(from + 1, 5, w - 2, 30, [dark], Math.round(w / 6), from + 9, 0.5);
}

function clutter(p: Pix): void {
  const { tank, junk, aerial, chair, charpai } = terraceProps;
  for (const x of [28, 140, 322, 470, 604, 796, 998]) stamp(p, tank, x, 62);
  for (const x of [92, 280, 742, 1050]) stamp(p, aerial, x, 58);
  stamp(p, terraceProps['dish-1'], 62, 66);
  stamp(p, terraceProps['dish-0'], 556, 66);
  stamp(p, terraceProps['dish-2'], 940, 66);
  stamp(p, junk, 256, 80);
  stamp(p, chair, 712, 76);
  stamp(p, charpai, 912, 80, 1);
  stamp(p, chair, 540, 78);
  for (const [x, flower] of [[172, '#ff6d92'], [182, '#ffc64a'], [640, '#ffffff'], [826, undefined], [836, '#ff6d92']] as const) pot(p, x, 76, '#4f8245', flower);
}

/** Behind the people. */
export const roofsBack: Sprite = {
  w: SKY.w, h: H,
  draw: (p) => {
    for (const house of HOUSES) roofOf(p, house);
    clutter(p);
    // Fourteen roofs have wires in common and no idea whose is whose.
    for (let x = 0; x < SKY.w; x++) p.dot(x, 30 + Math.sin((x % 190) / 190 * Math.PI) * 11, INK, 0.75);
  },
};

/** The walls in front of them, from STRIP.wall down. */
export const roofsFront: Sprite = {
  w: SKY.w, h: H - STRIP.wall,
  draw: (p) => { for (const house of HOUSES) frontOf(p, house); },
};

const OURS = { w: 190, h: 34 } as const;
/** His own corner of the PG roof, nearest to us. */
export const ourRoof: Sprite = {
  w: OURS.w, h: OURS.h,
  draw: (p) => {
    p.rect(0, 0, OURS.w, OURS.h, INK);
    p.rect(1, 1, OURS.w - 2, 4, '#fbeec6');
    p.rect(1, 5, OURS.w - 2, 1, '#a88f5e');
    p.rect(1, 6, OURS.w - 2, 5, '#e2cf9c');
    p.rect(1, 11, OURS.w - 2, OURS.h, '#b3a38d');
    p.rect(1, 11, OURS.w - 2, 2, INK, 0.3);
    p.specks(1, 13, OURS.w - 2, 20, ['#c2b39c', '#a49480', '#978772'], 420, 3, 0.7);
    bricks(p, 22, 6, 14, 5, '#a5583a', '#7c4030', '#c97a55');
  },
};

export const OUR_ROOF = { x: HOME.x, bottom: SKY.h } as const;
export const THEIR_FEET = STRIP.top + STRIP.wall + 6;
