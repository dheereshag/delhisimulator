import type { Figure } from '../../life/body.ts';
import { clothesOf, HERO, heroSprite, rowsOf } from '../hero.ts';
import { SKINS } from '../../life/look.ts';
import { tone } from '../people.ts';
import type { Pix, Sprite } from '../pix.ts';

const MIDDLE = HERO.w / 2;
const [CLOTH, FOLD, SHADE] = ['#e8862e', '#ffb35c', '#b45f18'];

/** A square of cloth tied over his hair, for every frame of art/hero.ts. A turban is already covered. */
export const kerchief = (figure: Figure): Sprite => ({
  w: HERO.w, h: HERO.h, frames: HERO.frames, outline: true,
  draw: (p, frame) => {
    if (figure.look.hair === 'turban') return;
    const { crown } = rowsOf(figure, frame);
    const dir = frame >= 12 ? 1 : Math.floor(frame / 3);
    p.rect(MIDDLE - 4, crown - 1, 8, dir === 1 ? 5 : 3, CLOTH);
    p.rect(MIDDLE - 3, crown - 1, 4, 1, FOLD);
    p.rect(MIDDLE - 4, crown + (dir === 1 ? 3 : 1), 8, 1, SHADE);
    if (dir === 1) p.rect(MIDDLE - 1, crown + 4, 2, 3, CLOTH);
    if (dir > 1) p.rect(dir === 2 ? MIDDLE + 3 : MIDDLE - 5, crown + 1, 2, 4, CLOTH);
  },
});

/** On the ground with crossed legs, seen from the front or from behind, or on a bench. */
export type Sits = 'front' | 'back' | 'bench';
const LAP: Record<Sits, number> = { front: 6, back: 5, bench: 9 };

function crossed(p: Pix, belt: number, pants: string, foot: string, hand: string): void {
  p.rect(MIDDLE - 6, belt + 1, 12, 1, pants);
  p.rect(MIDDLE - 8, belt + 2, 16, 2, pants);
  p.rect(MIDDLE - 7, belt + 2, 5, 1, tone(pants, 1.25));
  p.rect(MIDDLE - 6, belt + 4, 12, 1, tone(pants, 0.75));
  p.rect(MIDDLE - 3, belt + 4, 2, 1, foot);
  p.rect(MIDDLE + 1, belt + 4, 2, 1, foot);
  p.rect(MIDDLE - 6, belt + 1, 2, 1, hand);
  p.rect(MIDDLE + 4, belt + 1, 2, 1, tone(hand, 0.8));
}

function knees(p: Pix, belt: number, pants: string): void {
  p.rect(MIDDLE - 8, belt + 1, 4, 2, pants);
  p.rect(MIDDLE + 4, belt + 1, 4, 2, tone(pants, 0.8));
  p.rect(MIDDLE - 7, belt + 3, 14, 1, tone(pants, 0.75));
}

function hanging(p: Pix, belt: number, pants: string, foot: string): void {
  p.rect(MIDDLE - 4, belt + 1, 8, 2, tone(pants, 1.2));
  p.rect(MIDDLE - 4, belt + 3, 3, 4, pants);
  p.rect(MIDDLE + 1, belt + 3, 3, 4, tone(pants, 0.8));
  p.rect(MIDDLE - 4, belt + 7, 3, 1, foot);
  p.rect(MIDDLE + 1, belt + 7, 3, 1, foot);
}

/** Himself, sitting. Above the belt he is the one in art/hero.ts, with a cloth on his hair and no shoes where that is the custom. */
export function sitter(figure: Figure, way: Sits, covered: boolean): Sprite {
  const frame = way === 'back' ? 12 : 0;
  const { waist } = rowsOf(figure, frame);
  const skin = SKINS[figure.look.skin];
  const { pants } = clothesOf(figure);
  const foot = covered ? skin : '#2a2020';
  const h = waist + LAP[way];
  return {
    w: HERO.w, h, outline: true,
    draw: (p) => {
      heroSprite(figure).draw(p, frame);
      p.clear(0, waist + 1, HERO.w, h - waist - 1);
      if (covered) kerchief(figure).draw(p, frame);
      if (way === 'front') crossed(p, waist, pants, foot, skin);
      else if (way === 'back') knees(p, waist, pants);
      else hanging(p, waist, pants, foot);
    },
  };
}

/** What is rolled out for a row of people. */
export const mat = (w: number): Sprite => ({
  w, h: 15,
  draw: (p) => {
    p.rect(0, 0, w, 15, '#8d3b34');
    p.rect(1, 1, w - 2, 13, '#c9694a');
    for (let x = 3; x < w - 3; x += 6) p.rect(x, 3, 3, 9, '#d98a5a');
    for (const y of [2, 12]) p.rect(1, y, w - 2, 1, '#f0cf8a');
    for (let y = 1; y < 14; y += 2) for (const x of [0, w - 1]) p.dot(x, y, '#f0cf8a');
  },
});

const shoe = (p: Pix, x: number): void => {
  p.rect(x, 1, 3, 4, '#2a2020');
  p.rect(x, 1, 3, 1, '#6d5a50');
};

export const little: Record<string, Sprite> = {
  shoes: { w: 8, h: 6, outline: true, draw: (p) => { shoe(p, 1); shoe(p, 4); } },
  crumb: { w: 2, h: 2, draw: (p) => { p.rect(0, 0, 2, 2, '#f0d08a'); p.dot(0, 0, '#fff1c8'); } },
  /** A ring on the water, in four sizes. */
  ripple: { w: 14, h: 7, frames: 4, draw: (p, frame) => { p.oval(7, 3, 2 + frame, 1 + (frame >> 1), '#cfeef0', 0.8 - frame * 0.15); p.oval(7, 3, 1 + frame, frame >> 1, '#5aa0a8', 0.8 - frame * 0.15); } },
  football: { w: 9, h: 9, frames: 2, outline: true, draw: (p, frame) => { p.oval(4, 4, 3, 3, '#f4f1e6'); p.rect(3 + frame, 3, 2, 2, '#2a2326'); p.dot(1, 5 - frame, '#2a2326'); p.dot(6, 6 - frame * 4, '#2a2326'); } },
  note: { w: 7, h: 8, outline: true, draw: (p) => { p.rect(3, 1, 1, 5, '#fff6dd'); p.rect(3, 1, 3, 1, '#fff6dd'); p.oval(2, 6, 1, 1, '#fff6dd'); } },
  /** A painted stone at every corner of the walk. */
  stone: { w: 11, h: 8, outline: true, draw: (p) => { p.oval(5, 4, 4, 2, '#f4f1e6'); p.oval(5, 3, 3, 1, '#ffffff'); p.rect(3, 4, 5, 1, '#d9483c'); } },
};

/** A sheet of drawing paper with room for a picture in it. */
export function sheet(p: Pix, w: number, h: number): void {
  p.rect(2, 2, w + 12, h + 22, '#1d1719', 0.4);
  p.rect(0, 0, w + 12, h + 22, '#cfc09a');
  p.rect(1, 1, w + 10, h + 20, '#f7f0dc');
  p.specks(1, 1, w + 10, h + 20, ['#efe5c8', '#fffaf0'], 90, 3);
}
