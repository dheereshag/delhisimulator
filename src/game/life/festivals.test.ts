import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cellAt, cellsOf, middleOf, opposite, PATTERNS } from '../art/festivals/floor.ts';
import { FESTIVALS, YEAR } from '../calendar.ts';
import { ball, ready, roll } from '../minigames/kitchen/dough.ts';
import { full, pour, seat } from '../minigames/kitchen/row.ts';
import { createInitialState } from '../simulation.ts';
import { FESTIVE } from '../systems/festivals/posts.ts';
import { postAt } from '../systems/gali/routine.ts';
import { inLane } from '../art/gali/plan.ts';
import { burst, fly, SHELLS } from '../systems/festivals/sparks.ts';
import type { SimState } from '../types.ts';
import { raining } from '../weather.ts';
import { BEAT, dancedAt, land, phrase, ROUNDS } from './dance.ts';
import { AHEAD, carries, cupAwaits, doneFor, festivalsSchema, finish, keepsake, KEPT, missed, occasionOn, pack, patchFestivals, pay, remember, settleTab, stainOn, took } from './festivals.ts';
import { lifeSchema } from './index.ts';
import { stat } from './stats.ts';
import { thisYear } from './yearbook.ts';

const on = (day: number, change: Partial<SimState> = {}): SimState => ({ ...createInitialState(), day, ...change });
const days = Array.from({ length: YEAR * 2 }, (_, i) => i + 1);
const DIWALI = occasionOn(7)!;

test('the street gets ready three days ahead, and sweeps up for one', () => {
  assert.deepEqual([3, 4, 6, 7, 8, 9].map(day => occasionOn(day)?.since ?? null), [null, -AHEAD, -1, 0, 1, null]);
  assert.deepEqual([occasionOn(7)!.key, occasionOn(7 + YEAR)!.key], ['diwali:1', 'diwali:2']);
  assert.equal(new Set(days.map(day => occasionOn(day)?.id).filter(Boolean)).size, Object.keys(FESTIVALS).length);
});

test('a moment counts once, and so does what it was worth', () => {
  const once = finish(on(7), DIWALI.key, 'lights', { fun: 5, cash: 50 });
  assert.equal(once.balanceInr, on(7).balanceInr + 50);
  assert.equal(finish(once, DIWALI.key, 'lights', { cash: 50 }), once);
  assert.deepEqual(doneFor(once, DIWALI.key), ['lights']);
  assert.equal(took(once, DIWALI.key, ['fireworks']), 0);
});

test('the bag never goes below nothing, and a keepsake is kept once', () => {
  const bagged = pack(on(4), 'sweets', 3);
  assert.equal(carries(pack(bagged, 'sweets', -5), 'sweets'), 0);
  assert.deepEqual(keepsake(keepsake(bagged, 'cup'), 'cup').life.festivals.keepsakes, ['cup']);
});

test('whoever is short has it written down, and it is only crossed out in full', () => {
  const owing = pay(pay(on(4, { balanceInr: 50 }), 120), 240);
  assert.deepEqual([owing.balanceInr, owing.life.festivals.tab], [50, 360]);
  assert.equal(settleTab(owing), owing);
  const even = settleTab({ ...owing, balanceInr: 400 });
  assert.deepEqual([even.balanceInr, even.life.festivals.tab], [40, 0]);
  assert.equal(settleTab(even), even);
});

test('nobody asks for another game until the final has been played', () => {
  assert.deepEqual([34, 35, 36].map(day => cupAwaits(on(day))), [false, true, false]);
  assert.ok(!cupAwaits(finish(on(35), 'league:1', 'final')));
});

test('the neighbours a festival counts on are in the lane, and only in one place', () => {
  for (const [key, hours] of Object.entries(FESTIVE)) for (const [who, posts] of Object.entries(hours!)) {
    assert.ok(posts.every(post => inLane(post) && post.from < post.to), `${key} ${who}`);
    assert.ok(posts.every(({ from }, i) => !i || posts[i - 1].to <= from), `${key} ${who}`);
  }
  for (const who of ['qadir', 'kanta', 'harbans'] as const) for (let minute = 600; minute < 1260; minute += 30) assert.ok(postAt(who, 7, minute), `${who} at ${minute}`);
  for (const who of ['ramphal', 'shabnam', 'leela', 'baldev'] as const) for (let minute = 480; minute < 1200; minute += 30) assert.ok(postAt(who, YEAR, minute), `${who} at ${minute}`);
  assert.equal(postAt('harbans', 21, 1200), null);
});

test('one photograph for each festival and year, and it goes on the wall too', () => {
  const state = remember(on(7), DIWALI, 'Lamps.', ['rohit']);
  assert.equal(remember(state, DIWALI, 'Again.'), state);
  assert.deepEqual([state.life.festivals.album.length, state.life.outings.festivals, stat(state, 'festivals'), stat(state, 'photos')], [1, ['diwali:1'], 1, 1]);
  assert.ok(state.life.outings.postcards.includes('festival-diwali:1'));
  assert.equal(remember({ ...state, day: 7 + YEAR }, occasionOn(7 + YEAR)!, 'Second.').life.festivals.album.length, 2);
});

test('whoever missed it finds a plate for three days', () => {
  assert.deepEqual(days.slice(6, 7 + KEPT + 1).map(day => missed(on(day))?.key ?? null), [null, 'diwali:1', 'diwali:1', 'diwali:1', null]);
  const late = remember(on(8), DIWALI, 'A plate.', [], true);
  assert.equal(missed(late), null);
  assert.equal(stat(late, 'festivals'), 0);
});

test('the colour fades over four days', () => {
  const shares = [28, 29, 30, 31, 32].map(day => stainOn(patchFestivals(on(day), { stained: { day: 28, share: 1 } })));
  assert.deepEqual(shares, [...shares].sort((a, b) => b - a));
  assert.deepEqual([shares[0], shares[4], stainOn(on(28))], [1, 0, 0]);
});

test('older saves open without festivals, and new ones survive the trip', () => {
  const { festivals: _, ...old } = on(7).life;
  assert.deepEqual(lifeSchema.parse(old).festivals, festivalsSchema.parse({}));
  const { life } = remember(finish(on(7), DIWALI.key, 'lights'), DIWALI, 'Lamps.');
  assert.deepEqual(lifeSchema.parse(JSON.parse(JSON.stringify(life))).festivals, life.festivals);
});

test('whatever cannot be done in the rain is never rained off all day', () => {
  for (const { day } of Object.values(FESTIVALS).filter(({ id }) => id !== 'rakhi')) {
    assert.ok([10, 13, 16, 19, 21].some(hour => !raining(day, hour * 60)), `day ${day}`);
  }
});

test('the calendar has eight weeks, eight festivals and only the birthdays he was told', () => {
  const year = thisYear(on(YEAR + 3));
  assert.deepEqual([year.length, year[0].day, year.filter(({ festival }) => festival).length, year.filter(({ today }) => today).length], [YEAR, YEAR + 1, 8, 1]);
  const known = year.flatMap(({ birthdays }) => birthdays);
  assert.ok(known.every(id => id === 'mom' || id === 'guddi'));
});

test('every shape in every floor can be hit, and has a twin across the middle', () => {
  for (const pattern of PATTERNS) cellsOf(pattern).forEach((_, i) => {
    const { x, y } = middleOf(pattern, i);
    assert.equal(cellAt(pattern, x, y), i, `${pattern.name} ${i}`);
    assert.equal(opposite(pattern, opposite(pattern, i)), i);
  });
});

test('the drummer never plays the same step for ever, and one press answers one beat', () => {
  for (let round = 0; round < ROUNDS; round++) {
    const steps = phrase(21, round);
    const at = dancedAt(steps.length, 0);
    assert.deepEqual(land(steps, steps.map(() => null), steps[0], at), { i: 0, how: 'good' });
    assert.equal(land(steps, steps.map(() => null), steps[0], at - BEAT * 1.5), null);
  }
});

test('every shell burns out, and falls while it does', () => {
  for (const shell of SHELLS) {
    const sparks = burst(shell, 0, 0, 0xffffff, () => 0.5);
    let left = sparks;
    for (let t = 0; t < 8 && left.length; t += 0.05) left = left.filter(spark => fly(spark, 0.05));
    assert.ok(sparks.length > 10 && !left.length, shell);
  }
});

test('bread is only done when it has been turned, and a hand goes up before anything is spilt', () => {
  const one = (angle: (i: number) => number): number[] => Array.from({ length: 400 }, (_, i) => i).reduce((dough, i) => roll(dough, angle(i), 0.02), ball(1));
  assert.ok(!ready(one(() => 0)) && ready(one(i => i * 0.05)));
  let [eater] = seat(1, 0, 1);
  while (!full(eater)) eater = pour(eater, 0.016);
  assert.ok(!eater.spilt && pour(pour(eater, 0.3), 0.3).spilt);
});
