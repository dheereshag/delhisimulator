import type { Figure } from '../../life/body.ts';
import { clothesOf, heroSprite } from '../hero.ts';
import { tone } from '../people.ts';
import { Pix, type Sprite } from '../pix.ts';
import { girthOf, RIDE_POSES, RIDER_HEADINGS, type RidePose } from '../rider.ts';
import { seated } from '../vehicles.ts';
import { Model, turntable, type Stance, type Turntable } from '../voxel.ts';
import type { Dress } from './cast.ts';

/** Same blocks and same footprint as the riding model in art/rider.ts, so both sheets share their frames. */
const [LENGTH, WIDTH, HEIGHT] = [26, 11, 31];
const STANCES: Partial<Record<RidePose, Stance>> = {
  level: {}, left: { lean: -0.16 }, 'hard-left': { lean: -0.34 }, right: { lean: 0.16 }, 'hard-right': { lean: 0.34 },
  dive: { pitch: -0.13, pivot: 21 }, wheelie: { pitch: 0.24, pivot: 4 },
};
const ROWS = Object.keys(STANCES) as RidePose[];
/** Stands in for Aman and the scooter, and is rubbed out again: whatever they hide stays hidden. */
const GHOST = '#ff00ff';
const ORANGE = '#f07c1e';
const VEST = { main: '#2b3a5c', light: '#4f659a', dark: '#1d2740', stripe: '#ff9a3d' };

function ghosts(m: Model): Model {
  m.box(1, 2, 4, 11, 7, 6, GHOST).box(1, 3, 10, 12, 5, 2, GHOST).box(17, 2, 3, 3, 7, 9, GHOST).box(17, 0, 12, 2, 11, 1, GHOST);
  m.box(6, 2, 13, 5, 7, 8, GHOST).box(6, 2, 21, 7, 7, 5, GHOST).pair(10, 1, 16, 4, 2, 2, GHOST).pair(13, 1, 15, 3, 2, 2, GHOST);
  return m.box(7, 2, 11, 7, 7, 3, GHOST).pair(12, 2, 4, 3, 3, 7, GHOST);
}

const isGhost = (data: Uint8ClampedArray, i: number): boolean => data[i + 3] > 0 && data[i + 1] < 40 && data[i] > 150 && Math.abs(data[i] - data[i + 2]) < 12;

/** The frame of an overlay that belongs to a frame of the riding sheet. Poses that only move the legs share a row. */
export function overlayFrame(riding: number): number {
  const row = ROWS.indexOf(RIDE_POSES[Math.floor(riding / RIDER_HEADINGS)]);
  return Math.max(0, row) * RIDER_HEADINGS + riding % RIDER_HEADINGS;
}

/** Only what is not Aman or his scooter. */
function overlay(add: (m: Model) => void, outline: boolean): Turntable {
  const model = ghosts(new Model(LENGTH, WIDTH, HEIGHT));
  add(model);
  const sheet = turntable(ROWS.map(pose => ({ model, stance: STANCES[pose] })), RIDER_HEADINGS);
  const draw = (p: Pix, frame: number): void => {
    sheet.draw(p, frame);
    for (let y = 0; y < sheet.h; y++) {
      for (let x = 0; x < sheet.w; x++) if (isGhost(p.data, (y * p.w + frame * sheet.w + x) * 4)) p.clear(x, y, 1, 1);
    }
  };
  return { ...sheet, outline, draw };
}

/** Somebody on the back seat, in the spare helmet, holding on. One of them has a grandfather clock on his back. */
export function pillionSheet({ shirt, jacket, pants, skin }: Dress, clock = false): Turntable {
  const x = clock ? 2 : 0;
  return overlay(m => {
    seated(m, x, 2, 12, { shirt: jacket ?? shirt, pants, skin, helmet: '#f4ecd8' }, 2, 7);
    m.box(x, 5, 25, 6, 1, 1, ORANGE).box(x, 2, 20, 1, 1, 6, null).box(x, 8, 20, 1, 1, 6, null).box(x, 2, 25, 6, 1, 1, null).box(x, 8, 25, 6, 1, 1, null);
    if (clock) strapOn(m);
  }, true);
}

function strapOn(m: Model): void {
  m.box(0, 2, 11, 2, 7, 16, '#7a4a2a').box(0, 3, 27, 2, 5, 1, '#5b3520').box(0, 3, 21, 1, 5, 5, '#f4ecd8').box(0, 5, 23, 1, 1, 2, '#1d1719').box(0, 6, 23, 1, 1, 1, '#1d1719');
  m.box(0, 4, 13, 1, 3, 6, '#3a2418').box(0, 5, 14, 1, 1, 4, '#f2bd37');
}

/** The square bag that everyone on the ring road gives way to, or does not. */
export function bagSheet(): Turntable {
  return overlay(m => {
    m.box(1, 1, 12, 5, 9, 9, ORANGE).box(1, 1, 20, 5, 9, 1, '#ffb873').box(1, 1, 12, 5, 9, 1, '#b14f12');
    m.box(1, 4, 18, 1, 3, 1, '#fff1cf').box(1, 5, 17, 1, 1, 1, '#fff1cf').box(1, 4, 16, 1, 3, 1, '#fff1cf').pair(2, 1, 15, 3, 1, 1, '#fff1cf');
  }, false);
}

/** Gold riders get the jacket. His own small bag, or the box, hangs over it. */
export function jacketSheet(box: boolean, figure: Figure): Turntable {
  const { wide: shoulders, tall } = girthOf(figure);
  // There is no smaller size, so a lean rider wears it loose.
  const wide = Math.max(7, shoulders);
  const [side, arm] = [(WIDTH - wide) / 2, wide > 7 ? 0 : 1];
  return overlay(m => {
    if (box) m.box(0, 1, 12, 5, 9, 9, GHOST);
    else m.box(3, 3, 14, 3, 5, 7, GHOST);
    m.box(6, side, 13, 5, wide, 7 + tall, VEST.main).box(6, side, 16, 5, wide, 1, VEST.stripe);
    m.pair(10, arm, 16, 4, 2, 2, VEST.main).pair(13, arm, 15, 2, 2, 2, VEST.stripe);
  }, false);
}

/** The same jacket on his feet, cut to his size: wherever the hoodie has cloth. Frames follow art/hero.ts. */
export function vestSprite(figure: Figure): Sprite {
  const { shirt } = clothesOf({ ...figure, outfit: 'hoodie' });
  const hero = heroSprite({ ...figure, outfit: 'hoodie' });
  const cloth = new Map([[shirt, VEST.main], [tone(shirt, 1.16), VEST.light], [tone(shirt, 0.8), VEST.dark]]);
  const draw = (p: Pix, frame: number): void => {
    const worn = new Pix(hero.w, hero.h);
    hero.draw(worn, frame);
    let top = 0;
    for (let i = 0; i < hero.w * hero.h; i++) {
      const [r, g, b] = worn.data.subarray(i * 4);
      const color = cloth.get('#' + (r << 16 | g << 8 | b).toString(16).padStart(6, '0'));
      const y = Math.floor(i / hero.w);
      if (!color) continue;
      top ||= y;
      p.dot(i % hero.w, y, y === top + 4 ? VEST.stripe : color);
    }
  };
  return { w: hero.w, h: hero.h, frames: 12, draw };
}
