import assert from 'node:assert/strict';
import test from 'node:test';
import { FURNITURE, LAYOUT, ROOM, SOLID } from '../../art/gym/plan.ts';
import { HOUSE_IDS } from '../../life/gym.ts';
import { isOpen, womensHours } from '../../life/gym/houses.ts';
import { createInitialState } from '../../simulation.ts';
import { present, ROTA } from './rota.ts';

test('nobody is in two places, and no machine has two people on it', () => {
  for (const house of HOUSE_IDS) for (let minuteOfDay = 0; minuteOfDay < 1440; minuteOfDay += 15) {
    if (!isOpen(house, minuteOfDay)) continue;
    const here = present({ ...createInitialState(), minuteOfDay }, house);
    const machines = here.flatMap(({ on }) => on ? [on.station] : []);
    assert.equal(new Set(here.map(({ who }) => who)).size, here.length, `${house} ${minuteOfDay}`);
    assert.equal(new Set(machines).size, machines.length, `${house} ${minuteOfDay}`);
    assert.ok(here.length, `${house} has somebody at ${minuteOfDay}`);
  }
});

test('every machine somebody uses is there, and people stand on the floor', () => {
  for (const { who, house, on, at = [] } of ROTA) {
    if (on) assert.ok(LAYOUT[house][on.station], `${who} needs ${on.station}`);
    const solid = [...FURNITURE[house], ...Object.entries(LAYOUT[house]).flatMap(([id, m]) => {
      const rect = SOLID[id as keyof typeof SOLID];
      return rect ? [[m!.x + rect[0], m!.y + rect[1], rect[2], rect[3]]] : [];
    })];
    for (const { x, y } of at) {
      assert.ok(y > ROOM.wall && y < ROOM.h - 14, `${who} at ${x}, ${y}`);
      assert.ok(!solid.some(([l, t, w, h]) => x > l - 3 && x < l + w + 3 && y > t && y < t + h + 2), `${who} stands in something at ${x}, ${y}`);
    }
  }
});

test('men leave in the women’s hours, so nobody but Tanvi and Kunal is written down for them', () => {
  const state = { ...createInitialState(), minuteOfDay: 900 };
  assert.ok(womensHours('fittown', 900));
  assert.deepEqual(present(state, 'fittown').map(({ who }) => who).sort(), ['kunal', 'tanvi']);
});
