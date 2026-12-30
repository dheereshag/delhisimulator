import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WINS } from '../../systems/terrace/lines.ts';
import { FLYERS } from './rivals.ts';
import { CUP_CUTS, rulesFor, type KiteRound } from './rounds.ts';

const round = (change: Partial<KiteRound>): KiteRound =>
  ({ mode: 'ladder', tier: 0, rack: ['patang', 'patang', 'akhbar'], line: 'saddi', lesson: false, texture: '', music: false, ...change });
const rules = (change: Partial<KiteRound> = {}) => rulesFor(round(change), () => 0.5);

test('ten people fly, each has a place on the ladder, and beating all but the last has a line', () => {
  assert.equal(FLYERS.length, 10);
  assert.equal(new Set(FLYERS.map(({ id }) => id)).size, 10);
  assert.equal(WINS.length, FLYERS.length - 1);
  FLYERS.forEach(({ name }, tier) => assert.equal(rules({ tier }).next(0)?.name, name));
});

test('beginners get two cuts and no birds, everybody else three and some', () => {
  assert.deepEqual([rules().target, rules().birds], [2, false]);
  assert.deepEqual([rules({ tier: 4 }).target, rules({ tier: 4 }).birds], [3, true]);
  assert.equal(rules({ mode: 'evening' }).target, 0);
  assert.equal(rules({ mode: 'cup' }).target, CUP_CUTS);
  assert.equal(rules({ mode: 'cup' }).next(3)?.design, 'tricolour');
});

test('only the shiny spool catches wings, and it finds some even against a beginner', () => {
  assert.equal(rules().snags, false);
  assert.deepEqual([rules({ line: 'chamak' }).snags, rules({ line: 'chamak' }).birds], [true, true]);
});
