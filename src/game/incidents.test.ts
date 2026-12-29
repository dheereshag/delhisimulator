import assert from 'node:assert/strict';
import test from 'node:test';
import { callAmbulance, impact, incidentMenu, resolveIncident } from './incidents.ts';
import { available, completeTask } from './jobs.ts';
import { parseSave, restoreState, toSave } from './save.ts';
import { advanceMinutes, applyWork, buyItem, createInitialState, pushDestination, qualifiesToday } from './simulation.ts';
import type { SimState } from './types.ts';

const street = (overrides: Partial<SimState> = {}): SimState => ({
  ...createInitialState(), phase: 'exploring', zone: 'street', minuteOfDay: 600, balanceInr: 2000, ...overrides,
});

function dispute(): SimState {
  const hit = impact(street({ riding: true }), 'pedestrian', 200, () => 1);
  const warning = resolveIncident(hit, 'argue');
  assert.equal(warning.incident?.stage, 'warning');
  return resolveIncident(warning, 'argue');
}

test('a bull charges on foot, with a chance of a fracture and a smashed phone', () => {
  const hit = impact(street(), 'bull', 0, () => 0);
  assert.ok(hit.brokenLeg && hit.brokenPhone);
  assert.equal(hit.brokenMirror, false);
  assert.equal(hit.health, 63);
  assert.equal(impact(hit, 'bull', 0), hit);
  assert.equal(incidentMenu(hit), null);
  const lucky = impact(street(), 'bull', 0, () => 1);
  assert.equal(lucky.brokenLeg, false);
  assert.equal(lucky.brokenPhone, false);
});

test('speed increases the fall chance and a helmet reduces damage', () => {
  const rider = street({ riding: true });
  assert.equal(impact(rider, 'crash', 140, () => 0.5).incident?.fell, false);
  const fall = impact(rider, 'crash', -220, () => 0.5);
  assert.ok(fall.incident?.fell && fall.brokenMirror);
  assert.ok(fall.health > impact({ ...rider, helmet: false }, 'crash', 220, () => 0.5).health);
});

test('the pedestrian is paid once, even if it ends the run, and Escape cannot dismiss the bill', () => {
  const hit = impact(street({ balanceInr: 50 }), 'pedestrian', 50, () => 1);
  assert.equal(resolveIncident(hit, 'cancel'), hit);
  assert.equal(resolveIncident(hit, 'leave'), hit);
  const paid = resolveIncident(hit, 'pay');
  assert.equal(paid.balanceInr, -300);
  assert.equal(resolveIncident(paid, 'pay'), paid);
  assert.equal(resolveIncident(paid, 'leave'), paid);
});

test('continued argument brings the police and adds a bribe to the medical bill', () => {
  const police = dispute();
  assert.equal(police.minuteOfDay, 620);
  assert.equal(police.incident?.stage, 'police');
  assert.equal(resolveIncident(police, 'pay'), police);
  const paid = resolveIncident(police, 'bribe');
  assert.equal(paid.balanceInr, 2000 - 850 - 900);
  assert.equal(paid.incident?.stage, 'recovery');
});

test('custody crosses midnight, docks one shift per day and survives reload', () => {
  const police = dispute();
  const jailed = resolveIncident(police, 'wait');
  assert.equal(jailed.day, 2);
  assert.equal(jailed.minuteOfDay, police.minuteOfDay);
  assert.equal(jailed.health, police.health - 12);
  assert.equal(jailed.balanceInr, police.balanceInr);
  assert.equal(jailed.pendingDeductionInr, 540);
  assert.equal(jailed.incident?.stage, 'jail');
  assert.equal(qualifiesToday(jailed), false);
  assert.equal(resolveIncident(jailed, 'leave'), jailed);
  assert.equal(applyWork({ ...jailed, zone: 'office' }, 30).workedToday, 0);
  const pos = { x: 430, y: 332 };
  const loaded = restoreState(parseSave(toSave(jailed, pos, pos))!);
  assert.deepEqual(loaded.incident, jailed.incident);
  const second = resolveIncident(loaded, 'wait');
  assert.equal(second.balanceInr, police.balanceInr);
  assert.equal(second.pendingDeductionInr, 1080);
  for (const day of [jailed, second]) {
    assert.equal(resolveIncident(day, 'bribe').balanceInr, day.balanceInr - 850 - 900);
  }
});

test('ambulance, overnight treatment, medication and repairs each have distinct costs', () => {
  const fall = impact(street({ riding: true, minuteOfDay: 1390 }), 'crash', 200, () => 0);
  assert.equal(callAmbulance(fall), fall);
  const arrived = callAmbulance(resolveIncident({ ...fall, riding: false }, 'leave'));
  assert.equal(arrived.balanceInr, 1750);
  assert.equal(arrived.minuteOfDay, 1420);
  const cast = buyItem(arrived, 'clinic', 'cast');
  assert.equal(cast.day, 2);
  assert.equal(cast.stock.clinic.cast, 1);
  assert.equal(cast.balanceInr, 1150);
  assert.ok(!cast.brokenLeg && cast.brokenMirror && cast.brokenPhone);
  assert.equal(buyItem(cast, 'clinic', 'cast'), cast);
  const day = advanceMinutes(cast, 480 - cast.minuteOfDay);
  const meds = buyItem(day, 'clinic', 'medicine');
  assert.ok(meds.health > day.health);
  assert.equal(buyItem(meds, 'mobile_shop', 'delivery'), meds);
  const fixed = buyItem(buyItem(meds, 'mobile_shop', 'screen'), 'mechanic', 'mirror');
  assert.equal(fixed.balanceInr, 1150 - 65 - 450 - 180);
  assert.ok(!fixed.brokenMirror && !fixed.brokenPhone);
  assert.equal(buyItem(fixed, 'mechanic', 'mirror'), fixed);
});

test('meeting choices accrue wages plus one bonus and the fallback requires no phone', () => {
  const office = street({ zone: 'office', outfit: 'formal', arrivedAt: 548 });
  const done = completeTask(office, 'pitch');
  assert.equal(done.workedToday, 45);
  assert.equal(done.balanceInr, office.balanceInr);
  assert.equal(done.monthPay, 350);
  assert.equal(completeTask(done, 'notes'), done);
  assert.equal(available({ ...office, brokenPhone: true }, 'pitch'), false);
  assert.equal(completeTask({ ...office, brokenPhone: true }, 'notes').monthPay, 140);
  assert.equal(available({ ...office, minuteOfDay: 1070 }, 'notes'), false);
});

test('daily errands work at zero cash but cannot reverse game over', () => {
  const broke = street({ brokenPhone: true, balanceInr: -500 });
  assert.equal(available(broke, 'orders'), false);
  assert.equal(completeTask(broke, 'crates'), broke);
  const paid = completeTask({ ...broke, balanceInr: 0 }, 'crates');
  assert.equal(paid.balanceInr, 160);
  assert.equal(completeTask(paid, 'crates'), paid);
  assert.equal(available({ ...broke, brokenLeg: true }, 'crates'), false);
  assert.equal(available(advanceMinutes({ ...paid, health: 100, phase: 'sleeping' }, 1440), 'crates'), true);
});

test('the lockup health penalty lasts through rest until medication is purchased', () => {
  const released = resolveIncident(resolveIncident(resolveIncident(dispute(), 'wait'), 'bribe'), 'leave');
  const broke = { ...released, balanceInr: 0 };
  assert.equal(buyItem(broke, 'clinic', 'medicine'), broke);
  const paid = completeTask(broke, 'crates');
  assert.equal(paid.balanceInr, 160);
  assert.equal(paid.pendingDeductionInr, 540);
  const rested = advanceMinutes({ ...paid, phase: 'sleeping', health: 88 }, 60);
  assert.equal(rested.health, 88);
  assert.ok(rested.needsMedicine);
  const treated = buyItem({ ...rested, phase: 'exploring' }, 'clinic', 'medicine');
  assert.equal(treated.needsMedicine, false);
  assert.equal(treated.health, 100);
});

test('weekend detention withholds only the Saturday and Monday portions of shifts', () => {
  const sunday = resolveIncident({ ...dispute(), day: 6 }, 'wait');
  assert.equal(sunday.pendingDeductionInr, 1080 - 620);
  const monday = resolveIncident(sunday, 'wait');
  assert.equal(monday.pendingDeductionInr, 540);
  assert.equal(monday.balanceInr, sunday.balanceInr);
  assert.equal(available(street({ day: 7, zone: 'office' }), 'notes'), false);
});

test('a custody job pays once for each day served without creating salary slips', () => {
  const police = dispute();
  assert.equal(resolveIncident(police, 'binding'), police);
  const jailed = resolveIncident(police, 'wait');
  for (const [id, pay] of [['packing', 110], ['kitchen', 180], ['binding', 250]] as const) {
    const paid = resolveIncident(jailed, id);
    assert.equal(paid.day, jailed.day + 1);
    assert.equal(paid.balanceInr, jailed.balanceInr + pay);
    assert.equal(paid.pendingDeductionInr, jailed.pendingDeductionInr + 540);
    assert.equal(paid.monthPay, 0);
  }
});

test('a damaged scooter needs a belt to run, while lights and mirrors can wait', () => {
  const hit = impact(street({ riding: true }), 'crash', 220, () => 0);
  assert.ok(hit.brokenBelt && hit.brokenLamp && hit.brokenMirror);
  assert.equal(hit.balanceInr, 2000);
  const parked = resolveIncident({ ...hit, riding: false, brokenLeg: false }, 'leave');
  const pos = { x: 884, y: 318 };
  const loaded = restoreState(parseSave(toSave(parked, pos, pos))!);
  assert.equal(pushDestination(loaded), 'mechanic');
  const belted = buyItem(loaded, 'mechanic', 'belt');
  assert.equal(belted.balanceInr, 1350);
  assert.equal(belted.stock.mechanic.belt, 0);
  assert.equal(pushDestination(belted), null);
  assert.equal(pushDestination({ ...belted, petrolL: 0 }), 'petrol_pump');
  assert.equal(belted.brokenLamp, true);
  const lit = buyItem(belted, 'mechanic', 'lamp');
  assert.equal(lit.balanceInr, 1090);
  assert.ok(!lit.brokenLamp && lit.brokenMirror);
});
