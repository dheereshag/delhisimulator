import assert from 'node:assert/strict';
import { test } from 'node:test';
import { icons } from '../art/icons.ts';
import { createInitialState } from '../simulation.ts';
import type { SimState } from '../types.ts';
import { A_DAY, BIG_TASKS, boardOpen, claim, claimable, deal, finish, refresh, sendOn, STREAK, streakBonus, streakNow, TASKS, thisWeeks, todays } from './dailies.ts';
import { patchQuests, questsOf } from './quests.ts';
import { track } from './stats.ts';

const on = (day: number, from: SimState = createInitialState()): SimState => ({ ...from, phase: 'exploring', alarmRinging: false, day });
/** A day on which this hangs on the board. */
const hung = (id: string, day = 5): SimState => patchQuests(on(day), { daily: { day, ids: [id], start: { [id]: 0 }, ready: [], claimed: [] } });

test('there are enough papers, and each has a picture', () => {
  assert.ok(TASKS.length >= 30);
  assert.equal(new Set([...TASKS, ...BIG_TASKS].map(({ id }) => id)).size, TASKS.length + BIG_TASKS.length);
  for (const { id, icon } of [...TASKS, ...BIG_TASKS]) assert.ok(icon in icons, `${id}: ${icon}`);
});

test('three different kinds every day, never the same two days running', () => {
  let state = createInitialState();
  let before: string[] = [];
  const seen = new Set<string>();
  for (let day = 2; day <= 60; day++) {
    state = refresh(on(day, state));
    const { ids } = questsOf(state).daily;
    assert.equal(ids.length, A_DAY, `day ${day}`);
    assert.equal(new Set(TASKS.filter(({ id }) => ids.includes(id)).map(({ kind }) => kind)).size, A_DAY);
    assert.ok(!ids.some(id => before.includes(id)), `day ${day}`);
    ids.forEach(id => seen.add(id));
    before = ids;
  }
  assert.ok(seen.size >= 15, String(seen.size));
});

test('the same day deals the same papers, and a second look changes nothing', () => {
  const state = refresh(on(9));
  assert.deepEqual(deal(on(9)).map(({ id }) => id), questsOf(state).daily.ids);
  assert.equal(refresh(state), state);
});

test('the board stays shut on the first day, except for somebody who knows it', () => {
  assert.equal(boardOpen(on(1)), false);
  assert.equal(refresh(on(1)).life.quests.daily.day, 0);
  assert.equal(boardOpen(patchQuests(on(1), { newcomer: false })), true);
});

test('only what happens after the paper went up counts', () => {
  const experienced = track(on(5), 'deliveries', 50);
  const state = patchQuests(experienced, { daily: { day: 5, ids: ['two'], start: { two: 50 }, ready: [], claimed: [] } });
  assert.equal(todays(state)[0].have, 0);
  assert.equal(claim(state, 'two'), null);
  assert.equal(todays(track(state, 'deliveries', 2))[0].done, true);
});

test('a finished paper is paid once', () => {
  const state = track(hung('two'), 'deliveries', 2);
  const paid = claim(state, 'two')!;
  assert.ok(paid.state.balanceInr > state.balanceInr);
  assert.ok(paid.state.life.skills.riding > state.life.skills.riding);
  assert.equal(claim(paid.state, 'two'), null);
  assert.equal(claimable(state) - claimable(paid.state), 1);
});

test('what is finished stays finished, and is news once', () => {
  const state = finish(track(hung('two'), 'deliveries', 2));
  assert.deepEqual(state.now.map(({ id }) => id), ['two']);
  assert.equal(finish(state.state).now.length, 0);
  const undone = track(state.state, 'deliveries', -2);
  assert.equal(todays(undone)[0].done, true);
  const collected = claim(track(hung('two'), 'deliveries', 2), 'two')!;
  assert.equal(finish(collected.state).now.length, 0);
});

test('money that nobody fetched is sent on the next day, once, and counts for the day before', () => {
  const evening = patchQuests(finish(track(hung('two'), 'deliveries', 2)).state, { taskStreak: 2, streakOn: 4 });
  assert.equal(sendOn(evening).now.length, 0);
  const sent = sendOn({ ...evening, day: 6 });
  assert.equal(sent.now[0].bonus, STREAK[3]);
  assert.deepEqual([questsOf(sent.state).streakOn, questsOf(sent.state).taskStreak], [5, 3]);
  assert.ok(sent.state.balanceInr > evening.balanceInr);
  assert.equal(sendOn(sent.state).now.length, 0);
  assert.equal(sendOn(refresh(sent.state)).now.length, 0);
});

test('the large paper is sent on, too, when the week is over', () => {
  const week = patchQuests(on(6), { weekly: { day: 1, ids: ['w-orders'], start: { 'w-orders': 0 }, ready: ['w-orders'], claimed: [] } });
  assert.equal(sendOn({ ...week, day: 7 }).now.length, 0);
  const sent = sendOn({ ...week, day: 8 });
  assert.equal(sent.now.length, 1);
  assert.ok(sent.now[0].gets.startsWith(BIG_TASKS[0].prize));
  assert.equal(sendOn(sent.state).now.length, 0);
});

test('days in a row count, pay on the third and the seventh, and end when one is missed', () => {
  assert.deepEqual([1, 2, 3, 7, 10, 14].map(streakBonus), [0, 0, STREAK[3], STREAK[7], STREAK[3], STREAK[7]]);
  const third = patchQuests(track(hung('two'), 'deliveries', 2), { taskStreak: 2, streakOn: 4 });
  const paid = claim(third, 'two')!;
  assert.equal(paid.bonus, STREAK[3]);
  assert.equal(streakNow(paid.state), 3);
  assert.equal(streakNow({ ...paid.state, day: 7 }), 0);
});

test('one large paper hangs all week, and the next week brings another', () => {
  const first = refresh(on(3));
  const { id } = thisWeeks(first)!.task;
  assert.equal(thisWeeks(refresh(on(6, first)))!.task.id, id);
  assert.notEqual(thisWeeks(refresh(on(8, first)))!.task.id, id);
});
