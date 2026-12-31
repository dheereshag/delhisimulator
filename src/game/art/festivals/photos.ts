import type { FestivalId } from '../../calendar.ts';
import type { Photograph } from '../../life/festivals.ts';
import { props, POWDER } from '../festivals.ts';
import { family, friendKey, friends, type Neighbour } from '../friends.ts';
import { folk, POSE, type FolkId } from '../landmarks/folk.ts';
import { Pix, type Sprite } from '../pix.ts';

/** The picture, and the white paper round it. */
const [W, H, EDGE, FOOT] = [108, 70, 4, 9];
/** Where feet stand in front, and one row further back. */
const [FRONT, BACK] = [63, 55];

/** Who is in it, and what they had to show for it. */
interface Shot { hero: Sprite; friends: readonly Sprite[]; year: number; won: boolean }
type Scene = (p: Pix, shot: Shot) => void;

/** One frame of a sprite, by the middle of its feet. */
function stamp(p: Pix, sprite: Sprite, x: number, y: number, frame = 0): void {
  const pix = new Pix(sprite.w, sprite.h);
  sprite.draw(pix, frame);
  if (sprite.outline) pix.outline();
  const [left, top] = [Math.round(x - sprite.w / 2), y - sprite.h];
  for (let i = 0; i < sprite.w * sprite.h; i++) {
    const alpha = pix.data[i * 4 + 3] / 255;
    if (alpha) p.dot(left + i % sprite.w, top + Math.floor(i / sprite.w), hex(pix.data, i * 4), alpha);
  }
}

const hex = (data: Uint8ClampedArray, at: number): string => '#' + [0, 1, 2].map(i => data[at + i].toString(16).padStart(2, '0')).join('');

function sky(p: Pix, bands: readonly string[], to = H): void {
  const tall = Math.ceil(to / bands.length);
  for (const [i, color] of bands.entries()) p.rect(0, i * tall, W, Math.min(tall, to - i * tall), color);
}

/** Strangers in the back row, different ones every year. */
function crowd(p: Pix, year: number, who: readonly FolkId[], places: readonly number[], pose: number, y = BACK): void {
  for (const [i, x] of places.entries()) stamp(p, folk[who[(i + year * 2) % who.length]], x, y - i % 2 * 2, pose);
}

/** Friends to both sides of him, and him in the middle. */
function group(p: Pix, { hero, friends: guests }: Shot, middle = W / 2, y = FRONT): void {
  for (const [i, guest] of guests.slice(0, 4).entries()) stamp(p, guest, middle + (i % 2 ? 1 : -1) * (16 + Math.floor(i / 2) * 15), y - Math.floor(i / 2) * 3);
  stamp(p, hero, middle, y + 1);
}

function burst(p: Pix, x: number, y: number, color: string, reach: number): void {
  for (let i = 0; i < 40; i++) {
    const [angle, far] = [i * 2.4, reach * Math.sqrt((i + 1) / 40)];
    p.dot(x + Math.cos(angle) * far, y + Math.sin(angle) * far, i % 6 ? color : '#fff8e0', 1 - far / reach * 0.4);
  }
}

function kite(p: Pix, x: number, y: number, color: string): void {
  for (let i = -3; i <= 3; i++) p.rect(x - 3 + Math.abs(i), y + i, 7 - 2 * Math.abs(i), 1, color);
  p.line(x, y + 4, x + 5, y + 22, '#f4f0e6', 0.5);
}

const EVERYBODY: readonly FolkId[] = ['sareeRed', 'uncle', 'salwar', 'sardar', 'student', 'hijab', 'kurta', 'sareeGreen'];

/** A shop sign in somebody's own idea of lettering. */
function sign(p: Pix, x: number, y: number, words: string, paper: string, ink: string): void {
  p.rect(x, y, words.length * 4 + 5, 11, '#2a2326');
  p.rect(x + 1, y + 1, words.length * 4 + 3, 9, paper);
  p.text(x + 3, y + 3, words, ink);
}

const SCENES: Record<FestivalId, Scene> = {
  diwali: (p, shot) => {
    sky(p, ['#12142e', '#1b1a3a', '#2a2148', '#3a2a50'], 44);
    burst(p, 24, 14, POWDER[(shot.year * 2) % 7], 13);
    burst(p, 84, 11, POWDER[(shot.year * 3 + 1) % 7], 10);
    p.rect(0, 40, W, 30, '#4a3a48');
    for (let y = 42; y < H; y += 7) for (let x = y % 2 * 6; x < W; x += 14) p.rect(x, y, 13, 6, '#54424e');
    for (const x of [22, 84]) stamp(p, props.string, x, 40, 1 + shot.year % 2);
    crowd(p, shot.year, EVERYBODY, [12, 97], POSE.cheer);
    p.oval(W / 2, 62, 46, 9, '#ff9a3a', 0.2);
    group(p, shot);
    for (let x = 6; x < W; x += 12) stamp(p, props.lamp, x, 69, 1 + x % 2);
  },
  /** Nobody takes photographs in there. It is a page out of his notebook. */
  gurpurab: (p, { year }) => {
    const ink = '#35508f';
    p.rect(0, 0, W, H, '#f8f2de');
    for (let y = 9; y < H; y += 8) p.rect(0, y, W, 1, '#bcd0dc');
    p.rect(9, 0, 1, H, '#e0989a');
    for (let i = 0; i < 6; i++) {
      const [x, y] = [24 + i % 3 * 31 + (i > 2 ? 6 : 0), i > 2 ? 52 : 20];
      ring(p, x, y, 10 - (i + year) % 3, 6 + (i * year) % 3, ink);
      hand(p, x + 9, y + 4, i % 2 ? 1 : -1, ink);
    }
  },
  lohri: (p, shot) => {
    sky(p, ['#10122a', '#191a36', '#28203c'], 40);
    p.rect(0, 40, W, 30, '#3a3428');
    for (const [rx, ry, alpha] of [[50, 30, 0.16], [36, 24, 0.2], [24, 18, 0.24]] as const) p.oval(W / 2, 40, rx, ry, '#ff8a2a', alpha);
    crowd(p, shot.year, EVERYBODY, [9, 24, 84, 99], POSE.clap);
    stamp(p, props.woodpile, W / 2, 52, 3);
    stamp(p, props.bonfire, W / 2, 52, shot.year % 8);
    for (let i = 0; i < 16; i++) p.dot(W / 2 + Math.sin(i * 5) * 24, 34 - i * 2, i % 2 ? '#ffb03a' : '#ff7a2a');
    group(p, shot, 41, 68);
    stamp(p, folk.sardarElder, 94, 68);
    stamp(p, props.dhol, 94, 63);
  },
  holi: (p, shot) => {
    sky(p, ['#a8d8ec', '#c4e6ec', '#e0eee0'], 34);
    p.rect(0, 34, W, 36, '#8aa85a');
    crowd(p, shot.year, EVERYBODY, [10, 26, 82, 98], POSE.cheer);
    group(p, shot);
    for (let i = 0; i < 26; i++) p.oval((i * 41 + shot.year * 13) % W, 14 + (i * 23 + shot.year * 5) % 54, 3 + i % 4, 2 + i % 3, POWDER[i % 7], 0.42);
    for (let i = 0; i < 90; i++) p.dot((i * 37) % W, 8 + (i * 29) % 60, POWDER[(i + shot.year) % 7], 0.9);
  },
  league: (p, shot) => {
    sky(p, ['#f0b070', '#f4c888', '#f8dca8'], 32);
    p.rect(0, 32, W, 38, '#b89a62');
    p.rect(0, 28, W, 6, '#8a6a4a');
    for (const x of [14, 94]) stamp(p, props.bunting, x, 18);
    crowd(p, shot.year, ['student', 'boy', 'sardar', 'schoolboy', 'patkaBoy', 'jogger'], [10, 24, 40, 68, 84, 98], POSE.cheer);
    group(p, shot);
    if (shot.won) return stamp(p, props.cup, W / 2, 41);
    // The lid. The rest has gone home to Sector 9.
    p.oval(W / 2, 37, 6, 2, '#8f5a14');
    p.oval(W / 2, 36, 5, 2, '#ffe08a');
    p.rect(W / 2 - 1, 32, 2, 2, '#d99a2b');
  },
  eid: (p, shot) => {
    sky(p, ['#a8dcd8', '#c8e8d8'], 26);
    p.rect(0, 26, W, 44, '#6fa052');
    stamp(p, props.canopy, 27, 52);
    stamp(p, props.pot, 27, 48);
    stamp(p, folk.hijab, 9, 50);
    crowd(p, shot.year, ['uncle', 'salwar', 'kurta', 'sareeRed'], [60, 78, 96], POSE.sit, 40);
    stamp(p, props.cloth, 78, 63);
    group(p, shot, 41, 66);
  },
  rakhi: (p, shot) => {
    p.rect(0, 0, W, 52, '#c8926a');
    for (let y = 0; y < 52; y += 6) p.rect(0, y, W, 1, '#b8805a');
    sign(p, 4, 6, 'TEA', '#f0c84a', '#8a2f2a');
    sign(p, 27, 3, 'FIXED PRICE ISH', '#3f7a6a', '#fff8e7');
    sign(p, 82, 20, 'GOOD', '#c43c4a', '#ffe9a0');
    sign(p, 6, 21, 'NO', '#fff8e7', '#a8322b');
    p.rect(24, 24, 16, 28, '#5a3a34');
    p.rect(0, 52, W, 18, '#9a8f84');
    stamp(p, shot.hero, 46, FRONT + 1);
    stamp(p, family.guddi, 63, FRONT, shot.year % 2 ? 0 : 9);
    stamp(p, props.suitcase, 80, FRONT + 1);
    p.line(50, FRONT - 9, 59, FRONT - 9, '#d8303c');
  },
  independence: (p, shot) => {
    sky(p, ['#5fa8d8', '#84c0e0', '#acd8ea', '#d0e8ea'], 48);
    for (const [i, [x, y]] of [[16, 9], [34, 20], [92, 12], [100, 30], [8, 30]].entries()) kite(p, x, y, POWDER[(i + shot.year) % 7]);
    for (const [i, x] of [0, 14, 30, 74, 90].entries()) p.rect(x, 40 + i % 3 * 2, 14, 10, ['#b08a6a', '#a87a6a', '#8f8a80'][i % 3]);
    p.rect(0, 48, W, 22, '#b8a48c');
    p.rect(0, 47, W, 3, '#d8c8b0');
    stamp(p, props.pole, 66, 62);
    stamp(p, props.flag, 83, 24, shot.year % 4);
    crowd(p, shot.year, ['schoolgirl', 'sareeCardigan', 'boy', 'uncle'], [12, 90], POSE.cheer, 60);
    group(p, shot, 42);
  },
};

function ring(p: Pix, x: number, y: number, rx: number, ry: number, color: string): void {
  for (let i = 0; i < 60; i++) p.dot(x + Math.cos(i / 60 * 6.28) * rx, y + Math.sin(i / 60 * 6.28) * ry, color);
}

/** Four fingers, a thumb and a sleeve, by somebody who was tired. */
function hand(p: Pix, x: number, y: number, way: number, color: string): void {
  for (let i = 0; i < 4; i++) {
    const tip = x - way * (6 - i % 2);
    p.line(x, y + i * 2, tip, y + i * 2, color);
    p.dot(tip - way, y + i * 2 + 1, color);
  }
  p.line(x, y + 8, x - way * 5, y + 8, color);
  p.line(x, y - 2, x - way * 3, y - 5, color);
  p.line(x + way, y - 2, x + way * 9, y + 1, color);
  p.line(x + way, y + 9, x + way * 9, y + 9, color);
}

/** What somebody kept for him, on a step, under a steel lid. */
const plate: Scene = (p, { year }) => {
  p.rect(0, 0, W, 40, '#6a8a78');
  p.rect(0, 40, W, 30, '#a89a88');
  p.rect(0, 40, W, 2, '#c8bca8');
  p.oval(W / 2, 53, 25, 8, '#5f6a78');
  p.oval(W / 2, 51, 25, 8, '#c4d0da');
  p.oval(W / 2, 51, 20, 6, '#eef4f8');
  for (let i = 0; i < 4; i++) p.oval(W / 2 - 11 + i * 7, 50 + i % 2 * 2, 3, 3, POWDER[(i + year) % 3]);
  stamp(p, props.lamp, 88, 60, 1);
  stamp(p, props.marigolds, 25, 14);
  stamp(p, props.marigolds, 83, 14);
};

/** What a photograph needs to know of the evening. */
export type Evening = Pick<Photograph, 'festival' | 'year' | 'with' | 'late'>;

/** The photograph itself: him as he is, whoever came, and paper round it. */
export function photograph({ festival, year, with: company, late }: Evening, hero: Sprite, won: boolean): Sprite {
  const guests = company.filter((id): id is Neighbour => friendKey(id as Neighbour) in friends).map(id => friends[friendKey(id)]);
  const scene = late ? plate : SCENES[festival as FestivalId];
  return {
    w: W + EDGE * 2, h: H + EDGE + FOOT,
    draw: p => {
      const picture = new Pix(W, H);
      scene(picture, { hero, friends: guests, year, won });
      p.rect(0, 0, W + EDGE * 2, H + EDGE + FOOT, '#fffdf4');
      for (let i = 0; i < W * H; i++) p.dot(EDGE + i % W, EDGE + Math.floor(i / W), hex(picture.data, i * 4));
    },
  };
}
