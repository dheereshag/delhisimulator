import { Pix } from '../pix.ts';
import { CANVAS, paintGround } from './ground.ts';
import { paintHouses } from './houses.ts';

/** The whole ground from behind the bat, painted once. The horizon is row CANVAS.up. */
export function paintMaidan(): Pix {
  const p = new Pix(CANVAS.w, CANVAS.up + CANVAS.down);
  p.offset(CANVAS.w / 2, CANVAS.up);
  paintHouses(p);
  paintGround(p);
  return p;
}
