import assert from 'node:assert/strict';
import test from 'node:test';
import { lightAt, mixColor, toColor, toRgb } from './light.ts';
import { skyAt } from './weather.ts';

const at = (day: number, hour: number) => lightAt(day, hour * 60, skyAt(day, hour * 60));

test('colours survive the trip through their channels', () => {
  for (const color of [0x000000, 0xffffff, 0x12ab7f]) assert.equal(toColor(toRgb(color)), color);
  assert.equal(mixColor(0x000000, 0xffffff, 0), 0x000000);
});

test('evening is warm, the hour after it is blue, and noon is left alone', () => {
  // A clear day in spring, when neither the season nor the smoke adds much colour of its own.
  const warmth = (hour: number) => at(26, hour).grade.gain[0] - at(26, hour).grade.gain[2];
  assert.ok(warmth(17.5) > 0.3);
  assert.ok(warmth(18.5) < -0.1);
  assert.ok(Math.abs(warmth(12)) < 0.12);
});

test('street lamps burn all night and in the gloom of a storm, but not at noon', () => {
  assert.equal(at(3, 23).lamps, 1);
  assert.equal(at(3, 12).lamps, 0);
  assert.ok(lightAt(5, 12 * 60, { ...skyAt(5, 12 * 60), rain: 1, overcast: 1 }).lamps > 0.5);
});

test('smoke takes the gold out of an evening', () => {
  assert.ok(at(3, 17.5).gold > at(1, 17.5).gold);
});

test('no hour of any season is too dark or too bright to play in', () => {
  for (let day = 1; day <= 56; day++) {
    for (let hour = 0; hour < 24; hour++) {
      const { gain, contrast, saturation } = at(day, hour).grade;
      const brightness = gain[0] * 0.3 + gain[1] * 0.59 + gain[2] * 0.11;
      assert.ok(brightness > 0.78 && brightness < 1.22, `day ${day} at ${hour}: ${brightness}`);
      assert.ok(contrast > 0.88 && contrast < 1.2 && saturation > 0.6 && saturation < 1.3);
    }
  }
});
