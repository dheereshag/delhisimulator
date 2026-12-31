import type { HouseId } from '../../life/gym.ts';
import { mix } from '../figure/solid.ts';
import { bricks, bulbs, shine, title, wire } from '../landmarks/kit.ts';
import { write, writtenWidth } from '../handwriting.ts';
import { Pix } from '../pix.ts';

/** The wall and the floor behind an exercise, with the middle of the clay's floor at `foot`. */
export const SET = { w: 640, h: 360, foot: [320, 300] } as const;

/** Where each gym keeps score, and what it writes with. */
export interface Board { x: number; y: number; w: number; h: number; ink: string; faint: string }
export const BOARDS: Record<HouseId, Board> = {
  popular: { x: 128, y: 116, w: 92, h: 84, ink: '#ebe5d6', faint: '#8d8a86' },
  fittown: { x: 128, y: 116, w: 92, h: 84, ink: '#2b2233', faint: '#8a5f86' },
  twentyfour: { x: 128, y: 116, w: 92, h: 84, ink: '#e8fbff', faint: '#8fb4c4' },
};

interface Scene { horizon: number; /** 0 at night, 1 in daylight. */ day: number }

export function paintSet(house: HouseId, scene: Scene): Pix {
  const p = new Pix(SET.w, SET.h);
  PAINT[house](p, scene);
  return p;
}

const { w: W, h: H } = SET;

/** Boards that get wider towards us, which is all the perspective there is. */
function floorLines(p: Pix, top: number, gap: number, color: string, alpha: number): void {
  for (let y = top + 6, step = gap; y < H; y += step, step *= 1.35) p.rect(0, Math.round(y), W, 1, color, alpha);
  for (let i = -14; i <= 14; i++) p.line(320 + i * 34, top, 320 + i * 62, H, color, alpha * 0.8);
}

function fade(p: Pix, x: number, y: number, w: number, h: number, color: string, from: number, to: number): void {
  for (let j = 0; j < h; j++) p.rect(x, y + j, w, 1, color, from + (to - from) * j / h);
}

// --- Popular Welding Works: a rooftop with a tin lid ---

const STEEL = '#2b2c30';

function popular(p: Pix, { horizon, day }: Scene): void {
  const top = horizon - 58;
  sky(p, top, day);
  bricks(p, 0, top, W, horizon - top, mix('#6d4032', '#8f5440', day), mix('#4d2c26', '#6d4236', day), mix('#7f4c3a', '#a9674c', day));
  p.rect(0, top - 4, W, 5, mix('#77706a', '#a39a8e', day));
  p.rect(0, top + 1, W, 2, '#1d1719', 0.35);
  p.rect(0, horizon, W, H - horizon, mix('#4a4442', '#6d655e', day));
  floorLines(p, horizon, 16, '#2b2525', 0.32);
  p.specks(0, horizon, W, H - horizon, ['#8d8379', '#3a3334'], 700, 5, 0.4);
  fade(p, 0, horizon, W, 14, '#1d1719', 0.45, 0);
  for (const x of [92, 236, 548]) post(p, x, horizon);
  tinLid(p);
  steelPlate(p, BOARDS.popular);
  radio(p, 256, top - 20);
  writtenOnWall(p, horizon);
  const lamps = bulbs(236, 74, 548, 74, 10, 44);
  wire(p, 236, 74, 548, 74, 10);
  shine(p, lamps, ['#ffce7a']);
  for (const [x, y] of lamps) for (const r of [26, 17, 9]) p.oval(x, y + 2, r, r, '#ffce7a', 0.02 + 0.05 * (1 - day));
}

/** The city that can be seen from up here, as long as he is looking up. */
function sky(p: Pix, bottom: number, day: number): void {
  const [high, low] = [mix('#1a1d3a', '#7fb0cf', day), mix('#58405c', '#e9cfa4', day)];
  for (let y = 0; y < bottom; y++) p.rect(0, y, W, 1, mix(high, low, Math.min(1, y / bottom)));
  const roofs = [[0, 34, 70], [70, 22, 52], [128, 46, 60], [196, 28, 48], [250, 40, 66], [322, 24, 44], [372, 50, 58], [436, 30, 60], [500, 42, 70], [578, 26, 70]];
  for (const [i, [x, tall, wide]] of roofs.entries()) {
    const color = mix(['#2c2742', '#352c47', '#28243c'][i % 3], ['#a98a7c', '#b99a84', '#9c8480'][i % 3], day * 0.9);
    p.rect(x, bottom - tall, wide, tall, color);
    if (i % 2) p.rect(x + 8, bottom - tall - 12, 16, 11, mix('#17152a', '#3d4650', day));
    for (let k = 0; k < 8; k++) if ((k * 5 + i * 3) % 4 === 0) p.rect(x + 7 + (k % 4) * 12, bottom - tall + 8 + (k >> 2) * 13, 4, 5, day < 0.5 ? '#ffcf74' : '#6f6264', day < 0.5 ? 0.9 : 0.6);
  }
}

function post(p: Pix, x: number, horizon: number): void {
  p.rect(x - 4, 0, 8, horizon + 8, '#1d1719');
  p.rect(x - 3, 0, 6, horizon + 7, '#7a4a34');
  p.rect(x - 3, 0, 2, horizon + 7, '#a26a48');
  for (let y = 20; y < horizon; y += 46) p.rect(x - 5, y, 10, 3, '#5a3428');
}

function tinLid(p: Pix): void {
  for (let x = 0; x < W; x++) p.rect(x, 0, 1, 62 + (x % 9 < 4 ? 1 : 0), x % 9 < 3 ? '#6d5f5a' : x % 9 < 6 ? '#554944' : '#3d3431');
  p.specks(0, 0, W, 62, ['#8a4f34', '#7a452e'], 900, 9, 0.7);
  p.rect(0, 62, W, 3, '#1d1719', 0.7);
}

/** The door of a lorry, painted black. Everything here used to be something else. */
function steelPlate(p: Pix, { x, y, w, h }: Board): void {
  p.rect(x - 5, y - 5, w + 10, h + 10, '#1d1719');
  p.rect(x - 4, y - 4, w + 8, h + 8, '#7a4a34');
  p.rect(x - 4, y - 4, w + 8, 1, '#b0764f');
  p.rect(x, y, w, h, STEEL);
  p.specks(x, y, w, h, ['#3b3c40', '#5c5b58'], 160, 4, 0.5);
  for (const [i, j] of [[-3, -3], [w + 1, -3], [-3, h + 1], [w + 1, h + 1]]) p.rect(x + i, y + j, 2, 2, '#d8b48a');
  p.rect(x + 3, y + h + 1, 14, 2, '#f1ead9');
}

function radio(p: Pix, x: number, y: number): void {
  p.rect(x - 1, y - 1, 30, 18, '#1d1719');
  p.rect(x, y, 28, 16, '#8c3a34');
  p.rect(x, y, 28, 2, '#b8584c');
  p.rect(x + 2, y + 4, 11, 10, '#3a2528');
  for (let i = 0; i < 4; i++) p.rect(x + 3, y + 5 + i * 2, 9, 1, '#6d4a44');
  p.rect(x + 15, y + 4, 11, 4, '#ffdf9a');
  p.rect(x + 20, y + 4, 1, 4, '#d0402c');
  p.oval(x + 18, y + 12, 2, 2, '#e4d8c6');
  p.oval(x + 24, y + 12, 2, 2, '#e4d8c6');
  p.line(x + 24, y - 2, x + 34, y - 18, '#c8c8cc');
}

function writtenOnWall(p: Pix, horizon: number): void {
  const words = 'If it is broken we made it stronger';
  write(p, 420, horizon - 34, words.slice(0, 15), '#f0e6d2', 0.75);
  write(p, 420, horizon - 24, words.slice(16), '#f0e6d2', 0.75);
}

// --- FitTown: a mirror, and something on top of it ---

function fittown(p: Pix, { horizon }: Scene): void {
  p.rect(0, 0, W, horizon, '#f0e4da');
  p.rect(0, 0, W, 70, '#dfd0c6');
  for (let x = 20; x < W; x += 120) tubeLight(p, x, 58);
  mirror(p, 250, 82, 372, horizon - 94);
  p.rect(0, horizon - 12, W, 12, '#e2701f');
  p.rect(0, horizon - 12, W, 2, '#ff9a4a');
  p.rect(0, horizon - 2, W, 2, '#8a3f16');
  p.rect(0, horizon, W, H - horizon, '#4a4a55');
  for (let y = horizon; y < H; y += 5) for (let x = (y % 2) * 4; x < W; x += 9) p.dot(x, y, '#6c6c7a', 0.8);
  floorLines(p, horizon, 18, '#24242c', 0.4);
  fade(p, 0, horizon, W, 12, '#1d1719', 0.4, 0);
  laminated(p, BOARDS.fittown);
  burst(p, 248, 176, 17, '#d93a7c', ['ONLY', 'TODAY']);
  burst(p, 530, 168, 19, '#ffcf3a', ['100', 'PLUS'], '#2b2233');
  p.rect(133, 194, 82, 13, '#d93a7c');
  title(p, 174, 196, 'FITTOWN', '#ffffff');
}

function tubeLight(p: Pix, x: number, y: number): void {
  p.rect(x, y, 84, 5, '#ffffff');
  p.rect(x, y + 5, 84, 2, '#c4b6ae');
  for (const r of [6, 12, 20]) p.rect(x - r / 2, y + 5, 84 + r, r, '#ffffff', 0.12);
}

/** A room behind the room, in which everybody is a little paler. */
function mirror(p: Pix, x: number, y: number, w: number, h: number): void {
  p.rect(x - 2, y - 2, w + 4, h + 4, '#8f98a4');
  for (let j = 0; j < h; j++) p.rect(x, y + j, w, 1, mix('#c3cdd6', '#8f9aa8', j / h));
  p.rect(x, y + h - 26, w, 26, '#737d8b');
  for (const [i, sx] of [20, 74, 150, 226, 300].entries()) {
    p.rect(x + sx, y + h - 60 - (i % 3) * 7, 4, 40 + (i % 3) * 7, '#7d8896');
    p.rect(x + sx + 28, y + h - 60 - (i % 3) * 7, 4, 40 + (i % 3) * 7, '#7d8896');
    p.rect(x + sx, y + h - 50, 32, 4, '#6b7583');
    p.oval(x + sx - 4, y + h - 34, 5, 8, '#667080');
    p.oval(x + sx + 36, y + h - 34, 5, 8, '#667080');
  }
  for (let i = 0; i < 5; i++) for (let j = 0; j < h; j++) p.rect(x + 30 + i * 76 - Math.floor(j * 0.45) + 40, y + j, i % 2 ? 6 : 13, 1, '#ffffff', 0.13);
  for (let sx = 93; sx < w; sx += 93) p.rect(x + sx, y, 1, h, '#66707e');
}

function laminated(p: Pix, { x, y, w, h }: Board): void {
  p.rect(x - 3, y - 3, w + 6, h + 6, '#1d1719', 0.35);
  p.rect(x - 4, y - 4, w + 6, h + 6, '#ffffff');
  p.rect(x - 4, y - 4, w + 6, 10, '#d93a7c');
  p.rect(x - 2, y + 8, w + 2, h - 8, '#fff6ec');
  for (let j = 0; j < h; j++) p.rect(x + 50 - Math.floor(j * 0.5), y + j, 9, 1, '#ffffff', 0.45);
  for (const [i, j] of [[-2, -2], [w - 2, -2], [-2, h - 1], [w - 2, h - 1]]) p.rect(x + i, y + j, 3, 3, '#8a8f98');
  const words = 'Your best self this week';
  write(p, x + Math.round((w - writtenWidth(words)) / 2) - 1, y - 2, words, '#ffffff');
}

/** A star for every lie. */
export function burst(p: Pix, cx: number, cy: number, radius: number, color: string, words: readonly string[], ink = '#ffffff'): void {
  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      const [far, angle] = [Math.hypot(x, y), Math.atan2(y, x)];
      const edge = radius * (0.84 + 0.16 * Math.cos(angle * 12));
      if (far <= edge) p.dot(cx + x, cy + y, far > edge - 1.6 ? mix(color, '#1d1719', 0.4) : color);
    }
  }
  words.forEach((word, i) => p.text(Math.round(cx - word.length * 2 + 0.5), Math.round(cy - words.length * 3.5 + i * 7 + 1), word, ink));
}

// --- TwentyFour: glass, light, and not a word more ---

function twentyfour(p: Pix, { horizon, day }: Scene): void {
  for (let y = 0; y < horizon; y++) p.rect(0, y, W, 1, mix('#101a24', '#2a3c4a', y / horizon));
  for (let x = 12; x < W; x += 104) glass(p, x, 76, 96, horizon - 90, day);
  p.rect(0, 66, W, 3, '#eaffff');
  for (const r of [3, 8, 16, 30]) p.rect(0, 69, W, r, '#bff3ff', 0.1);
  p.rect(0, 0, W, 64, '#0c141c');
  p.rect(0, horizon - 8, W, 8, '#0c141c');
  p.rect(0, horizon - 9, W, 1, '#bff3ff', 0.8);
  for (let y = horizon; y < H; y++) p.rect(0, y, W, 1, mix('#33424e', '#18222b', (y - horizon) / (H - horizon)));
  for (let x = 30; x < W; x += 104) fade(p, x, horizon, 60, 42, '#bff3ff', 0.16, 0);
  floorLines(p, horizon, 26, '#0c141c', 0.35);
  const { x, y, w, h } = BOARDS.twentyfour;
  p.rect(x - 6, y - 4, w + 12, h + 8, '#0c141c', 0.55);
  p.rect(x - 6, y - 4, 1, h + 8, '#bff3ff', 0.7);
  numeral(p, 480, 96);
}

function glass(p: Pix, x: number, y: number, w: number, h: number, day: number): void {
  for (let j = 0; j < h; j++) p.rect(x, y + j, w, 1, mix('#6f98ac', mix('#1d3442', '#4e7284', day), Math.min(1, j / h * 1.1)), 0.85);
  p.specks(x, y, w, h, ['#a9cfdd', '#5f8799'], Math.round(w * h / 11), x, 0.28);
  // Somebody on the other side, who is also not looking.
  p.oval(x + 60, y + h - 62, 8, 9, '#1b2c38', 0.22);
  p.oval(x + 60, y + h - 34, 14, 22, '#1b2c38', 0.2);
  p.rect(x, y, 1, h, '#d8f6ff', 0.6);
}

function numeral(p: Pix, x: number, y: number): void {
  const small = new Pix(8, 5);
  small.text(0, 0, '24', '#eaffff');
  for (let i = 0; i < 40; i++) if (small.data[i * 4 + 3]) {
    const [left, top] = [x + (i % 8) * 5, y + Math.floor(i / 8) * 5];
    p.rect(left - 1, top - 1, 7, 7, '#bff3ff', 0.16);
    p.rect(left, top, 5, 5, '#eaffff');
  }
}

const PAINT: Record<HouseId, (p: Pix, scene: Scene) => void> = { popular, fittown, twentyfour };
