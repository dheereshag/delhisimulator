import assert from 'node:assert/strict';
import test from 'node:test';
import { KITES } from '../../life/kites.ts';
import { newCraft, type Stick } from './flight.ts';
import { Lesson } from './lesson.ts';
import { HOME } from './match.ts';

const craft = { ...newCraft(KITES.patang, HOME), y: 200 };
const secondsUntil = (lesson: Lesson, stick: () => Stick): number => {
  let time = 0;
  for (; !lesson.over && time < 100; time += 0.05) lesson.update(0.05, craft, stick());
  return time;
};

test('the lesson is short for somebody who does what the sign says', () => {
  const lesson = new Lesson();
  const asTold = (): Stick => ({ turn: lesson.cue === 'turn' ? 1 : 0, line: lesson.cue === 'pull' ? 'pull' : lesson.cue === 'run' ? 'run' : 'hold' });
  assert.ok(secondsUntil(lesson, asTold) < 4);
});

test('and it ends by itself for somebody who does not', () => {
  assert.ok(secondsUntil(new Lesson(), () => ({ turn: 0, line: 'hold' })) < 31);
});
