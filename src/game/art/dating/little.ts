import type Phaser from 'phaser';
import type { WomanId } from '../../life/dating/state.ts';
import { HAIR_COLORS } from '../../life/look.ts';
import { registerSprite } from '../../textures.ts';
import { castKey, castSprite, type CastId } from '../gig/cast.ts';
import { person } from '../people.ts';
import type { Pix, Sprite } from '../pix.ts';
import { APPEARANCE, type Clothes } from './wardrobe.ts';

/** The same clothes at the size of the street. `dir` is 0 down, 1 up, 2 left, 3 right; `y` is 1 when standing still. */
function details(p: Pix, dir: number, y: number, { wrap, wrapColor, hat, top, trim }: Clothes, id: WomanId): void {
  const hair = HAIR_COLORS[APPEARANCE[id].hairColor].color;
  if (APPEARANCE[id].hair === 'tied') p.rect(dir === 2 ? 9 : dir === 3 ? 5 : 7, y - 1 + (dir === 0 ? 0 : 1), 2, 2, hair);
  if (APPEARANCE[id].braid) p.rect(dir === 1 ? 7 : dir === 2 ? 9 : 10, 6 + y, 1, 6, hair);
  if (hat === 'helmet') { p.rect(4, y, 8, 3, '#f2c230'); p.rect(5, y - 1, 6, 1, '#ffe27a'); }
  if (wrap === 'sari') {
    p.rect(dir > 1 ? 5 : 4, 13 + y, dir > 1 ? 6 : 8, 9 - y, top);
    p.rect(dir > 1 ? 5 : 4, 21, dir > 1 ? 6 : 8, 1, trim);
    if (dir === 0) p.line(10, 7 + y, 5, 13 + y, trim);
  }
  if (wrap === 'scarf') { p.rect(5, 7 + y, 6, 1, wrapColor); if (dir !== 1) p.rect(dir === 2 ? 6 : 9, 8 + y, 1, 4, wrapColor); }
  if (wrap === 'shawl') { p.rect(4, 7 + y, 8, 2, wrapColor); for (const x of [4, 11]) if (dir < 2) p.rect(x, 9 + y, 1, 5, wrapColor); }
  if (wrap === 'headphones') p.rect(5, 7 + y, 6, 1, wrapColor);
  if (wrap === 'strap' && dir !== 1) { p.line(6, 7 + y, 9, 11 + y, wrapColor); p.rect(8, 11 + y, 3, 2, wrapColor); }
  if (wrap === 'badge' && dir === 0) p.dot(9, 9 + y, wrapColor);
}

export function little(id: WomanId, clothes: Clothes): Sprite {
  const { skin, hairColor, hair, glasses } = APPEARANCE[id];
  const figure = person({ shirt: clothes.top, pants: clothes.bottom, jacket: clothes.wrap === 'jacket' ? clothes.wrapColor : undefined, hair: HAIR_COLORS[hairColor].color, skin, longHair: hair !== 'tied', glasses: glasses !== 'none' });
  return { ...figure, draw: (p, frame) => {
    figure.draw(p, frame);
    if (frame < 12) details(p, Math.floor(frame / 3), frame % 3 ? 0 : 1, clothes, id);
  } };
}

export const GUESTS = ['mother', 'uncle', 'aunty', 'sahil', 'girl', 'pillai', 'kabir', 'musician'] as const satisfies readonly CastId[];

/** Her, small, under a name that changes with her clothes; and the wedding guests. */
export function registerLittle(scene: Phaser.Scene, id: WomanId | null, clothes: Clothes | null): void {
  for (const guest of GUESTS) registerSprite(scene, castKey(guest), castSprite(guest));
  if (id && clothes) registerSprite(scene, littleKey(id, clothes), little(id, clothes));
}
export const littleKey = (id: WomanId, { top, wrap }: Clothes): string => `dating-${id}-${top.slice(1)}-${wrap}`;
