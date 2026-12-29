import assert from 'node:assert/strict';
import test from 'node:test';
import { companies } from './companies.ts';
import { WORLD_HEIGHT, WORLD_WIDTH } from './config.ts';
import {
  campuses, campusWalls, deskFor, districtLighting, districtWalls, parkingDirection, ring, workplaceZone,
} from './district.ts';

test('all five desks require the correct employer and each entrance has separate parking', () => {
  for (const { id } of Object.values(companies)) {
    const { x, y } = deskFor(id);
    for (const other of Object.values(companies)) {
      assert.equal(workplaceZone(x, y, other.id), id === other.id ? 'office' : 'street');
    }
  }
  assert.equal(parkingDirection(1896, 310), 'Parking →');
  assert.equal(parkingDirection(2010, 325), null);
  assert.equal(parkingDirection(884, 320), undefined);
  for (const { x, y } of campuses) {
    assert.equal(parkingDirection(x + 160, y + 190), '← Parking');
    assert.equal(parkingDirection(x + 58, y + 190), null);
  }
});

test('the market exit, full ring road and paths from the parking bays to desks stay clear', () => {
  const walls = [...districtWalls(), ...campuses.flatMap(campusWalls)];
  function clear(x: number, y: number, half = 6) {
    assert.ok(!walls.some(([l, t, w, h]) => x + half > l && x - half < l + w && y + half > t && y - half < t + h), x + ',' + y);
  }
  for (let y = 415; y < ring.y + ring.radius; y += 4) clear(ring.x, y, 15);
  for (let i = 0; i < 720; i++) {
    const angle = i * Math.PI / 360;
    clear(ring.x + Math.cos(angle) * ring.radius, ring.y + Math.sin(angle) * ring.radius, 26);
  }
  for (const { x, y } of campuses) {
    for (let dx = 54; dx <= 160; dx++) clear(x + dx, y + 192);
    for (let dy = 192; dy >= 106; dy--) clear(x + 160, y + dy);
    for (let dx = 160; dx <= 220; dx++) clear(x + dx, y + 106);
  }
});

test('campus and street lighting cover the extension once', () => {
  const { office, street } = districtLighting();
  const area = [...office, ...street].reduce((sum, [, , w, h]) => sum + w * h, 0);
  assert.equal(area, (WORLD_HEIGHT - 480) * WORLD_WIDTH);
});
