import { bricks, INK, pot } from '../landmarks/kit.ts';
import { render, type Pix, type Sprite } from '../pix.ts';
import { terraceProps } from './props.ts';

/** Measured from the top left corner of the stage. */
export const ROOF = {
  w: 520, h: 300,
  /** Rows: the neighbours' floors, the lane between, our wall, our floor, and the wall nearest to us. */
  far: 98, theirs: 128, lane: 139, wall: 147, floor: 164, front: 288,
  side: 11,
} as const;

/** Copies one frame of a finished sprite into a bigger picture, by the middle of its feet. */
export function stamp(p: Pix, sprite: Sprite, x: number, y: number, frame = 0): void {
  const pix = render(sprite);
  const left = Math.round(x - sprite.w / 2);
  for (let j = 0; j < sprite.h; j++) {
    for (let i = 0; i < sprite.w; i++) {
      const k = (j * pix.w + frame * sprite.w + i) * 4;
      if (pix.data[k + 3]) p.dot(left + i, y - sprite.h + j, '#' + ((1 << 24) | (pix.data[k] << 16) | (pix.data[k + 1] << 8) | pix.data[k + 2]).toString(16).slice(1), pix.data[k + 3] / 255);
    }
  }
}

interface House { x: number; w: number; wall: string; light: string; dark: string; floor: string }

const HOUSES: readonly House[] = [
  { x: 0, w: 154, wall: '#d99a86', light: '#f2bda8', dark: '#a86a58', floor: '#b9a08c' },
  { x: 158, w: 172, wall: '#a9b98c', light: '#cbd9ac', dark: '#7a8a60', floor: '#aca08c' },
  { x: 334, w: 186, wall: '#d8c79c', light: '#f3e6c2', dark: '#a49168', floor: '#b8a890' },
];

/** A roof across the lane: its back wall, its floor and the wall it shows us. */
function house(p: Pix, { x, w, wall, light, dark, floor }: House): void {
  const { far, theirs, lane } = ROOF;
  p.rect(x, far - 2, w, lane - far + 2, INK);
  p.rect(x + 1, far, w - 2, 8, wall);
  p.rect(x + 1, far - 1, w - 2, 1, light);
  p.rect(x + 1, far + 7, w - 2, 1, dark);
  p.rect(x + 1, far + 8, w - 2, theirs - far - 8, floor);
  p.rect(x + 1, far + 8, w - 2, 2, INK, 0.22);
  p.specks(x + 2, far + 10, w - 4, theirs - far - 11, [dark, '#8d8272', '#d8ccb4'], Math.round(w * 0.5), x + 3, 0.6);
  for (const sx of [x + 1, x + w - 5]) {
    p.rect(sx, far, 4, theirs - far, wall);
    p.rect(sx, far, 1, theirs - far, light);
    p.rect(sx + 3, far + 1, 1, theirs - far, dark);
  }
  p.rect(x + 1, theirs, w - 2, 3, light);
  p.rect(x + 1, theirs + 3, w - 2, lane - theirs - 3, wall);
  p.rect(x + 1, theirs + 3, w - 2, 1, dark);
  for (let i = 0; i < w - 14; i += 11) p.rect(x + 7 + i, theirs + 6, 5, 3, dark, 0.8);
  p.specks(x + 2, theirs + 4, w - 4, 7, ['#6f5a4c'], Math.round(w / 9), x + 1, 0.5);
}

/** A wire cage, and the reason Sharma ji is late for everything. */
function loft(p: Pix, x: number, y: number): void {
  p.box(x, y - 17, 30, 17, '#7a4a2b', '#a26a42', '#4c2b19');
  p.rect(x + 2, y - 15, 26, 11, '#2c2420');
  for (let i = 0; i < 26; i += 3) p.rect(x + 2 + i, y - 15, 1, 11, '#8b9299', 0.7);
  p.rect(x + 2, y - 10, 26, 1, '#a26a42');
  for (const [dx, dy] of [[5, 12], [14, 12], [21, 7], [9, 7]]) {
    p.rect(x + dx, y - dy, 4, 2, '#aab3c0');
    p.dot(x + dx + 4, y - dy - 1, '#6b7486');
  }
}

function theirThings(p: Pix): void {
  const { theirs, far } = ROOF;
  const { tank, aerial } = terraceProps;
  stamp(p, tank, 24, far + 14);
  stamp(p, aerial, 142, far + 10);
  p.rect(62, far + 1, 1, 6, '#ffffff', 0.8);
  p.rect(65, far + 1, 1, 6, '#ffffff', 0.8);
  p.rect(68, far + 1, 1, 6, '#ffffff', 0.8);
  loft(p, 170, theirs - 8);
  stamp(p, tank, 312, far + 14);
  stamp(p, terraceProps['dish-1'], 288, far + 16);
  stamp(p, tank, 494, far + 14);
  for (const [x, flower] of [[346, '#ff6d92'], [356, undefined], [366, '#ffc64a'], [470, '#ffffff']] as const) pot(p, x, theirs - 9, '#4f8245', flower);
  stamp(p, terraceProps.chair, 452, theirs - 2);
}

/** A lane so narrow that sugar is borrowed across it. */
function lane(p: Pix): void {
  p.rect(0, ROOF.lane, ROOF.w, ROOF.wall - ROOF.lane, '#241d26');
  p.rect(0, ROOF.lane, ROOF.w, 2, '#15111a');
  for (let x = 6; x < ROOF.w; x += 37) p.rect(x, ROOF.lane + 3, 9 + (x % 7), 1, '#3a2f3c');
}

const LIME = { face: '#e2cf9c', light: '#fbeec6', dark: '#a88f5e', stain: '#7c7f5c' } as const;

function backWall(p: Pix): void {
  const { w, wall, floor } = ROOF;
  p.rect(0, wall - 1, w, 1, INK);
  p.rect(0, wall, w, 5, LIME.light);
  p.rect(0, wall + 4, w, 1, '#d8c28a');
  p.rect(0, wall + 5, w, floor - wall - 5, LIME.face);
  p.rect(0, wall + 5, w, 1, LIME.dark);
  p.rect(0, floor - 3, w, 3, '#b7a071');
  // Damp climbs from the floor and runs down from every crack.
  for (let i = 0; i < 30; i++) {
    const x = (i * 97) % w;
    p.rect(x, floor - 3 - (i % 4), 7 + (i % 9), 2 + (i % 4), LIME.stain, 0.35);
    if (i % 3 === 0) p.rect(x + 4, wall + 1, 2, 6 + (i % 5), LIME.stain, 0.35);
  }
  bricks(p, 238, wall + 6, 21, 8, '#a5583a', '#7c4030', '#c97a55');
  bricks(p, 404, wall + 7, 13, 6, '#a5583a', '#7c4030', '#c97a55');
  for (const [x, text] of [[120, 'BLOCK C'], [300, 'A7'], [436, 'P LOVES CHOWMEIN']] as const) p.text(x, wall + 8, text, '#9a8350');
  p.rect(0, floor, w, 1, '#54483c');
}

/** Cement in panels, patched three times by three different cousins. */
function floor(p: Pix): void {
  const { w, h, floor: top } = ROOF;
  p.rect(0, top, w, h - top, '#b3a38d');
  p.specks(0, top, w, h - top, ['#c2b39c', '#a49480', '#978772', '#cbbda6'], 5200, 9, 0.7);
  for (let x = 74; x < w; x += 74) p.rect(x, top, 1, h - top, '#8d7e6a');
  for (let y = top + 41; y < h; y += 41) {
    p.rect(0, y, w, 1, '#8d7e6a');
    p.rect(0, y + 1, w, 1, '#c2b39c');
  }
  p.rect(224, 208, 60, 36, '#a99c8c');
  p.rect(224, 208, 60, 1, '#c9bda9');
  p.specks(224, 208, 60, 36, ['#968a7a', '#bdb1a0'], 160, 4);
  crack(p, 330, 172, 40, 3);
  crack(p, 180, 250, 52, 8);
  crack(p, 420, 238, 34, 5);
  mosaic(p, 382, 252, 92, 30);
  hopscotch(p, 246, 252);
}

function crack(p: Pix, x: number, y: number, length: number, seed: number): void {
  for (let i = 0; i < length; i++) {
    const dy = Math.round(Math.sin(i * 0.4 + seed) * 2 + Math.sin(i * 0.13 * seed) * 3);
    p.dot(x + i, y + dy + i * 0.35, '#6f6252');
    if (i % 7 === 0) p.dot(x + i + 1, y + dy + i * 0.35 + 1, '#6f6252');
  }
}

/** Broken bathroom tiles, laid against the heat. */
function mosaic(p: Pix, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, '#cfc7b8');
  const colors = ['#f4f0e6', '#e9e2d0', '#bcd4dc', '#e8c0b0', '#d8e0c0', '#f7f7f2'];
  for (let j = 0; j < h - 2; j += 4) {
    for (let i = (j / 4) % 2 ? 1 : 3; i < w - 4; i += 5) p.rect(x + i, y + j + 1, 3 + ((i * 7 + j) % 2), 3, colors[(i * 13 + j * 7) % colors.length]);
  }
  p.rect(x, y, w, 1, '#8d7e6a');
  p.rect(x, y, 1, h, '#8d7e6a');
}

/** Chalk. It rains and they draw it again. */
function hopscotch(p: Pix, x: number, y: number): void {
  const square = (dx: number, dy: number, n: string): void => {
    p.rect(x + dx, y + dy, 12, 1, '#f3efe4', 0.75);
    p.rect(x + dx, y + dy + 10, 12, 1, '#f3efe4', 0.75);
    p.rect(x + dx, y + dy, 1, 11, '#f3efe4', 0.75);
    p.rect(x + dx + 12, y + dy, 1, 11, '#f3efe4', 0.75);
    p.text(x + dx + 5, y + dy + 3, n, '#f3efe4');
  };
  [[0, 5, '1'], [12, 5, '2'], [24, 0, '3'], [24, 10, '4'], [36, 5, '5'], [48, 0, '6'], [48, 10, '7'], [60, 5, '8']].forEach(([dx, dy, n]) => square(dx as number, dy as number, n as string));
}

function sideWalls(p: Pix): void {
  const { w, h, wall, floor: top, side } = ROOF;
  for (const x of [0, w - side]) {
    p.rect(x, wall, side, h - wall, LIME.light);
    p.rect(x + (x ? 0 : side - 1), wall, 1, h - wall, INK);
    p.rect(x + (x ? 1 : side - 3), wall, 2, h - wall, '#cdb77f');
    p.specks(x, wall, side, h - wall, ['#d8c28a', LIME.stain], 90, x + 2, 0.6);
  }
  // Morning or evening, the west wall keeps a strip of the floor cool.
  p.rect(side, top + 1, 9, h - top, INK, 0.14);
  p.rect(side, top + 1, 5, h - top, INK, 0.1);
  p.rect(side, top + 1, w - side * 2, 4, INK, 0.16);
}

/** Everything flat. The sky shows through above it. */
export const roof: Sprite = {
  w: ROOF.w, h: ROOF.h,
  draw: (p) => {
    HOUSES.forEach(each => house(p, each));
    theirThings(p);
    lane(p);
    floor(p);
    backWall(p);
    sideWalls(p);
  },
};

/** The top of the wall nearest to us, which he walks behind. */
export const frontWall: Sprite = {
  w: ROOF.w, h: ROOF.h - ROOF.front,
  draw: (p) => {
    p.rect(0, 0, ROOF.w, 12, LIME.light);
    p.rect(0, 0, ROOF.w, 1, INK);
    p.rect(0, 1, ROOF.w, 1, '#fff8dc');
    p.rect(0, 9, ROOF.w, 3, '#cdb77f');
    p.specks(0, 2, ROOF.w, 9, ['#d8c28a', LIME.stain, '#b7a071'], 420, 6, 0.6);
    for (let x = 20; x < ROOF.w; x += 9) if (x % 4) p.rect(x, 3, 1, 2, ['#7fb8a0', '#c9d8d0', '#8a6a4a'][x % 3], 0.9);
  },
};

/** The little room at the top of the stairs. */
export const stairHead: Sprite = {
  w: 88, h: 92,
  draw: (p) => {
    const [w, h] = [88, 92];
    p.rect(0, 8, w, h - 8, INK);
    p.rect(1, 8, w - 2, h - 9, '#c9a878');
    p.rect(1, 8, 4, h - 9, '#e6cb9c');
    p.rect(w - 7, 8, 6, h - 9, '#9a7c50');
    p.rect(0, 0, w, 10, INK);
    p.rect(1, 1, w - 2, 8, '#d8c39a');
    p.rect(1, 1, w - 2, 1, '#f6e8c4');
    p.rect(1, 7, w - 2, 2, '#a88f5e');
    for (let i = 0; i < 16; i++) p.rect(6 + (i * 29) % 74, 10, 2 + i % 3, 6 + (i * 11) % 24, '#8c7a55', 0.35);
    p.rect(1, h - 9, w - 2, 8, '#8d7a5a');
    p.specks(2, h - 10, w - 4, 8, ['#6f6a4c', '#a08a62'], 60, 3);
    bricks(p, 62, 30, 15, 14, '#a5583a', '#7c4030', '#c97a55');
    doorway(p, 14, h - 48);
    notice(p, 46, 50);
  },
};

function doorway(p: Pix, x: number, y: number): void {
  p.rect(x - 2, y - 2, 27, 50, '#6a4a30');
  p.rect(x - 2, y - 2, 27, 1, '#a07850');
  p.rect(x, y, 23, 48, '#1b1620');
  for (let i = 0; i < 6; i++) p.rect(x + 2, y + 44 - i * 5, 19, 3, i % 2 ? '#3a3036' : '#453a40');
  // The iron door stands open against the wall.
  p.rect(x + 19, y - 1, 7, 48, '#2f6a78');
  p.rect(x + 19, y - 1, 1, 48, '#5fa0ae');
  for (const dy of [8, 24, 40]) p.rect(x + 19, y + dy, 7, 1, '#1c4450');
  p.rect(x + 21, y + 21, 2, 4, '#d8b35e');
}

function notice(p: Pix, x: number, y: number): void {
  p.rect(x - 1, y - 1, 35, 23, INK);
  p.rect(x, y, 33, 21, '#f4ecd0');
  p.text(x + 3, y + 2, 'DO NOT', '#b03a2e');
  p.text(x + 5, y + 8, 'TOUCH', '#b03a2e');
  p.text(x + 1, y + 14, 'PICKLES', '#3a3a5a');
}
