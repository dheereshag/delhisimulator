import type { ItemId } from '../life/flat.ts';
import { bedOf, desktop, deskThings } from './furniture/floor.ts';
import { kitchenThings } from './furniture/kitchen.ts';
import { scooterParts } from './furniture/parts.ts';
import { PAINTS, planks, tin, type PaintId } from './furniture/surfaces.ts';
import { floorThings } from './furniture/things.ts';
import { POSTCARD_COLORS, wallThings } from './furniture/wall.ts';
import type { Pix, Sprite } from './pix.ts';
import { parkedSheet, type Gear } from './rider.ts';

export { bedOf, desktop, type Desktop, type SheetId } from './furniture/floor.ts';
export { kitchenOf, type Cookery } from './furniture/kitchen.ts';
export { freshWall, paintedWires, planks, type PaintId } from './furniture/surfaces.ts';
export { floorThings, parcels } from './furniture/things.ts';
export { curtainsOf, PEGS, POSTCARD_COLORS, wallThings, type ClothId } from './furniture/wall.ts';

/** One frame out of a sheet of them. */
const still = ({ w, h, outline, draw }: Sprite, frame = 0): Sprite => ({ w, h, outline, draw: p => draw(p, frame) });

const paintTin = (id: PaintId): Sprite => ({ w: 17, h: 16, outline: true, draw: p => tin(p, id) });

/** Seen from its better side. */
function scooterIn(finish: Pick<Gear, 'paint' | 'sticker'>): Sprite {
  return still(parkedSheet({ helmet: true, ...finish }), 2);
}

/** Folded by a shop, which nobody can do at home. */
const folded = (cloth: string, light: string, dot: string): Sprite => ({
  w: 18, h: 13, outline: true,
  draw: (p: Pix) => {
    for (const y of [1, 5, 9]) {
      p.box(1, y, 16, 4, cloth, light, '#3a2a30');
      for (let x = 3 + y % 2; x < 16; x += 3) p.dot(x, y + 2, dot);
    }
  },
});

/** One curtain on a piece of rail. */
const hung = (cloth: string, light: string, dark: string): Sprite => ({
  w: 20, h: 21, outline: true,
  draw: (p: Pix) => {
    p.rect(1, 1, 18, 2, '#8a5a34');
    for (let x = 3; x < 17; x += 4) {
      p.rect(x, 3, 4, 16, cloth);
      p.rect(x, 3, 1, 16, light);
      p.rect(x + 3, 3, 1, 16, dark);
    }
    p.rect(3, 16, 14, 1, light);
  },
});

const pegged: Sprite = {
  w: 28, h: 16, outline: true,
  draw: (p: Pix) => {
    p.rect(1, 3, 26, 1, '#efe2bc');
    for (const [i, x] of [2, 11, 20].entries()) {
      p.rect(x, 4, 7, 9, '#f8f4ea');
      p.rect(x + 1, 5, 5, 6, POSTCARD_COLORS[i]);
      p.rect(x + 3, 2, 1, 4, '#c98a4a');
    }
  },
};

const cutting: Sprite = {
  w: 16, h: 20, outline: true,
  draw: (p: Pix) => {
    p.box(5, 11, 7, 8, '#9fc4c0', '#dff2ee', '#5f8a86');
    p.rect(5, 11, 7, 1, '#c4473c');
    p.rect(6, 14, 5, 4, '#6fa8b0');
    p.line(8, 11, 6, 3, '#4a7a3a');
    p.line(9, 11, 13, 6, '#4a7a3a');
    for (const [x, y] of [[4, 2], [8, 5], [3, 7], [12, 4], [11, 8]] as const) p.oval(x, y, 2, 1, '#5fa04a');
    for (const [x, y] of [[4, 2], [12, 4]] as const) p.dot(x, y, '#a8d878');
  },
};

const lino: Sprite = {
  w: 26, h: 17, outline: true,
  draw: (p) => {
    planks(p, 1, 2, 20, 13);
    p.oval(22, 8, 2, 6, '#8a5a30');
    p.oval(22, 8, 1, 4, '#d8b080');
  },
};

/** What each thing looks like by itself: on the shop's page, and on its way out of the box. */
export const pictures: Record<ItemId, () => Sprite> = {
  photos: () => pegged, almanac: () => wallThings.almanac, cricketer: () => wallThings.cricketer, poster: () => wallThings.poster,
  mirror: () => wallThings.mirror, plant: () => cutting,
  'curtains-indigo': () => hung('#34509a', '#6a86cc', '#1f3270'), 'curtains-mustard': () => hung('#d8a02c', '#f2ca62', '#a06a1c'),
  'paint-sun': () => paintTin('sun'), 'paint-sky': () => paintTin('sky'), 'paint-rose': () => paintTin('rose'), 'paint-lime': () => paintTin('lime'),
  broom: () => floorThings.broom, 'sheet-elephants': () => folded('#3f8f8a', '#66b8ae', '#f2d49a'), 'sheet-check': () => folded('#d9553f', '#ef8a70', '#f6e9d2'),
  rug: () => floorThings.rug, beanbag: () => still(floorThings.beanbag), lino: () => lino, mattress: () => still(bedOf(null, null)), wardrobe: () => still(floorThings.wardrobe),
  shade: () => still(wallThings.shade, 1), lamp: () => deskThings.lamp, fairylights: () => still({ ...wallThings.fairylights, w: 36 }, 1),
  kettle: () => kitchenThings.kettle, cooker: () => kitchenThings.cooker, stove: () => kitchenThings.stove, fridge: () => still(floorThings.fridge),
  geyser: () => still(floorThings.geyser), cooler: () => still(floorThings.cooler, 1), tv: () => still(floorThings.tv, 6), inverter: () => still(floorThings.inverter),
  bookshelf: () => floorThings.bookshelf, guitar: () => floorThings.guitar, desk: () => desktop({ desk: true, pc: false, lamp: false }), pc: () => deskThings.pc,
  horn: () => scooterParts.horn, leds: () => scooterParts.leds, box: () => scooterParts.box, selfstart: () => scooterParts.selfstart,
  helmet: () => scooterParts.helmet, tyres: () => scooterParts.tyres, carburettor: () => scooterParts.carburettor, engine: () => scooterParts.engine,
  'body-red': () => scooterIn({ paint: 'red' }), 'body-taxi': () => scooterIn({ paint: 'taxi' }), 'body-cream': () => scooterIn({ paint: 'cream' }), 'body-midnight': () => scooterIn({ paint: 'midnight' }),
  'sticker-flames': () => scooterIn({ sticker: 'flames' }), 'sticker-eyes': () => scooterIn({ sticker: 'eyes' }),
};

/** Whatever wall paint an item stands for. */
export const paintOf = (id: ItemId | null): PaintId | null => {
  const colour = id?.replace('paint-', '');
  return colour && Object.hasOwn(PAINTS, colour) ? colour as PaintId : null;
};
