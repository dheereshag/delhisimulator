import assert from 'node:assert/strict';
import test from 'node:test';
import { shortened, writtenWidth } from './handwriting.ts';
import { namePlate } from './office.ts';

test('every name fits on the door, whole if there is room', () => {
  assert.equal(shortened('Aman', 40), 'Aman');
  for (const name of ['Wwwwwwwwwwww', 'Zoë Ōkami-Li', 'अमन कुमार']) assert.ok(writtenWidth(shortened(name, 40)) <= 40);
  assert.match(shortened('Bartholomew', 30), /^Bar\w*\.$/);
});

test('the sign over his desk takes the first name, in letters the company has', () => {
  const letters = (name: string): number => (namePlate(name).w - 1) / 4;
  assert.deepEqual(['Zoë', 'Jean-Luc', 'Bartholomew', '李小龍'].map(letters), [3, 4, 6, 3]);
});
