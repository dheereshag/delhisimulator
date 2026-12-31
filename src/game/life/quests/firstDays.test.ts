import assert from 'node:assert/strict';
import { test } from 'node:test';
import { icons } from '../../art/icons.ts';
import { createInitialState } from '../../simulation.ts';
import type { SimState } from '../../types.ts';
import { patchQuests, questsOf } from '../quests.ts';
import { track } from '../stats.ts';
import { arrive, ARRIVALS, nextArrival, noticeUsed, quiet, unlocked, type Feature } from './arrivals.ts';
import { learn, stepNow, STEPS, taught, whereabouts, type Moment, type Whereabouts } from './firstDays.ts';
import { dayCard, isNewDay, wake } from './morning.ts';

const at = (day = 1, minuteOfDay = 430): SimState => ({ ...createInitialState(), phase: 'exploring', alarmRinging: false, day, minuteOfDay });
const when = (state: SimState, where: Whereabouts = 'home'): Moment => ({ state, where, scooter: { x: 0, y: 0 } });
const FEATURES = Object.keys(ARRIVALS) as Feature[];
/** These wait for something he does, on whatever day that is. */
const EARNED: readonly Feature[] = ['skills', 'calls', 'fly', 'abroad'];
const TRAVEL: readonly Feature[] = ['fly', 'abroad'];

test('the first steps come one at a time, and in any order he likes', () => {
  assert.equal(stepNow(when(at()))!.id, 'hello');
  const out = learn(when(at(), 'lane'));
  assert.equal(stepNow(when(out, 'lane'))!.id, 'road');
  const onFoot = learn(when(at(), 'city'));
  assert.equal(stepNow(when(onFoot, 'city'))!.id, 'ride', 'the scooter is at the stand by the road');
  const riding = learn(when({ ...at(), riding: true }, 'city'));
  assert.equal(stepNow(when(riding, 'city'))!.id, 'order');
  assert.equal(taught(riding, 'road'), true);
  assert.ok(STEPS.every(({ silent, icon }) => silent || icon in icons));
});

test('after the first order there is tea, and in the evening a bed', () => {
  const rider = learn(when(track(at(1, 560), 'deliveries'), 'city'));
  assert.equal(stepNow(when(rider, 'city'))!.id, 'eat');
  // Whatever he has left undone, the afternoon and the evening still come.
  assert.deepEqual([800, 1000, 1250].map(minuteOfDay => stepNow(when({ ...rider, minuteOfDay }, 'city'))!.id), ['desk', 'game', 'bed']);
});

test('nobody is sent out of the office for a tea, but he may faint there', () => {
  const inside = (day: number, minuteOfDay: number, more = {}): Moment => when({ ...at(day, minuteOfDay), zone: 'office', arrivedAt: 528, ...more }, 'city');
  assert.equal(stepNow(when(at(2, 528), 'city'))!.id, 'eat');
  assert.deepEqual([528, 700, 1000].map(minute => stepNow(inside(2, minute))), [null, null, null]);
  assert.equal(stepNow(inside(2, 700, { health: 12 }))!.id, 'faint');
  assert.equal(stepNow(inside(2, 1090))!.id, 'game', 'the shift is over');
});

test('nobody who has played before, or who would rather be alone, is told anything', () => {
  assert.equal(stepNow(when(patchQuests(at(), { newcomer: false }))), null);
  assert.equal(stepNow(when(patchQuests(at(), { alone: true }))), null);
  assert.equal(stepNow(when(at(9))), null);
});

test('indoors, lane, city and beyond', () => {
  assert.deepEqual([whereabouts({ zone: 'room' }, null), whereabouts({ zone: 'street' }, 'gali'), whereabouts({ zone: 'street' }, null), whereabouts({ zone: 'street' }, 'hall')], ['home', 'lane', 'city', 'away']);
});

test('the phone starts small, and never takes anything away', () => {
  const day1 = noticeUsed(at());
  assert.deepEqual(FEATURES.filter(id => unlocked(day1, id)), ['goals', 'gig', 'contacts']);
  assert.ok(FEATURES.every(id => unlocked(patchQuests(at(), { newcomer: false }), id)));
  assert.deepEqual(FEATURES.filter(id => !unlocked(at(20), id)), TRAVEL);
  assert.ok(unlocked({ ...at(20), life: { ...at(20).life, papers: { ...at(20).life.papers, stage: 'issued' } } }, 'gym'));
  assert.ok(unlocked(track(at(2), 'photos'), 'gallery'));
  assert.equal(quiet(at()), true);
  assert.equal(quiet(at(2)), false);
});

test('what introduces itself does so one at a time, by day, until everything is there', () => {
  let state = at();
  const days: number[] = [];
  for (let day = 1; day <= 12; day++) {
    for (let minute = 420; minute < 1320; minute += 20) {
      state = noticeUsed({ ...state, day, minuteOfDay: minute });
      const next = nextArrival(state);
      if (!next) continue;
      state = arrive(state, next);
      days.push(day);
      assert.equal(nextArrival(state), null);
    }
  }
  assert.ok(days.every(day => days.filter(one => one === day).length <= 5));
  assert.deepEqual(FEATURES.filter(id => !EARNED.includes(id) && !questsOf(state).arrived.includes(id)), []);
});

test('the morning remembers yesterday', () => {
  const evening = track(track(wake(at(4)), 'cricketWins'), 'spent', 120);
  assert.equal(isNewDay(evening), false);
  assert.equal(dayCard(evening), null);
  const morning = { ...evening, day: 5, balanceInr: evening.balanceInr + 300 };
  assert.equal(isNewDay({ ...morning, minuteOfDay: 20 }), false);
  const card = dayCard(morning)!;
  assert.deepEqual([isNewDay(morning), card.earned, card.spent, card.day], [true, 420, 120, 5]);
  const busy = dayCard({ ...track(evening, 'earned', 900), day: 5, balanceInr: evening.balanceInr - 400 })!;
  assert.deepEqual([busy.earned, busy.spent], [900, 1300], 'petrol and repairs are not counted when they are paid');
  assert.ok(card.moment);
  assert.equal(isNewDay(wake(morning)), false);
});

test('on a Sunday the morning says what the week came to, even when that is nothing', () => {
  const saturday = wake(track(at(6, 480), 'shifts'));
  const paid = (slip: number) => dayCard({ ...saturday, day: 7, salarySlips: [slip] })!.wages!;
  assert.match(paid(1200), /₹1,200/);
  assert.match(paid(0), /nothing came/);
  assert.equal(dayCard({ ...saturday, day: 8, salarySlips: [1200] })!.wages, null);
});

test('hunger and sleep go before every other instruction', () => {
  const afternoon = at(1, 1000);
  const { life } = afternoon;
  const worn = { ...life, needs: { ...life.needs, energy: 40 } };
  assert.equal(stepNow(when({ ...afternoon, health: 12 }, 'city'))!.id, 'faint');
  assert.equal(stepNow(when({ ...afternoon, life: { ...life, needs: { ...life.needs, energy: 10 } } }, 'city'))!.id, 'sleepy');
  assert.equal(stepNow(when({ ...afternoon, health: 12, life: worn, minuteOfDay: 1300 }))!.id, 'sleepy', 'the stall is shut');
  assert.equal(stepNow(when({ ...afternoon, health: 12, life: worn, stock: { ...afternoon.stock, chai_tapri: {} } }))!.id, 'sleepy', 'or sold out');
  assert.equal(stepNow(when({ ...afternoon, day: 5, health: 12 }, 'city'))!.id, 'faint', 'all week');
  assert.notEqual(stepNow(when({ ...afternoon, health: 12, minuteOfDay: 430 }))?.id, 'sleepy', 'he has just slept');
});
