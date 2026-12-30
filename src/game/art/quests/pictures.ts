import type { FriendId } from '../../life/social.ts';
import { friendKey, friends, type Neighbour } from '../friends.ts';
import { Pix, type Sprite } from '../pix.ts';

const [W, H] = [132, 84];
/** Who is in it: him, and whoever is close to him, the closest first. */
export interface Company { hero: Sprite; guests: readonly FriendId[] }
type Scene = (p: Pix, company: Company) => void;

const hex = (data: Uint8ClampedArray, at: number): string => '#' + [0, 1, 2].map(i => data[at + i].toString(16).padStart(2, '0')).join('');

/** Somebody facing the camera, by the middle of the feet. */
function stand(p: Pix, sprite: Sprite, x: number, y: number): void {
  const pix = new Pix(sprite.w, sprite.h);
  sprite.draw(pix, 0);
  if (sprite.outline) pix.outline();
  for (let i = 0; i < sprite.w * sprite.h; i++) {
    const alpha = pix.data[i * 4 + 3] / 255;
    if (alpha) p.dot(Math.round(x - sprite.w / 2) + i % sprite.w, y - sprite.h + Math.floor(i / sprite.w), hex(pix.data, i * 4), alpha);
  }
}
const friend = (id: FriendId): Sprite => friends[friendKey(id as Neighbour)];

function bands(p: Pix, colors: readonly string[], to: number): void {
  const tall = Math.ceil(to / colors.length);
  colors.forEach((color, i) => p.rect(0, i * tall, W, Math.min(tall, to - i * tall), color));
}

/** A string of bulbs between two nails, with its own idea of a curve. */
function bulbs(p: Pix, y: number, sag: number): void {
  for (let x = 0; x < W; x++) p.dot(x, y + Math.sin(x / W * Math.PI) * sag, '#2a1d2c');
  for (let x = 6; x < W; x += 13) {
    const at = y + 2 + Math.sin(x / W * Math.PI) * sag;
    p.oval(x, at, 4, 4, '#ffc86a', 0.18);
    p.rect(x, at - 1, 2, 3, '#ffe9b0');
  }
}

/** The tin trunk, from the front. */
function trunk(p: Pix, x: number, y: number): void {
  p.rect(x + 2, y + 19, 38, 2, '#1d1719', 0.3);
  p.box(x, y, 40, 19, '#5f7f8e', '#8fb0bd', '#3a5462');
  p.rect(x, y + 6, 40, 1, '#3a5462');
  for (const at of [x + 4, x + 33]) p.rect(at, y, 2, 19, '#456473');
  p.box(x + 17, y + 5, 6, 5, '#c99a2a', '#f0d060', '#7a5a14');
}

// --- One for the end of every chapter ---

/** Four dark windows and one that is his. Half of it is painted. */
const lane: Scene = p => {
  bands(p, ['#2b2a4a', '#4a3556', '#8a4f5c', '#c9775a'], 34);
  p.rect(0, 26, 34, 58, '#3b3040');
  p.rect(98, 18, 34, 66, '#352b3c');
  p.rect(28, 8, 74, 68, '#7a5a58');
  p.rect(28, 8, 74, 2, '#9a7668');
  p.specks(28, 10, 74, 62, ['#6d4f50', '#866462'], 150, 3);
  for (const [x, y] of [[36, 16], [84, 16], [36, 42], [84, 42]] as const) p.box(x, y, 11, 14, '#2a2233', '#4a3c50', '#1d1719');
  p.oval(65, 27, 17, 17, '#ffb85a', 0.2);
  p.box(56, 16, 19, 20, '#ffd98a', '#fff0c0', '#b8743a');
  p.rect(65, 16, 1, 20, '#7a4a2e');
  p.rect(66, 17, 8, 18, '#8fc4d8');
  p.rect(66, 28, 8, 7, '#6db878');
  p.oval(70, 21, 2, 2, '#fff3d0');
  p.box(57, 52, 17, 24, '#4a2f38', '#6a4550', '#2a1b22');
  p.rect(0, 74, W, 10, '#54424a');
  p.specks(0, 75, W, 9, ['#665058', '#463640'], 90, 8);
  for (const y of [4, 11]) p.line(0, y + 6, W, y, '#1d1420');
  p.oval(66, 79, 24, 3, '#ffb85a', 0.2);
};

/** The high shelf at home. */
const cup: Scene = p => {
  p.rect(0, 0, W, H, '#7fa89a');
  p.specks(0, 0, W, H, ['#88b2a4', '#749c8f'], 260, 4);
  p.rect(0, 70, W, 14, '#5f8478');
  p.box(8, 58, 116, 6, '#8a5636', '#b27a50', '#55331f');
  for (const x of [20, 106]) p.rect(x, 64, 4, 9, '#55331f');
  for (let i = 0; i < 4; i++) p.box(16, 53 - i * 4, 28, 5, '#c4d0da', '#eef4f8', '#7f8d99');
  // The good cup, with everything he sent in it
  for (const [x, y, color] of [[60, 24, '#b9a0c8'], [66, 21, '#a8c0a0'], [71, 25, '#d8b088']] as const) {
    p.rect(x, y, 8, 16, color);
    p.rect(x + 2, y + 2, 4, 5, '#fff3d0');
  }
  p.box(57, 36, 25, 22, '#dfe8ee', '#ffffff', '#93a2ae');
  p.rect(60, 38, 3, 17, '#ffffff');
  p.rect(77, 38, 3, 17, '#a9b7c2');
  p.oval(85, 46, 4, 5, '#93a2ae');
  p.oval(85, 46, 2, 3, '#7fa89a');
  // His glasses, folded
  for (const x of [97, 107]) {
    p.oval(x, 54, 4, 3, '#3a2f2a');
    p.oval(x, 54, 3, 2, '#bcd8d4');
  }
  p.rect(101, 53, 3, 1, '#3a2f2a');
  p.rect(0, 0, W, H, '#ffcf7a', 0.08);
};

/** At the tea stall, on the ninth try. */
const everybody: Scene = (p, { hero, guests }) => {
  bands(p, ['#1d1b38', '#2b2344', '#3d2c4c'], 44);
  for (const [x, tall] of [[0, 24], [22, 17], [92, 20], [114, 28]] as const) p.rect(x, 44 - tall, 20, tall, '#241c30');
  p.box(28, 18, 76, 30, '#8a4a3c', '#b56a50', '#55281f');
  for (let x = 28; x < 104; x += 8) p.rect(x, 14, 4, 7, '#f0c04a');
  for (let x = 32; x < 104; x += 8) p.rect(x, 14, 4, 7, '#c0341f');
  p.rect(0, 46, W, 38, '#5a4650');
  p.oval(66, 66, 56, 13, '#ffb85a', 0.17);
  const row = guests.slice(0, 6).map(friend);
  row.slice(2).forEach((one, i) => stand(p, one, [36, 96, 18, 114][i], 68));
  row.slice(0, 2).forEach((one, i) => stand(p, one, i ? 83 : 49, 74));
  stand(p, hero, 66, 77);
  bulbs(p, 5, 6);
};

/** A trunk seen from above, and two of the same kind in it. */
const twoBooks: Scene = p => {
  p.rect(0, 0, W, H, '#4a2f27');
  p.box(6, 5, 120, 74, '#5f7f8e', '#8fb0bd', '#3a5462');
  p.rect(11, 10, 110, 64, '#2c3f4a');
  for (let y = 10; y < 74; y += 8) p.rect(11, y, 110, 4, y % 16 === 10 ? '#8a3f4a' : '#7a3541');
  for (let x = 15; x < 120; x += 9) p.rect(x, 10, 1, 64, '#c99a2a', 0.35);
  passport(p, 27, 20, ['#6b4a34', '#86624a', '#4a3022'], '#a5803e');
  passport(p, 72, 18, ['#26357a', '#3f52a6', '#17204e'], '#f0c04a');
};

function passport(p: Pix, x: number, y: number, [color, light, dark]: readonly [string, string, string], gold: string): void {
  p.rect(x + 3, y + 3, 33, 44, '#1d1719', 0.45);
  p.box(x, y, 33, 44, color, light, dark);
  p.rect(x + 1, y + 1, 2, 42, dark);
  p.oval(x + 17, y + 17, 7, 7, gold);
  p.oval(x + 17, y + 17, 5, 5, color);
  p.oval(x + 17, y + 17, 2, 2, gold);
  p.rect(x + 8, y + 31, 19, 2, gold);
  p.rect(x + 11, y + 36, 13, 1, gold);
}

/** A road between two rows of trees, one summer. The small one is steering. */
const steering: Scene = p => {
  bands(p, ['#8fc0c8', '#b8d2bc', '#ecd79a'], 40);
  p.oval(104, 16, 8, 8, '#fff0b8');
  for (const [x, y, size] of [[8, 30, 15], [32, 34, 10], [98, 34, 10], [124, 30, 15]] as const) {
    p.rect(x - 1, y, 3, 22, '#6b4a34');
    p.oval(x, y - 3, size, size - 3, '#5f8a4a');
    p.oval(x - 3, y - 7, Math.round(size / 2), Math.round(size / 2) - 1, '#7fa85a');
  }
  p.rect(0, 46, W, 38, '#c8a86a');
  p.specks(0, 46, W, 38, ['#b8965a', '#d8bc80'], 240, 6);
  p.rect(0, 62, W, 14, '#7f7a70');
  p.oval(66, 75, 30, 2, '#1d1719', 0.3);
  // The scooter, from the side, in the green it had when it was new
  for (const x of [44, 88]) {
    p.oval(x, 69, 6, 6, '#23262c');
    p.oval(x, 69, 2, 2, '#c4d0da');
  }
  p.oval(49, 61, 11, 6, '#5f9a86');
  p.rect(42, 54, 24, 4, '#4a2b1b');
  p.rect(60, 65, 24, 3, '#4a7d6c');
  p.line(80, 66, 86, 44, '#5f9a86');
  p.line(81, 66, 87, 44, '#5f9a86');
  p.line(82, 66, 88, 44, '#4a7d6c');
  p.rect(82, 42, 9, 2, '#c4d0da');
  p.oval(90, 47, 2, 2, '#fff3d0');
  rider(p);
};

function rider(p: Pix): void {
  p.box(49, 32, 13, 23, '#efe6cf', '#fffaf0', '#c8bca0');
  p.line(60, 36, 82, 43, '#efe6cf');
  p.line(60, 37, 82, 44, '#c8bca0');
  p.rect(56, 53, 13, 5, '#59493a');
  p.rect(66, 55, 4, 11, '#59493a');
  p.oval(56, 26, 5, 6, '#a87048');
  p.rect(51, 19, 11, 5, '#2a211f');
  p.rect(60, 28, 3, 1, '#2a211f');
  // Four years old
  p.box(70, 42, 9, 14, '#d8434a', '#f0686a', '#9a2a34');
  p.line(77, 46, 84, 43, '#a87048');
  p.oval(75, 37, 4, 5, '#b97f56');
  p.rect(71, 31, 9, 3, '#2a211f');
  p.rect(72, 55, 3, 10, '#34507a');
  p.line(85, 42, 87, 36, '#8f9da2');
  p.oval(87, 34, 2, 2, '#dfe8ee');
}

/** Fourteen floors up, after everybody else has gone. */
const upstairs: Scene = (p, { hero }) => {
  p.rect(0, 0, W, H, '#33424d');
  p.rect(8, 6, 116, 42, '#141a34');
  for (let i = 0; i < 9; i++) {
    const [x, tall] = [8 + i * 13, 12 + i * 37 % 22];
    p.rect(x, 48 - tall, 11, tall, i % 2 ? '#222a4a' : '#1b2240');
    p.specks(x + 1, 50 - tall, 9, tall - 3, ['#ffd98a', '#f0a13c', '#8fc4d8'], 7, i + 3);
  }
  for (const x of [8, 46, 85, 123]) p.rect(x, 6, 2, 42, '#59707c');
  p.rect(8, 47, 116, 2, '#59707c');
  p.rect(0, 58, W, 26, '#4a3f44');
  p.specks(0, 58, W, 26, ['#544850', '#41373c'], 90, 9);
  stand(p, friends['person-out-imran'], 84, 75);
  stand(p, hero, 34, 76);
  p.box(48, 57, 26, 4, '#b27a50', '#d89a6a', '#7a4a2e');
  for (const x of [49, 71]) p.rect(x, 61, 2, 15, '#7a4a2e');
  p.box(53, 46, 14, 10, '#23262c', '#59606b', '#17191e');
  p.rect(54, 47, 12, 8, '#8fd0c0');
  p.box(69, 53, 3, 4, '#fff3d0', '#ffffff', '#c8bca0');
  p.box(104, 52, 20, 22, '#c4d0da', '#eef4f8', '#7f8d99');
  p.rect(107, 57, 14, 2, '#59606b');
  p.rect(108, 49, 11, 4, '#ffffff');
};

/** Morning on an empty wall. The nail holds, and nothing on it is straight. */
const nail: Scene = p => {
  p.rect(0, 0, W, H, '#e3c9a0');
  p.specks(0, 0, W, 62, ['#d9bd92', '#ebd4ae'], 260, 7);
  for (let y = 4; y < 56; y++) p.rect(66 + Math.round(y / 3), y, 40, 1, '#fff0c0', 0.6);
  for (let y = 4; y < 56; y++) p.rect(85 + Math.round(y / 3), y, 2, 1, '#e3c9a0');
  p.rect(0, 62, W, 22, '#a86a48');
  for (let x = 0; x < W; x += 22) p.line(x, 62, x - 8, 83, '#8a5236');
  p.rect(0, 60, W, 2, '#8a5636');
  p.rect(46, 9, 2, 3, '#59606b');
  p.line(47, 11, 37, 17, '#59606b');
  p.line(47, 11, 59, 16, '#59606b');
  for (let y = 0; y < 34; y++) {
    const lean = Math.round(y / 11);
    p.rect(34 - lean, 17 + y, 28, 1, y < 12 ? '#c0341f' : '#fffaf0');
    if (y > 14 && y % 4 === 0) for (let i = 0; i < 6; i++) p.rect(37 - lean + i * 4, 17 + y, 2, 2, i === 5 ? '#c0341f' : '#59606b');
  }
  p.oval(47, 23, 4, 4, '#f0c04a');
  trunk(p, 78, 52);
  p.line(20, 76, 38, 72, '#8a5636');
  p.line(20, 77, 38, 73, '#6b4327');
  p.box(35, 68, 6, 9, '#59606b', '#93a2ae', '#33383f');
};

/** Everybody he has, and one place on the trunk. */
const table: Scene = (p, { hero, guests }) => {
  p.rect(0, 0, W, H, '#8a5a48');
  p.specks(0, 0, W, 50, ['#93624f', '#805241'], 200, 2);
  p.box(8, 12, 22, 24, '#1b2240', '#59707c', '#141a34');
  p.specks(10, 14, 18, 20, ['#ffd98a', '#8fc4d8'], 14, 5);
  p.box(108, 13, 13, 17, '#fffaf0', '#ffffff', '#c8bca0');
  p.rect(108, 13, 13, 6, '#c0341f');
  p.rect(0, 50, W, 34, '#6b4034');
  p.oval(66, 46, 60, 26, '#ffc86a', 0.16);
  const places = [66, 44, 88, 24, 108, 8];
  guests.slice(0, 6).forEach((id, i) => stand(p, friend(id), places[i], i > 2 ? 57 : 55));
  p.box(12, 50, 108, 9, '#f4e6c8', '#fffaf0', '#c9ae84');
  p.rect(12, 59, 108, 5, '#c9ae84');
  for (let x = 18; x < 116; x += 17) {
    p.oval(x + 3, 54, 6, 2, '#c4d0da');
    p.oval(x + 3, 54, 4, 1, x % 2 ? '#f0a13c' : '#6db878');
  }
  for (const x of [16, 112]) p.rect(x, 64, 3, 12, '#55331f');
  trunk(p, 46, 64);
  stand(p, hero, 66, 73);
  bulbs(p, 2, 6);
};

const SCENES: Record<string, Scene> = { lane, way: cup, people: everybody, papers: twoBooks, wheels: steering, up: upstairs, walls: nail, dinner: table };

/** The picture that a chapter leaves behind. */
export const keepsake = (chapter: string, company: Company): Sprite => ({ w: W, h: H, draw: p => SCENES[chapter](p, company) });
