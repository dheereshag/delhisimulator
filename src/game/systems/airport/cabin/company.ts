import { COLUMNS, HIS_ROW, inPlane, type Column } from '../../../art/plane/cabin.ts';
import { companionOf, remarked, remarkOn } from '../../../life/abroad/company.ts';
import { nameOf } from '../../../life/dating/people.ts';
import { drawHer } from '../../abroad/companion.ts';
import type { Clutter } from '../../garage/props.ts';
import type { World } from '../../world.ts';

/** Mr Pinto has the seat beside him, as always, so hers is on the other side, or on the other side of Mr Pinto. */
const HERS: Record<Extract<Column, 'A' | 'B' | 'C'>, Column> = { A: 'C', B: 'A', C: 'D' };

/** Where she sits when he sits there. */
export const herSeat = (his: Column): Column => HERS[his as keyof typeof HERS] ?? 'C';

export interface Company { seat: Column; /** What she has to say about it, and how long that takes to read. */ remark: () => number }

/** Whoever flies with him, sitting down already. */
export function seatHer(world: World, clutter: Clutter, his: keyof typeof HERS): Company | null {
  const who = companionOf(world.state);
  if (!who) return null;
  const seat = HERS[his];
  const at = inPlane({ x: COLUMNS[seat], y: HIS_ROW });
  const image = clutter.image(world.scene.add.image(at.x, at.y + 4, drawHer(world, who), 0).setOrigin(0.5, 1).setDepth(at.y + 0.5).setCrop(0, 0, 16, 17));
  return { seat, remark: () => {
    const words = remarkOn(world.state, 'cabin');
    if (!words) return 0;
    const time = 2200 + words.length * 48;
    world.apply(state => remarked(state, 'cabin'));
    world.shout(words, image, nameOf(who), time);
    return time;
  } };
}
