import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { galiSchema, initialGali } from './gali.ts';
import {
  candidates, clearLate, dawn, didToday, floodAt, goodwill, keep, keeps, kindness, LATE, lend, loanDue, MORNING_IDS, morningOn, outlook, respectBy, rudeHorn,
  settle, SHUTTER, takeBack, tierOf, waterList, waterOn,
} from './lane.ts';

const on = (day: number, respect = 10, minuteOfDay = 420): SimState => {
  const state = createInitialState();
  return { ...state, day, minuteOfDay, life: { ...state.life, gali: { ...initialGali(), respect } } };
};

/** A year and a bit, remembering what he has seen. */
function mornings(days: number, respect = 10): Array<{ day: number; id: string | null }> {
  let state = on(1, respect);
  return Array.from({ length: days }, (_, i) => {
    state = dawn({ ...state, day: i + 1 });
    return { day: i + 1, id: state.life.gali.today.morning };
  });
}

test('the water list moves him up with his name, from last to first', () => {
  const at = (respect: number) => waterList(on(1, respect));
  assert.deepEqual([0, 20, 45, 75, 100].map(respect => at(respect).place), [24, 20, 14, 7, 1]);
  assert.equal(at(44).next?.at, 45);
  assert.equal(at(100).next, null);
});

test('an old save gets a lane, and a damaged one gets a new one', () => {
  assert.deepEqual(galiSchema.parse({}), initialGali());
  assert.equal(galiSchema.parse({ respect: 33 }).respect, 33);
  assert.equal(galiSchema.safeParse({ respect: 400 }).success, false);
});

test('respect stays between nobody and family', () => {
  assert.deepEqual([0, 19, 20, 44, 45, 74, 75, 100].map(tierOf), [0, 0, 1, 1, 2, 2, 3, 3]);
  assert.equal(respectBy(on(3, 98), 9).life.gali.respect, 100);
  assert.equal(respectBy(on(3, 1), -9).life.gali.respect, 0);
});

test('a kindness counts once a day', () => {
  const once = kindness(on(4), 'bucket', 3, { fun: 0.1 });
  assert.equal(once.life.gali.respect, 13);
  assert.ok(didToday(once, 'bucket'));
  assert.equal(kindness(once, 'bucket', 3), once);
  assert.equal(kindness({ ...once, day: 5 }, 'bucket', 3).life.gali.respect, 16);
});

test('nobody buys the lane in one evening, however many buckets he carries', () => {
  const busy = (state: SimState): SimState => Array.from({ length: 30 }).reduce<SimState>((now, _, i) => kindness(now, 'small-' + i, 3), state);
  const day4 = busy(on(4));
  assert.equal(day4.life.gali.respect, 16);
  assert.equal(goodwill(day4), 0);
  assert.equal(goodwill({ ...day4, day: 5 }), 6);
  const days = (from: number, to: number): number => {
    let [state, count] = [on(4, from), 0];
    for (; state.life.gali.respect < to; count++) state = { ...busy(state), day: state.day + 1 };
    return count;
  };
  assert.ok(days(10, 20) <= 3 && days(20, 45) >= 5 && days(45, 75) >= 7);
});

test('the first two mornings are gentle, and no morning comes back within ten days', () => {
  const year = mornings(120);
  assert.deepEqual(year.slice(0, 2).map(({ id }) => id), [null, null]);
  const last = new Map<string, number>();
  for (const { day, id } of year) {
    if (!id || id === 'flood') continue;
    assert.ok(day - (last.get(id) ?? -99) >= 10, `${id} came back on day ${day}`);
    last.set(id, day);
  }
});

test('most days something is in the way, never every day, and a year shows nearly all of it', () => {
  const year = mornings(112).slice(2);
  const busy = year.filter(({ id }) => id).length / year.length;
  assert.ok(busy > 0.5 && busy < 0.85, String(busy));
  assert.ok(new Set(year.map(({ id }) => id)).size >= 20);
});

test('the weather decides before anybody else does', () => {
  const dry = { day: 9, sunday: false, flood: 0, fog: 0, stormed: false, wedding: true, digging: false, respect: 10 };
  assert.deepEqual(candidates({ ...dry, flood: 0.9 }, {}), ['flood']);
  assert.equal(morningOn({ ...dry, flood: 0.9 }, {}), 'flood');
  assert.ok(!candidates(dry, {}).includes('fog') && candidates({ ...dry, fog: 0.9 }, {}).includes('fog'));
  assert.ok(!candidates({ ...dry, sunday: true }, {}).includes('school'));
  assert.ok(candidates({ ...dry, digging: true }, {}).includes('sewer'));
  assert.ok(!candidates({ ...dry, respect: 30 }, {}).includes('gate'));
  assert.ok(candidates(dry, { cow: 2 }).every(id => id !== 'cow'));
  assert.ok(MORNING_IDS.length >= 25);
});

test('the day is dealt once, and friends move half of it out of the way', () => {
  const first = dawn(on(9));
  assert.equal(dawn(first), first);
  const eased = Array.from({ length: 80 }, (_, i) => dawn(on(i + 3, 60)).life.gali.today).filter(({ morning }) => morning);
  const share = eased.filter(({ state }) => state === 'eased').length / eased.length;
  assert.ok(share > 0.2 && share < 0.7, String(share));
  assert.ok(Array.from({ length: 40 }, (_, i) => dawn(on(i + 3)).life.gali.today.state).every(state => state !== 'eased'));
});

test('a morning is settled once, and settles itself by late morning', () => {
  const day = MORNING_IDS.length && [...Array(30).keys()].map(i => i + 3).find(i => dawn(on(i)).life.gali.today.state === 'open')!;
  const open = dawn(on(day));
  const done = settle(open, 4);
  assert.equal(done.life.gali.respect, 14);
  assert.equal(settle(done, 4), done);
  assert.equal(clearLate(open), open);
  assert.equal(clearLate({ ...open, minuteOfDay: LATE }).life.gali.today.state, 'done');
});

test('a loan between neighbours goes out once and comes back once', () => {
  const poor = { ...on(5), balanceInr: SHUTTER.amount - 1 };
  assert.equal(lend(poor), poor);
  const rich = { ...on(5), balanceInr: 5000 };
  const lent = lend(rich);
  assert.equal(lent.balanceInr, 3000);
  assert.equal(lend(lent), lent);
  assert.ok(!loanDue({ ...lent, day: 25 }) && loanDue({ ...lent, day: 26 }));
  const back = takeBack({ ...lent, day: 26 });
  assert.equal(back.balanceInr, 5000);
  assert.equal(takeBack(back), back);
});

test('water, floods and horns keep their hours', () => {
  assert.ok(waterOn(300) && waterOn(449) && !waterOn(450) && waterOn(1050) && !waterOn(720));
  assert.equal(floodAt(3, 440), 0);
  assert.ok(floodAt(50, 450) > 0.9);
  assert.ok(floodAt(17, 1200) <= 0.25);
  assert.ok(rudeHorn(430, false) && !rudeHorn(600, false) && rudeHorn(600, true) && !rudeHorn(1000, true));
  const marked = keep(on(4), 'tyre');
  assert.ok(keeps(marked, 'tyre') && keep(marked, 'tyre') === marked);
});
