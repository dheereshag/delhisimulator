import { figureOf } from '../../life/body.ts';
import { doneFor } from '../../life/festivals.ts';
import type { SimState } from '../../types.ts';
import { heroSprite, signature } from '../hero.ts';
import type { Sprite } from '../pix.ts';
import { photograph, type Evening } from './photos.ts';

/** A photograph from his album, for a page that keeps its pictures by name. */
export function printOf(state: SimState, shot: Evening): { name: string; draw: () => Sprite } {
  const figure = { ...figureOf(state), tight: false };
  const won = doneFor(state, `${shot.festival}:${shot.year}`).includes('won');
  return { name: `photo-${shot.festival}-${shot.year}-${shot.with.join('-')}-${signature(figure)}`, draw: () => photograph(shot, heroSprite(figure), won) };
}
