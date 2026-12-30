import type Phaser from 'phaser';
import { composition, outNow, SUBJECTS, type Framing, type Subject } from '../../life/outings/album.ts';
import { STAGES, stageAt } from '../../places.ts';
import type { SimState } from '../../types.ts';

export interface Frame { x: number; y: number; w: number; h: number }
export interface Sighting { subject: Subject; framing: Omit<Framing, 'steady'> }
type Picture = Phaser.GameObjects.Image;

const touches = (a: Frame, b: Frame): boolean => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Everything drawn inside the frame, with the name of its picture. */
function pictures(scene: Phaser.Scene, frame: Frame): { name: string; at: Frame }[] {
  return (scene.children.list as Picture[]).flatMap((each) => {
    if (!each.visible || !each.texture || each.alpha < 0.5) return [];
    const at = { x: each.x - each.displayWidth * each.originX, y: each.y - each.displayHeight * each.originY, w: each.displayWidth, h: each.displayHeight };
    return touches(at, frame) ? [{ name: `${each.texture.key}/${each.frame.name}`, at }] : [];
  });
}

function framed(frame: Frame, at: Frame): Omit<Framing, 'steady'> {
  const wide = Math.max(0, Math.min(at.x + at.w, frame.x + frame.w) - Math.max(at.x, frame.x));
  const tall = Math.max(0, Math.min(at.y + at.h, frame.y + frame.h) - Math.max(at.y, frame.y));
  return {
    dx: (at.x + at.w / 2 - frame.x - frame.w / 2) / frame.w, dy: (at.y + at.h / 2 - frame.y - frame.h / 2) / frame.h,
    inside: wide * tall / (at.w * at.h), fills: Math.max(at.w / frame.w, at.h / frame.h),
  };
}

/** Where a thing that stands still is on the map. */
function boxOf({ box, far, page }: Subject, farLeft: number | null): Frame | null {
  if (!box) return null;
  const [left, top] = page === 'home' ? [0, 0] : STAGES[page].rect;
  const [x, y, w, h] = box;
  return { x: (far && farLeft !== null ? farLeft : left) + x, y: top + y, w, h };
}

/** What this is a picture of. Of two things in the frame it is about the one that sits better in it. */
export function find(scene: Phaser.Scene, frame: Frame, state: SimState, farLeft: number | null): Sighting | null {
  const here = stageAt(frame.x + frame.w / 2, frame.y + frame.h / 2) ?? 'home';
  const seen = pictures(scene, frame);
  let best: Sighting | null = null;
  let most = 0;
  for (const subject of SUBJECTS) {
    if ((subject.page !== here && !(subject.page === 'home' && subject.look)) || !outNow(subject, state)) continue;
    const box = boxOf(subject, farLeft);
    const found = box ? touches(box, frame) ? [{ name: '', at: box }] : [] : seen.filter(({ name }) => subject.look!.test(name));
    for (const { name, at } of found) {
      const framing = { ...framed(frame, at), moment: subject.moment?.test(name) };
      const worth = 0.2 + composition({ ...framing, steady: 1 });
      if (framing.inside > 0.35 && worth > most) [best, most] = [{ subject, framing }, worth];
    }
  }
  return best;
}
