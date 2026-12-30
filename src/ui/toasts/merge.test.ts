import assert from 'node:assert/strict';
import { test } from 'node:test';
import { merge, staying } from './merge.ts';

const some = (...titles: string[]) => titles.map(title => ({ title }));

test('what he can read at once is left alone', () => {
  assert.deepEqual(merge(some('a', 'b', 'c'), 3), some('a', 'b', 'c'));
});

test('repeats are counted and the rest shares one note', () => {
  assert.deepEqual(merge(some('a', 'a', 'b'), 3).map(({ title }) => title), ['a ×2', 'b']);
  const [first, second, rest] = merge(some('a', 'b', 'c', 'd', 'e'), 3);
  assert.deepEqual([first.title, second.title, rest.title, rest.text], ['a', 'b', 'And 3 more', 'c · d · e']);
});

test('a letter stays longer than a price', () => {
  assert.ok(staying({ title: 'Raju has written', text: 'x'.repeat(130) }) > staying({ title: '₹40' }));
});
