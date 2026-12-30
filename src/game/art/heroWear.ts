import type { Figure } from '../life/body.ts';
import { heroSprite, HERO, rowsOf } from './hero.ts';
import { Pix, type Sprite } from './pix.ts';

/** What the weather makes him put on, cut to his height and build. Frames follow the walking frames of art/hero.ts. */
export type WearId = 'coat' | 'cap' | 'mask';

const COAT = { main: '#e8b62c', light: '#ffe07a', dark: '#a87a1c' };
const MIDDLE = HERO.w / 2;
const INK = '#1d1719';
const FRAMES = 12;

/** Which way he faces: down, up, left or right. */
const facing = (frame: number): number => Math.floor(frame / 3);

/** The hole in the hood, by direction. From behind there is none. */
const FACE: readonly (readonly [from: number, to: number] | null)[] = [[MIDDLE - 3, MIDDLE + 2], null, [0, MIDDLE], [MIDDLE - 1, HERO.w]];

/** His own shape in one frame, hair and turban included. */
function shapeOf(figure: Figure, frame: number): (x: number, y: number) => boolean {
  const him = new Pix(HERO.w, HERO.h);
  heroSprite({ ...figure, outfit: 'hoodie' }).draw(him, frame);
  return (x, y) => x >= 0 && y >= 0 && x < HERO.w && y < HERO.h && him.data[(y * HERO.w + x) * 4 + 3] > 0;
}

/** Everything he is down to the knees, in yellow. */
function coat(figure: Figure, p: Pix, frame: number): void {
  const { crown, top, waist } = rowsOf(figure, frame);
  const him = shapeOf(figure, frame);
  const face = FACE[facing(frame)];
  const open = (x: number, y: number): boolean => !!face && y < top && y >= crown + 3 && x >= face[0] && x <= face[1];
  const spans = Array.from({ length: waist + 5 }, (_, y) => {
    const row = Array.from({ length: HERO.w }, (_, x) => x).filter(x => him(x, Math.min(y, waist)));
    return { from: row[0] ?? HERO.w, to: row.at(-1) ?? -1 };
  });
  const covered = (x: number, y: number): boolean => !!spans[y] && x >= spans[y].from && x <= spans[y].to;
  spans.forEach(({ from, to }, y) => {
    for (let x = from; x <= to; x++) {
      if (!open(x, y)) p.dot(x, y, x === from || y === top ? COAT.light : x >= to - 1 || y === waist + 4 ? COAT.dark : COAT.main);
    }
  });
  if (facing(frame) === 0) p.rect(MIDDLE, top + 1, 1, waist + 3 - top, COAT.dark);
  edge(p, covered, him);
}

/** An outline that stays outside, or it would run across his eyes. */
function edge(p: Pix, covered: (x: number, y: number) => boolean, him: (x: number, y: number) => boolean): void {
  for (let y = 0; y < HERO.h; y++) {
    for (let x = 0; x < HERO.w; x++) {
      const beside = covered(x - 1, y) || covered(x + 1, y) || covered(x, y - 1) || covered(x, y + 1);
      if (beside && !covered(x, y) && !him(x, y)) p.dot(x, y, INK);
    }
  }
}

function cap(figure: Figure, p: Pix, frame: number): void {
  // Nobody wears a cap over a turban.
  if (figure.look.hair === 'turban') return;
  const { crown } = rowsOf(figure, frame);
  const dir = facing(frame);
  p.rect(MIDDLE - 4, crown - 1, 8, 3, '#c8452e');
  p.rect(MIDDLE - 3, crown - 1, 3, 1, '#f0957a');
  if (dir !== 1) p.rect(MIDDLE + [-4, 0, -7, 2][dir], crown + 2, [8, 0, 5, 5][dir], 1, '#8a2c1e');
}

function mask(figure: Figure, p: Pix, frame: number): void {
  const y = rowsOf(figure, frame).crown + 4;
  const dir = facing(frame);
  if (dir === 0) {
    p.rect(MIDDLE - 3, y, 6, 2, '#eef3f4');
    p.rect(MIDDLE - 3, y + 1, 6, 1, '#bccad0');
    p.dot(MIDDLE + 1, y, '#8fa3ac');
  } else if (dir > 1) {
    p.rect(MIDDLE + (dir === 2 ? -3 : 0), y, 3, 2, '#eef3f4');
    p.rect(MIDDLE + (dir === 2 ? 0 : -2), y, 2, 1, '#bccad0');
  }
}

const SEWN = { coat, cap, mask };

export const wornBy = (figure: Figure, id: WearId): Sprite =>
  ({ w: HERO.w, h: HERO.h, frames: FRAMES, outline: id === 'cap', draw: (p, frame) => SEWN[id](figure, p, frame) });
