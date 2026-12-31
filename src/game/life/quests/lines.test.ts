import assert from 'node:assert/strict';
import test from 'node:test';
import { briefly, leading, listed, SHOWN } from './lines.ts';

const [order, rumour, shift, goal, plan] = [{ order: 1, offer: true }, { order: 9, offer: true }, { order: 2 }, {}, { order: 5 }];

test('the arrow follows what he has taken on, however loud the offers are', () => {
  assert.equal(leading([goal, order, shift]), shift);
  assert.equal(leading([order, rumour, goal]), goal);
  assert.equal(leading([order, rumour]), undefined);
});

test('a warning that he can do nothing about on the spot does not take the arrow away', () => {
  const slips = { order: 4, standing: true };
  assert.equal(leading([slips, goal]), goal);
  assert.equal(leading([slips]), undefined);
  assert.deepEqual(listed([goal, slips]), [slips, goal]);
});

test('the list is short, in order, and has room for one offer', () => {
  assert.deepEqual(listed([goal, rumour, order]), [order, goal]);
  const all = listed([goal, plan, shift, rumour, order]);
  assert.deepEqual(all, [order, shift, plan]);
  assert.equal(all.length, SHOWN.all);
});

test('what he is in the middle of has the list to itself', () => {
  const meeting = { order: 2, alone: true };
  assert.deepEqual(listed([order, meeting, shift]), [meeting]);
});

test('a line says as many whole sentences as fit, and always the first', () => {
  assert.equal(briefly('Hold your own passport', 'The postman needs a signature. Somebody has to be at the gate'), 'The postman needs a signature');
  assert.equal(briefly('Win a match', 'After four. In chalk'), 'After four. In chalk');
  assert.equal(briefly('A title that is already quite a bit longer than most of the titles are', 'Go on'), 'Go on');
});
