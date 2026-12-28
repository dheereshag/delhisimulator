import assert from 'node:assert/strict';
import test from 'node:test';
import { JOB, POWER, SCOOTER } from './config.ts';
import {
  advanceMinutes,
  applyCollapse,
  applyMeal,
  applySleep,
  applySnooze,
  applyWork,
  buildSnapshot,
  burnPetrol,
  canCook,
  createInitialState,
  daylight,
  fillPetrol,
  formatClock,
  getAqiMeta,
  hasPower,
  loadWatts,
  payElectricity,
  kicksNeeded,
  payRent,
  rentOwed,
  unpaidBill,
} from './simulation.ts';
import type { SimState } from './types.ts';

const awake = (overrides: Partial<SimState> = {}): SimState => ({
  ...createInitialState(),
  phase: 'exploring',
  ...overrides,
});

test('formatClock handles morning, noon, evening, and wraparound', () => {
  assert.equal(formatClock(0), '12:00 AM');
  assert.equal(formatClock(420), '7:00 AM');
  assert.equal(formatClock(720), '12:00 PM');
  assert.equal(formatClock(1385), '11:05 PM');
  assert.equal(formatClock(1440 + 45), '12:45 AM');
});

test('getAqiMeta maps Delhi thresholds cleanly', () => {
  assert.equal(getAqiMeta(414).label, 'Severe');
  assert.equal(getAqiMeta(380).label, 'Very Poor');
  assert.equal(getAqiMeta(250).label, 'Poor');
  assert.equal(getAqiMeta(85).label, 'Satisfactory');
});

test('midnight starts a new day and resets the work day', () => {
  const next = advanceMinutes(awake({ minuteOfDay: 1435, workedToday: 300, arrivedAt: 545 }), 10);
  assert.equal(next.day, 2);
  assert.equal(next.minuteOfDay, 5);
  assert.equal(next.workedToday, 0);
  assert.equal(next.arrivedAt, null);
});

test('HP always falls while awake, fastest on the street and slowest in clean air', () => {
  const lost = (state: SimState): number => state.health - advanceMinutes(state, 60).health;
  const street = lost(awake({ zone: 'street' }));
  const room = lost(awake({ zone: 'room' }));
  const office = lost(awake({ zone: 'office' }));
  assert.ok(office > 0);
  assert.ok(room > office);
  assert.ok(street > room);
});

test('the purifier cleans the room, less so with the door open, and not without power', () => {
  const devices = { ...createInitialState().devices, purifierOn: true };
  const shut = advanceMinutes(awake({ devices }), 120).roomAqi;
  const open = advanceMinutes(awake({ devices: { ...devices, roomDoorOpen: true } }), 120).roomAqi;
  const cut = advanceMinutes(awake({ devices, paidUnits: 0 }), 120).roomAqi;
  assert.ok(shut < 100);
  assert.ok(open > shut && open < 300);
  assert.ok(cut > 370);
});

test('the meter runs with the load, and an unpaid bill cuts the power until it is paid', () => {
  const off = awake({ paidUnits: 1284.6 });
  assert.equal(loadWatts(off), 0);
  assert.equal(advanceMinutes(off, 60).meterUnits, off.meterUnits);

  const on = awake({ paidUnits: 1284.6, devices: { ...off.devices, fanOn: true, lightOn: true, purifierOn: true } });
  assert.equal(loadWatts(on), POWER.fanW + POWER.lightW + POWER.purifierW);
  const used = advanceMinutes(on, 600).meterUnits - on.meterUnits;
  assert.ok(Math.abs(used - 1.61) < 0.001);

  const unpaid = { ...on, paidUnits: on.meterUnits - 30 };
  assert.equal(unpaidBill(unpaid), 240);
  assert.equal(hasPower(unpaid), false);
  assert.equal(loadWatts(unpaid), 0);
  const paid = payElectricity({ ...unpaid, balanceInr: 500 });
  assert.equal(paid.balanceInr, 260);
  assert.equal(hasPower(paid), true);
});

test('sleeping at night restores HP and ends with the 7:00 alarm; by day it is a nap', () => {
  const night = applySleep(awake({ minuteOfDay: 23 * 60, health: 30 }));
  assert.equal(night.day, 2);
  assert.equal(night.minuteOfDay, 420);
  assert.equal(night.phase, 'alarm');
  assert.equal(night.alarmRinging, true);
  assert.ok(night.health > 45);

  const nap = applySleep(awake({ minuteOfDay: 14 * 60, health: 30 }));
  assert.equal(nap.minuteOfDay, 15 * 60);
  assert.equal(nap.phase, 'exploring');
});

test('snooze adds ten minutes and silences the alarm', () => {
  const snoozed = applySnooze(createInitialState());
  assert.equal(snoozed.minuteOfDay, 430);
  assert.equal(snoozed.phase, 'alarm');
  assert.equal(snoozed.alarmRinging, false);
});

test('cooking uses gas, groceries and time, and feeds him', () => {
  const start = awake({ health: 40, groceries: 1, gasPercent: 6 });
  assert.ok(canCook(start, 'dal_rice'));
  const fed = applyMeal(start, 'dal_rice');
  assert.equal(fed.minuteOfDay, start.minuteOfDay + 30);
  assert.equal(fed.gasPercent, 1);
  assert.equal(fed.groceries, 0);
  assert.ok(fed.health > 55);
  assert.equal(canCook(fed, 'dal_rice'), false);
});

test('riding burns petrol, and filling stops at the tank or the wallet', () => {
  assert.equal(burnPetrol(awake({ petrolL: 0.001 }), 5000).petrolL, 0);
  const full = fillPetrol(awake({ petrolL: 1, balanceInr: 1000 }));
  assert.equal(full.petrolL, SCOOTER.tankL);
  assert.equal(full.balanceInr, 620);
  assert.equal(fillPetrol(awake({ petrolL: 1, balanceInr: 1000 }), 1).balanceInr, 905);
  const broke = fillPetrol(awake({ petrolL: 0, balanceInr: 95 }));
  assert.equal(broke.petrolL, 1);
  assert.equal(broke.balanceInr, 0);
});

test('work pays by the minute and stops at closing time', () => {
  const done = applyWork(awake({ zone: 'office', phase: 'working', minuteOfDay: JOB.endMinute - 10, balanceInr: 0 }), 30);
  assert.equal(done.minuteOfDay, JOB.endMinute);
  assert.equal(done.workedToday, 10);
  assert.equal(done.balanceInr, 10 * JOB.wageInrPerMin);
});

test('five full work days cover the rent', () => {
  const earned = 5 * (JOB.endMinute - JOB.startMinute) * JOB.wageInrPerMin;
  assert.ok(earned + createInitialState().balanceInr > 4500 + 5 * 150);
  const paid = payRent(awake({ balanceInr: 4600, day: 5 }));
  assert.equal(paid.balanceInr, 100);
  assert.match(buildSnapshot(paid).rentNote, /due in 8 days/);
});

test('collapsing costs money, even into debt', () => {
  const after = applyCollapse(awake({ health: 0, balanceInr: 50, zone: 'street', riding: true }));
  assert.equal(after.zone, 'room');
  assert.equal(after.riding, false);
  assert.equal(after.health, 45);
  assert.equal(after.balanceInr, -250);
});

test('late rent grows daily and eventually costs him his power', () => {
  const late = awake({ day: 8, rentDueDay: 6, balanceInr: 5000 });
  assert.equal(rentOwed(late), 4900);
  assert.equal(hasPower(late), true);
  const later = { ...late, day: 9 };
  assert.equal(hasPower(later), false);
  assert.equal(hasPower(payRent({ ...later, balanceInr: 6000 })), true);
});

test('a working week is sustainable with food and clean air, but not without food', () => {
  const week = (meals: number, purifierOn: boolean): SimState => {
    const devices = { ...createInitialState().devices, purifierOn };
    let state = awake({ devices, paidUnits: 1284.6, balanceInr: 5000, groceries: 99 });
    for (let day = 0; day < 7; day++) {
      for (let i = 0; i < meals; i++) state = applyMeal(state, 'dal_rice');
      state = advanceMinutes({ ...state, zone: 'street' }, 20);
      state = advanceMinutes({ ...state, zone: 'office' }, 1080 - state.minuteOfDay);
      state = advanceMinutes({ ...state, zone: 'street' }, 20);
      state = advanceMinutes({ ...state, zone: 'room' }, 1320 - state.minuteOfDay);
      if (state.health <= 0) return state;
      state = applySleep(state);
    }
    return state;
  };
  assert.ok(week(1, true).health > 60);
  assert.equal(week(0, true).health < 30, true);
  assert.ok(week(1, true).health > week(1, false).health);
});

test('daylight is dark at night and bright at noon', () => {
  assert.equal(daylight(120), 0);
  assert.equal(daylight(720), 1);
  assert.equal(daylight(1200), 0);
  assert.ok(daylight(1065) > 0 && daylight(1065) < 1);
});

test('the scooter starts on the first kick if he is lucky, and by the tenth at worst', () => {
  assert.equal(kicksNeeded(0), 1);
  assert.equal(kicksNeeded(0.31), 2);
  assert.equal(kicksNeeded(0.9999), 10);
});
