import test from 'node:test';
import assert from 'node:assert/strict';
import { pictures } from '../../art/furniture.ts';
import { render } from '../../art/pix.ts';
import { ITEM_IDS, itemOf } from '../../life/flat.ts';
import { ROOM_101 } from './layout.ts';

/** They change something that is in the room already: a wall, a bed, a stove, a desk. */
const CHANGES = new Set(['broom', 'lino', 'mattress', 'wardrobe', 'shade', 'lamp', 'kettle', 'cooker', 'stove', 'desk', 'pc']);

test('everything the shop sells for the room has a place in it', () => {
  for (const id of ITEM_IDS) {
    const { part, slot } = itemOf(id);
    if (part === 'room') assert.ok(slot || CHANGES.has(id) || Object.hasOwn(ROOM_101.places, id), id);
  }
});

test('nothing he buys stands in front of the bed, the door or the kitchen', () => {
  const free = [[64, 106, 12, 34], [92, 140, 24, 20], [118, 112, 40, 10]] as const;
  for (const [id, { wall }] of Object.entries(ROOM_101.places)) {
    if (!wall) continue;
    const [x, y, w, h] = wall;
    for (const [fx, fy, fw, fh] of free) assert.ok(x >= fx + fw || fx >= x + w || y >= fy + fh || fy >= y + h, `${id} blocks ${fx},${fy}`);
  }
});

test('every thing in the shop has a picture', () => {
  for (const id of ITEM_IDS) assert.ok(render(pictures[id]()).data.some(value => value > 0), id);
});
