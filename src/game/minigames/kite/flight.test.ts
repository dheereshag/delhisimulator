import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KITES, type KiteId } from '../../life/kites.ts';
import { crashed, fly, heightOf, newCraft, SKY, UP, Wind, type Craft, type Stick } from './flight.ts';
import { crossing, distanceTo, hang } from './string.ts';

const IDS = Object.keys(KITES) as KiteId[];
const DT = 1 / 60;

function flyFor(seconds: number, stick: Stick, kite: KiteId = 'patang', day = 20): Craft {
  const craft = newCraft(KITES[kite], { x: SKY.w / 2, y: SKY.floor });
  const wind = new Wind(day, () => 0.5);
  for (let t = 0; t < seconds; t += DT) {
    wind.update(DT);
    fly(craft, stick, wind, DT);
  }
  return craft;
}

test('every kite climbs when it is pulled, in a fair wind and on a still day', () => {
  for (const kite of IDS) {
    for (const day of [2, 20, -34]) {
      const craft = flyFor(6, { turn: 0, line: 'pull' }, kite, day);
      assert.ok(heightOf(craft.y) > 0.55, `${kite} at ${day}`);
      assert.ok(!crashed(craft));
    }
  }
});

test('left alone it neither falls out of the sky nor leaves it', () => {
  for (const kite of IDS) {
    const craft = flyFor(40, { turn: 0, line: 'hold' }, kite);
    assert.ok(!crashed(craft) && craft.y > 0 && craft.x > 0 && craft.x < SKY.w, kite);
  }
});

test('a slack line makes it spin, and a tail keeps it from spinning', () => {
  const spinOf = (kite: KiteId): number => Math.abs(flyFor(2, { turn: 0, line: 'run' }, kite).spinning);
  assert.ok(spinOf('patang') > 2);
  assert.ok(spinOf('dumdaar') < spinOf('patang') / 2);
});

test('a kite with its nose down dives when pulled', () => {
  const craft = { ...newCraft(KITES.patang, { x: 540, y: SKY.floor }), y: 200, vy: 0, heading: -UP };
  const wind = new Wind(20, () => 0.5);
  for (let t = 0; t < 1; t += DT) fly(craft, { turn: 0, line: 'pull' }, wind, DT);
  assert.ok(craft.y > 290);
});

test('wind is stronger higher up, blows the way the day does, and every gust is announced', () => {
  const wind = new Wind(-25, () => 0.5);
  assert.ok(wind.lift(80) > wind.lift(600));
  assert.ok(wind.side(300) < 0);
  let announced = false;
  let gusts = 0;
  for (let t = 0; t < 60; t += DT) {
    const before = wind.gust;
    wind.update(DT);
    announced ||= wind.gustComing;
    if (!before && wind.gust) {
      assert.ok(announced);
      announced = false;
      gusts++;
    }
  }
  assert.ok(gusts >= 4);
});

test('lines that cross are found where they cross, and a loose one sags', () => {
  const mine = hang({ x: 100, y: 600 }, { x: 400, y: 100 }, 0);
  const his = hang({ x: 400, y: 600 }, { x: 100, y: 100 }, 0);
  const at = crossing(mine, his)!;
  assert.ok(Math.abs(at.x - 250) < 25 && at.y > 300 && at.y < 420);
  assert.equal(crossing(mine, hang({ x: 700, y: 600 }, { x: 800, y: 100 }, 0)), null);
  assert.ok(distanceTo(mine, at) < 4);
  assert.ok(hang(mine.from, mine.to, 1).bend.y > mine.bend.y + 50);
});
