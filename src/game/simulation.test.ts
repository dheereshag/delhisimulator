import assert from 'node:assert/strict';
import test from 'node:test';
import { parseSave, restoreState, toSave } from './save.ts';
import { HEALTH, JOB, KMH, MONTH, POLICE, POWER, RENT, SCOOTER, SPEED, WORLD_WIDTH } from './config.ts';
import {
  advanceMinutes,
  applyCollapse,
  applyMeal,
  applySleep,
  applySnooze,
  applyWork,
  buildSnapshot,
  burnPetrol,
  buyItem,
  dailyStock,
  qualifiesToday,
  serviceScooter,
  takeTime,
  canCook,
  createInitialState,
  daylight,
  fillPetrol,
  formatClock,
  getAqiMeta,
  hasPower,
  loadWatts,
  payBribe,
  payChallan,
  payElectricity,
  kicksNeeded,
  paidAhead,
  payRent,
  recordRedLight,
  rentOwed,
  unpaidBill,
  weakness,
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

test('work accrues by the minute and stops at closing time', () => {
  const done = applyWork(awake({ zone: 'office', phase: 'working', minuteOfDay: JOB.endMinute - 10, balanceInr: 0 }), 30);
  assert.equal(done.minuteOfDay, JOB.endMinute);
  assert.equal(done.workedToday, 10);
  assert.equal(done.balanceInr, 0);
  assert.equal(done.monthPay, Math.round(10 * JOB.wageInrPerMin));
});

test('first rent comes due after payday and renews every 30 days', () => {
  const start = createInitialState();
  assert.equal(start.balanceInr, 6000);
  assert.equal(start.rentDueDay, 31);
  const paid = payRent(awake({ balanceInr: 4600, day: 31 }));
  assert.equal(paid.balanceInr, 100);
  assert.equal(paid.rentDueDay, 61);
  assert.match(buildSnapshot(paid).rentNote, /due in 30 days/);
});

test('a collapse costs what he has, up to the fee, and never ends the run', () => {
  const after = applyCollapse(awake({ health: 0, balanceInr: 50, zone: 'street', riding: true }));
  assert.equal(after.zone, 'room');
  assert.equal(after.riding, false);
  assert.equal(after.health, HEALTH.collapseRecovery);
  assert.equal(after.balanceInr, 0);
  assert.equal(applyCollapse(awake({ health: 0, balanceInr: 5000 })).balanceInr, 5000 - HEALTH.collapseFeeInr);
});

test('late rent grows daily and eventually costs him his power', () => {
  const late = awake({ day: 8, rentDueDay: 6, balanceInr: 5000 });
  assert.equal(rentOwed(late), 4500 + 2 * RENT.lateFeePerDayInr);
  assert.equal(rentOwed({ ...late, day: 90 }), 4500 + RENT.lateDaysMost * RENT.lateFeePerDayInr);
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
  assert.ok(week(0, true).health < week(1, true).health - 30);
  assert.ok(week(1, true).health > week(1, false).health);
});

test('daylight is dark at night and bright at noon', () => {
  assert.equal(daylight(120), 0);
  assert.equal(daylight(720), 1);
  assert.equal(daylight(1200), 0);
  assert.ok(daylight(1065) > 0 && daylight(1065) < 1);
});

test('the scooter starts on the first kick if he is lucky, and by the third at worst', () => {
  assert.equal(kicksNeeded(0), 1);
  assert.equal(kicksNeeded(0.46), 2);
  assert.equal(kicksNeeded(0.9999), 3);
});

test('traffic moves at real speeds next to someone walking', () => {
  assert.ok(SPEED.pushScooter < SPEED.walk);
  assert.ok(SPEED.auto[0] >= SPEED.walk * 4);
  assert.ok(SPEED.car[1] <= 40); // it is still Delhi
  assert.ok(WORLD_WIDTH / (SPEED.walk * KMH) < 45); // seconds to walk the whole street
});

test('a camera fine can arrive after midnight and is only collected once', () => {
  const rider = awake({ minuteOfDay: 1430, riding: true, balanceInr: 900 });
  assert.equal(recordRedLight(rider, 0.99), rider);
  const walking = { ...rider, riding: false };
  assert.equal(recordRedLight(walking, 0), walking);
  const caught = recordRedLight(rider, 0);
  const point = { x: 390, y: 330 };
  const parked = toSave({ ...caught, riding: false }, point, point);
  const waiting = advanceMinutes(restoreState(parseSave(parked)!), POLICE.deliveryMinutes - 1);
  assert.equal(waiting.balanceInr, 900);
  const fined = advanceMinutes(waiting, 1);
  assert.equal(fined.balanceInr, 900 - POLICE.redLightInr);
  assert.equal(fined.cameraFines, 1);
  assert.equal(advanceMinutes(fined, 60).cameraFines, 1);
  assert.deepEqual(fined.cameraDue, []);
});

test('a fine takes what is there, and payday comes all the same', () => {
  const rider = awake({
    day: 6, minuteOfDay: 1440 - POLICE.deliveryMinutes, riding: true,
    balanceInr: POLICE.redLightInr - 1, monthPay: 600,
  });
  const end = advanceMinutes(recordRedLight(rider, 0), 60);
  assert.equal(end.balanceInr, 600);
  assert.equal(end.cameraFines, 1);
});

test('an official receipt clears pending camera fines and protects the rider until midnight', () => {
  const rider = awake({ balanceInr: 3000, minuteOfDay: 1435, riding: true });
  const paid = payChallan(recordRedLight(rider, 0));
  assert.deepEqual(paid.cameraDue, []);
  assert.equal(payChallan(paid), paid);
  assert.equal(recordRedLight(paid, 0), paid);
  const tomorrow = advanceMinutes(paid, 5);
  assert.equal(recordRedLight(tomorrow, 0).cameraDue.length, 1);
  assert.equal(recordRedLight(payBribe(rider), 0).cameraDue.length, 1);
});

test('helmet enforcement at a crossing offers two ways to pay', () => {
  const rider = awake({ balanceInr: 340, day: 3, riding: true, helmet: false });
  assert.equal(payBribe(rider).balanceInr, 340 - POLICE.bribeInr);
  assert.equal(payBribe(rider).challanDay, 0);
  assert.equal(payChallan(rider).balanceInr, 0);
  assert.equal(payChallan(rider).challanDay, 3);
});

test('groceries are finite per shop, unavailable at tea stalls and replenished overnight', () => {
  const start = awake({ minuteOfDay: 480, groceries: 0 });
  assert.equal(applyMeal(start, 'dal_rice'), start);
  assert.equal(buyItem(start, 'chai_tapri', 'groceries'), start);
  const bought = buyItem(start, 'general_store', 'groceries');
  assert.equal(bought.groceries, 2);
  assert.equal(bought.balanceInr, start.balanceInr - 70);
  assert.equal(bought.stock.general_store.groceries, 1);
  assert.equal(bought.stock.sabzi.groceries, 1);
  const last = buyItem(bought, 'general_store', 'groceries');
  assert.equal(last.stock.general_store.groceries, 0);
  assert.equal(buyItem(last, 'general_store', 'groceries'), last);
  assert.equal(applyMeal(bought, 'dal_rice').groceries, 1);
  assert.deepEqual(advanceMinutes(bought, 1440 - bought.minuteOfDay).stock, dailyStock(2));
});

test('there is something to eat near home on every day', () => {
  for (let day = 1; day < 40; day++) {
    const { general_store: shop, chai_tapri: stall } = dailyStock(day);
    assert.ok(shop.groceries > 0 && shop.samosa > 1 && stall.samosa > 3 && stall.tea > 7, `day ${day}`);
  }
});

test('hunger weakens slowly at the end, so that a careless day hurts and does not finish him', () => {
  const lost = (health: number): number => health - advanceMinutes(awake({ health, minuteOfDay: 600 }), 60).health;
  assert.ok(lost(90) > 1.6 * lost(20));
  assert.ok(lost(20) > 0);
  assert.equal(weakness(HEALTH.savesBelow), 1);
});

test('two quick presses do not pay two months', () => {
  const paid = payRent(awake({ balanceInr: 20_000, day: 31 }));
  assert.ok(paidAhead(paid));
  assert.equal(payRent(paid), paid);
  const late = payRent(awake({ balanceInr: 20_000, day: 31 + RENT.lateDaysMost }));
  assert.equal(payRent(late), late, 'nor when the first was late');
  assert.ok(!paidAhead({ ...paid, day: paid.rentDueDay - RENT.earlyDays }), 'two weeks before the day she takes it');
});

test('shops enforce hours, affordability, appointments and service time', () => {
  const closed = awake({ minuteOfDay: 479 });
  assert.equal(buyItem(closed, 'tailor', 'pressing'), closed);
  const poor = awake({ minuteOfDay: 480, balanceInr: 5 });
  assert.equal(buyItem(poor, 'salon', 'haircut'), poor);
  const start = awake({ minuteOfDay: 480, health: 30 });
  assert.equal(buyItem(start, 'tailor', 'pressing').outfit, 'formal');
  assert.equal(buyItem(start, 'salon', 'haircut').mood, 'happy');
  const visit = buyItem(start, 'clinic', 'checkup');
  assert.ok(visit.health > 60);
  assert.equal(visit.minuteOfDay, 505);
  const delivery = buyItem(start, 'mobile_shop', 'delivery');
  assert.equal(delivery.groceries, start.groceries + 2);
  assert.equal(buyItem(delivery, 'mobile_shop', 'delivery'), delivery);
});

test('XP95 is billed independently and the pump cannot sell beyond its daily allocation', () => {
  const start = awake({ balanceInr: 1000, petrolL: 0 });
  const premium = fillPetrol(start, 5, 'XP95');
  assert.equal(premium.petrolL, 3);
  assert.equal(premium.balanceInr, 691);
  assert.equal(fillPetrol(premium, 1, 'XP95'), premium);
  assert.equal(fillPetrol(premium, 1).balanceInr, 596);
  assert.equal(advanceMinutes({ ...premium, minuteOfDay: 1439 }, 1).fuelStock.XP95, 3);
});

test('service consumes time and money and restores mileage and starting reliability', () => {
  const worn = awake({ wear: 95 });
  const fresh = serviceScooter(worn);
  assert.equal(fresh.wear, 0);
  assert.equal(fresh.balanceInr, worn.balanceInr - SCOOTER.serviceInr);
  assert.equal(fresh.minuteOfDay, worn.minuteOfDay + SCOOTER.serviceMinutes);
  assert.equal(serviceScooter(fresh), fresh);
  assert.ok(kicksNeeded(0.25, worn.wear) > kicksNeeded(0.25, fresh.wear));
  assert.ok(burnPetrol(worn, 1000).petrolL < burnPetrol(fresh, 1000).petrolL);
  assert.equal(burnPetrol(worn, 10000).wear, 100);
});

test('only time away after arrival during the shift reduces pay, including time shopping', () => {
  const before = awake({ zone: 'street', minuteOfDay: 560 });
  assert.equal(advanceMinutes(before, 10).outsideMinutes, 0);
  const atWork = applyWork({ ...before, zone: 'office', arrivedAt: 560 }, 480);
  assert.ok(qualifiesToday(atWork));
  const away = buyItem({ ...atWork, zone: 'street' }, 'general_store', 'groceries');
  assert.equal(away.balanceInr, atWork.balanceInr - 70);
  assert.equal(away.outsideMinutes, 3);
  assert.equal(away.pendingDeductionInr, 3 * JOB.outsidePenaltyInr);
  assert.equal(qualifiesToday(away), false);
  assert.equal(advanceMinutes({ ...away, zone: 'office' }, 5).outsideMinutes, 3);
  assert.equal(advanceMinutes(away, 80).outsideMinutes, 40);
  assert.equal(applyWork(away, 5), away);
});

test('the final shift counts toward the weekly appraisal and the bonus accrues once', () => {
  const end = awake({ day: 6, goodDays: 4, workedToday: 480, arrivedAt: 570, minuteOfDay: 1439 });
  const paid = advanceMinutes(end, 1);
  assert.equal(paid.lastBonus, JOB.bonusInr);
  assert.equal(paid.goodDays, 0);
  assert.equal(paid.monthPay, 0);
  assert.equal(paid.balanceInr, end.balanceInr + JOB.bonusInr);
  assert.equal(advanceMinutes(paid, 1440).balanceInr, paid.balanceInr);
  for (const miss of [{ arrivedAt: 571 }, { workedToday: 479 }, { outsideMinutes: 1 }]) {
    assert.equal(advanceMinutes({ ...end, ...miss }, 1).lastBonus, 0);
  }
});

test('53 minutes outside leave cash untouched and only reduce future wages', () => {
  const start = awake({ zone: 'street', arrivedAt: 509, minuteOfDay: 540 });
  const away = advanceMinutes(start, 53);
  assert.equal(away.balanceInr, start.balanceInr);
  assert.equal(away.pendingDeductionInr, 53 * JOB.outsidePenaltyInr);
  const back = applyWork({ ...away, zone: 'office' }, 15);
  assert.equal(back.balanceInr, start.balanceInr);
  assert.equal(back.pendingDeductionInr, 53 * JOB.outsidePenaltyInr);
  const worked = applyWork(back, 30);
  assert.equal(worked.balanceInr, start.balanceInr);
  const paid = advanceMinutes({ ...worked, day: 6, minuteOfDay: 1439 }, 1);
  assert.equal(paid.balanceInr, start.balanceInr + Math.round(worked.monthPay - 53 * JOB.outsidePenaltyInr));
  assert.equal(paid.pendingDeductionInr, 0);
});

test('sleep before arrival docks only shift minutes from future salary', () => {
  const start = awake({ minuteOfDay: 525 });
  const nap = applySleep(start);
  assert.equal(nap.pendingDeductionInr, 45 * JOB.outsidePenaltyInr);
  assert.equal(nap.balanceInr, start.balanceInr);
  const back = applyWork({ ...nap, zone: 'office' }, 60);
  assert.equal(back.balanceInr, start.balanceInr);
  assert.equal(back.pendingDeductionInr, 45 * JOB.outsidePenaltyInr);
  assert.equal(applySnooze(awake({ minuteOfDay: 535 })).pendingDeductionInr, 5 * JOB.outsidePenaltyInr);
  assert.equal(applySleep(awake({ minuteOfDay: 1070, arrivedAt: 550 })).pendingDeductionInr, 10 * JOB.outsidePenaltyInr);
});

test('Sunday exempts naps, snoozes and absences and has no paid shift', () => {
  const sunday = awake({ day: 7, minuteOfDay: 600, pendingDeductionInr: 25 });
  assert.equal(applySleep(sunday).pendingDeductionInr, 25);
  assert.equal(applySnooze({ ...sunday, day: 14, arrivedAt: 555 }).pendingDeductionInr, 25);
  const office = { ...sunday, zone: 'office' as const };
  assert.equal(applyWork(office, 60), office);
  assert.equal(advanceMinutes(office, 1).arrivedAt, null);
});

test('half a rupee off his wages does not keep a game from being saved', () => {
  const spot = { x: 100, y: 100 };
  assert.equal(parseSave(toSave({ ...createInitialState(), pendingDeductionInr: 12.5 }, spot, spot))?.pendingDeductionInr, 12.5);
});

test('a fine that arrives while he is being served cannot turn what he bought into the end of the run', () => {
  const due = [awake().minuteOfDay + 5];
  const served = serviceScooter(awake({ wear: 95, balanceInr: SCOOTER.serviceInr + 40, cameraDue: due }));
  const seen = buyItem(awake({ balanceInr: 200, cameraDue: due, stock: dailyStock(1) }), 'clinic', 'checkup');
  assert.deepEqual([served.balanceInr, seen.balanceInr], [0, 0]);
  assert.deepEqual([served.cameraDue, seen.cameraDue], [[], []]);
});

test('a broken leg is mended for whatever he has', () => {
  const healed = buyItem(awake({ brokenLeg: true, balanceInr: 50, stock: dailyStock(1) }), 'clinic', 'cast');
  assert.equal(healed.brokenLeg, false);
  assert.equal(healed.balanceInr, 0);
});

test('time that costs money is paid for first, and what it earns comes afterwards', () => {
  const start = awake({ balanceInr: 100, cameraDue: [awake().minuteOfDay + 5] });
  const spent = takeTime(start, 20, { cash: -80, fun: 4 });
  assert.equal(spent.balanceInr, 0);
  assert.equal(spent.life.stats.spent, 80);
  const earned = takeTime(start, 20, { cash: 60 });
  assert.equal(earned.balanceInr, 60);
  assert.equal(earned.minuteOfDay, start.minuteOfDay + 20);
});
