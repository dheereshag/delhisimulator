import assert from 'node:assert/strict';
import test from 'node:test';
import { dayRoll } from '../../weather.ts';
import { BEST, Manners, PATIENCE, POISE, SECOND } from './manners.ts';
import { COURSES, hints, SERVED, SPOONS } from './table.ts';

const DT = 1 / 60;
const evening = (day: number): Manners => {
  let salt = 0;
  return new Manners(() => dayRoll(day, salt++));
};
const until = (meal: Manners, ready: () => boolean): void => {
  for (let i = 0; i < 3000 && !ready(); i++) meal.step(DT);
};
const reach = (meal: Manners, spoon: number): void => {
  while (meal.hand !== spoon) meal.move(1);
};

test('there are eleven spoons, no two alike, and every course has its own', () => {
  assert.equal(SPOONS.length, 11);
  assert.equal(new Set(SPOONS.map(({ bowl, metal }) => bowl + metal)).size, 11);
  assert.equal(new Set(COURSES.map(({ spoon }) => spoon)).size, COURSES.length);
});

test('both hints together leave one spoon, and the first one alone never does it for all', () => {
  for (const course of COURSES) {
    for (const flip of [true, false]) assert.notEqual(...hints(course, flip) as [string, string]);
    const { bowl, metal } = SPOONS[course.spoon];
    assert.equal(SPOONS.filter(spoon => spoon.bowl === bowl && spoon.metal === metal).length, 1, course.name);
  }
  assert.ok(COURSES.some(({ spoon }) => SPOONS.filter(({ bowl }) => bowl === SPOONS[spoon].bowl).length > 1));
});

test('somebody who listens has a perfect evening', () => {
  const meal = evening(3);
  while (meal.phase !== 'over') {
    reach(meal, meal.course.spoon);
    meal.press();
    until(meal, () => meal.clock > 0.1 && Math.abs(meal.chatter) < 0.1);
    meal.press();
    until(meal, () => meal.phase === 'choose' || meal.phase === 'over');
  }
  assert.ok(meal.won);
  assert.equal(meal.score, BEST);
  assert.equal(meal.tasted, SERVED);
});

test('three looks end it, and doing nothing is noticed too', () => {
  const meal = evening(5);
  until(meal, () => meal.poise < POISE);
  assert.equal(meal.last, 'late');
  until(meal, () => meal.phase === 'over');
  assert.equal(meal.won, false);
  assert.ok(SECOND < PATIENCE);
});

test('the lady opposite is a help on most evenings, but not to be trusted', () => {
  let [right, wrong, waiting] = [0, 0, 0];
  for (let day = 0; day < 40; day++) {
    const { courses, neighbour } = evening(day);
    neighbour.forEach((spoon, i) => {
      if (spoon === null) waiting++;
      else if (spoon === courses[i].spoon) right++;
      else wrong++;
    });
  }
  assert.ok(right > wrong * 2 && wrong > 0 && waiting > 0, `${right} ${wrong} ${waiting}`);
});
