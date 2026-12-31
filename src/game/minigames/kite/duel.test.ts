import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KITES, LINES } from '../../life/kites.ts';
import { counter, effective, heightEdge, regrip, wear, type Hand } from './duel.ts';
import { newCraft, type LineMove } from './flight.ts';

const DT = 1 / 60;
const MOVES: readonly LineMove[] = ['hold', 'pull', 'run'];
const hand = (line: LineMove, y = 300, fresh = 1): Hand =>
  ({ line, grip: 1, spec: LINES.saddi, craft: { ...newCraft(KITES.patang, { x: 500, y: 700 }), y, fresh: { pull: fresh, run: fresh } } });
const gain = (mine: Hand, his: Hand): number => wear(mine, his) - wear(his, mine);

test('letting out beats a pull, a pull beats hands that have stopped, and holding firm beats letting out', () => {
  assert.ok(gain(hand('run'), hand('pull')) > 0.1);
  assert.ok(gain(hand('pull'), hand('hold')) > 0.1);
  assert.ok(gain(hand('hold'), hand('run')) > 0.1);
  for (const move of MOVES) assert.equal(gain(hand(move), hand(move)), 0);
});

test('the counter is the best answer to every move, fresh or tired', () => {
  for (const line of MOVES) {
    for (const fresh of [1, 0.12]) {
      const his = hand(line, 300, fresh);
      const best = Math.max(...MOVES.map(move => gain(hand(move), his)));
      assert.ok(best - gain(hand(counter(his)), his) < 0.03, `${line} at ${fresh}`);
    }
  }
});

test('a move that goes on too long is no move at all', () => {
  assert.equal(effective(hand('run', 300, 0.2)), 'hold');
  assert.ok(wear(hand('pull', 300, 0.12), hand('hold')) < wear(hand('pull'), hand('hold')) / 2);
});

test('a changed grip needs a moment before it bites, so tapping both keys is no plan', () => {
  const mine = hand('pull');
  regrip(mine, 'run', DT);
  assert.ok(wear(mine, hand('pull')) < wear(hand('run'), hand('pull')) / 5);
  for (let t = 0; t < 1; t += DT) regrip(mine, 'run', DT);
  assert.equal(wear(mine, hand('pull')), wear(hand('run'), hand('pull')));
});

test('height and a better line both count', () => {
  assert.ok(heightEdge(hand('pull', 200).craft, hand('pull', 300).craft) > 0);
  assert.ok(wear(hand('pull', 200), hand('pull', 300)) > wear(hand('pull', 300), hand('pull', 200)));
  const strong: Hand = { ...hand('pull'), spec: LINES.kalaf };
  assert.ok(gain(strong, hand('pull')) > 0);
});
