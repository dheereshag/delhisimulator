import assert from 'node:assert/strict';
import test from 'node:test';
import { weatherIcons } from './art/icons/weather.ts';
import { airAdvice, apology, forecastFor, hoursLeft, summary, weekAhead } from './forecast.ts';
import { rainOn, weatherOn } from './weather.ts';

const DAYS = Array.from({ length: 560 }, (_, i) => i + 6);
const missed = (ahead: number): number =>
  DAYS.filter(day => forecastFor(day, day + ahead).kind !== weatherOn(day + ahead).kind).length / DAYS.length;

test('tomorrow is mostly right and next week less so', () => {
  assert.ok(missed(1) > 0.04 && missed(1) < 0.18);
  assert.ok(missed(7) > missed(1) && missed(7) < 0.5);
});

test('today and the first cloudburst are always announced truthfully', () => {
  for (const day of DAYS) assert.equal(forecastFor(day, day).kind, weatherOn(day).kind);
  for (const today of [1, 2, 3, 4]) assert.equal(forecastFor(today, 5).kind, 'storm');
});

test('a forecast never gets worse as the day comes nearer', () => {
  for (const day of DAYS) {
    const right = [7, 6, 5, 4, 3, 2, 1].map(ahead => forecastFor(day - ahead, day).kind === weatherOn(day).kind);
    assert.deepEqual(right, [...right].sort());
  }
});

test('the department apologises exactly when yesterday’s forecast was wrong', () => {
  for (const day of DAYS) assert.equal(apology(day) !== null, forecastFor(day - 1, day).kind !== weatherOn(day).kind);
});

test('every hour and every day has a picture', () => {
  for (let day = 1; day <= 56; day++) {
    for (const { look } of hoursLeft(day, 0)) assert.ok(look in weatherIcons, look);
    for (const { kind } of weekAhead(day)) assert.ok(kind in weatherIcons, kind);
  }
  assert.equal(hoursLeft(3, 22 * 60 + 40).length, 2);
});

test('today’s line stops promising rain that has already fallen', () => {
  const { from, length } = rainOn(5).at(-1)!;
  assert.notEqual(summary(5, from - 60), summary(5, Math.min(1439, from + length + 5)));
});

test('there is advice for any air', () => {
  for (const aqi of [0, 100, 250, 499, 900]) assert.ok(airAdvice(aqi));
});
