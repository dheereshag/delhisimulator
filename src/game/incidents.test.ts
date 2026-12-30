import assert from 'node:assert/strict';
import test from 'node:test';
import { JOB, SHOP_ITEMS } from './config.ts';
import { AMBULANCE, callAmbulance, HOSPITAL, impact, incidentMenu, knockOf, lucky, resolveIncident } from './incidents.ts';
import { available, completeTask } from './jobs.ts';
import { likedBy } from './life/missions.ts';
import { PAGES, rescuer, TEA } from './lockup.ts';
import { parseSave, restoreState, toSave } from './save.ts';
import { advanceMinutes, applyWork, buyItem, createInitialState, pushDestination, qualifiesToday } from './simulation.ts';
import type { SimState } from './types.ts';

const street = (overrides: Partial<SimState> = {}): SimState => ({
  ...createInitialState(), phase: 'exploring', zone: 'street', minuteOfDay: 600, balanceInr: 2000, ...overrides,
});

const priceOf = (id: keyof typeof SHOP_ITEMS): number => SHOP_ITEMS[id].priceInr;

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

test('a harder crash hurts more, and the good helmet takes half of it', () => {
  const rider = street({ riding: true });
  const [slow, fast] = [220, 390].map(speed => impact(rider, 'crash', speed, () => 0.5).incident!.damage);
  assert.ok(fast > slow);
  const visor = { ...rider, life: { ...rider.life, flat: { ...rider.life.flat, owned: ['helmet'] } } };
  assert.ok(Math.abs(impact(visor, 'crash', 390, () => 0.5).incident!.damage - fast / 2) <= 1);
  assert.deepEqual([30, 80, 180, 300].map(knockOf), ['graze', 'bump', 'thump', 'fall']);
});

test('the pedestrian is paid once, never more than he has, and Escape cannot dismiss the bill', () => {
  const hit = impact(street({ balanceInr: 50 }), 'pedestrian', 50, () => 1);
  assert.equal(resolveIncident(hit, 'cancel'), hit);
  assert.equal(resolveIncident(hit, 'leave'), hit);
  const paid = resolveIncident(hit, 'pay');
  assert.equal(paid.balanceInr, 0);
  assert.equal(resolveIncident(paid, 'pay'), paid);
  assert.equal(resolveIncident(paid, 'leave').incident, null);
});

test('continued argument brings the police, and tea on the spot costs more than the medical bill', () => {
  const police = dispute();
  assert.equal(police.minuteOfDay, 620);
  assert.equal(police.incident?.stage, 'police');
  assert.equal(resolveIncident(police, 'pay'), police);
  const paid = resolveIncident(police, 'tea');
  assert.equal(paid.balanceInr, 2000 - HOSPITAL.fast - TEA);
  assert.equal(paid.incident?.stage, 'recovery');
  const broke = { ...police, balanceInr: HOSPITAL.fast + TEA - 1 };
  assert.equal(resolveIncident(broke, 'tea'), broke);
});

const inside = (overrides: Partial<SimState> = {}): SimState => resolveIncident({ ...dispute(), ...overrides }, 'station');
const freed = (state: SimState): SimState => resolveIncident(state, 'leave');

/** Tries every tray, so that each page costs the short time or the long one. */
function typed(state: SimState, tray: string): SimState {
  return Array.from({ length: PAGES }).reduce<SimState>(now => resolveIncident(now, tray), resolveIncident(state, 'type'));
}

test('nobody has to buy tea: a man with 130 is out on the same day, in good health and with money left', () => {
  const poor = inside({ balanceInr: 130, health: 12 });
  assert.ok(poor.health >= 40, 'a doctor looks at everybody');
  assert.equal(incidentMenu(poor)!.options.find(({ id }) => id === 'tea')!.disabled, true);
  assert.equal(freed(poor), poor, 'the door is shut until one way out is taken');
  const waited = resolveIncident(poor, 'magistrate');
  assert.equal(waited.day, poor.day);
  assert.equal(waited.balanceInr, 90);
  const worked = typed(poor, 'lost');
  assert.equal(worked.day, poor.day);
  assert.equal(worked.balanceInr, 130);
  for (const out of [waited, worked]) {
    assert.ok(out.health >= 40);
    assert.equal(incidentMenu(out)!.options.length, 1);
    assert.equal(freed(out).incident, null);
  }
});

test('a night on the bench crosses midnight, docks the shift that he misses and survives a reload', () => {
  const evening = inside({ minuteOfDay: 1200 });
  const morning = resolveIncident(evening, 'magistrate');
  assert.equal(morning.day, evening.day + 1);
  assert.equal(morning.incident?.days, 1);
  assert.ok(morning.needsMedicine && morning.health >= evening.health - 6);
  assert.equal(morning.balanceInr, evening.balanceInr - HOSPITAL.fast / 2);
  const all = resolveIncident(inside({ minuteOfDay: 545 }), 'magistrate');
  assert.equal(all.pendingDeductionInr, (620 - 545) * JOB.outsidePenaltyInr);
  const pos = { x: 430, y: 332 };
  const halfway = resolveIncident(resolveIncident(evening, 'type'), 'lost');
  const loaded = restoreState(parseSave(toSave(halfway, pos, pos))!);
  assert.deepEqual(loaded.incident, halfway.incident);
  const { entered: _e, typed: _t, typing: _y, out: _o, by: _b, ...old } = evening.incident!;
  const older = restoreState(parseSave({ ...toSave(evening, pos, pos), incident: old } as never)!);
  assert.equal(freed(resolveIncident(older, 'magistrate')).incident, null, 'somebody who was in there before there were ways out');
});

test('somebody who owes him comes once a month, and lays out what he is short of', () => {
  const alone = inside({ balanceInr: 100 });
  assert.equal(resolveIncident(alone, 'friend'), alone);
  const known = likedBy(alone, 'savitri', 60);
  const out = resolveIncident(known, 'friend');
  assert.equal(out.balanceInr, 0);
  assert.equal(out.minuteOfDay, known.minuteOfDay + 45);
  assert.equal(rescuer(out), undefined);
  assert.ok(rescuer({ ...out, day: out.day + 28 }));
});

test('tea is quick and dearer every time, and the register is slower for whoever files carelessly', () => {
  const first = resolveIncident(inside(), 'tea');
  assert.equal(first.balanceInr, 2000 - HOSPITAL.fast - TEA);
  const again = { ...dispute(), life: first.life, balanceInr: 5000 };
  assert.ok(5000 - resolveIncident(again, 'tea').balanceInr > HOSPITAL.fast + TEA);
  const times = ['lost', 'noise', 'elsewhere'].map(tray => typed(inside(), tray).minuteOfDay);
  assert.ok(times.every(at => at > 635 + PAGES * 40 && at <= 635 + PAGES * 80));
});

test('ambulance, overnight treatment, medication and repairs each have distinct costs', () => {
  const fall = impact(street({ riding: true, minuteOfDay: 1390 }), 'crash', 200, () => 0);
  assert.equal(callAmbulance(fall), fall);
  const arrived = callAmbulance(resolveIncident({ ...fall, riding: false }, 'leave'));
  assert.equal(arrived.balanceInr, 2000 - AMBULANCE);
  assert.equal(arrived.minuteOfDay, 1420);
  const cast = buyItem(arrived, 'clinic', 'cast');
  assert.equal(cast.day, 2);
  assert.equal(cast.stock.clinic.cast, 1);
  assert.equal(cast.balanceInr, arrived.balanceInr - priceOf('cast'));
  assert.ok(!cast.brokenLeg && cast.brokenMirror && cast.brokenPhone);
  assert.equal(buyItem(cast, 'clinic', 'cast'), cast);
  const day = advanceMinutes(cast, 480 - cast.minuteOfDay);
  const meds = buyItem(day, 'clinic', 'medicine');
  assert.ok(meds.health > day.health);
  assert.equal(buyItem(meds, 'mobile_shop', 'delivery'), meds);
  const fixed = buyItem(buyItem(meds, 'mobile_shop', 'screen'), 'mechanic', 'mirror');
  assert.equal(fixed.balanceInr, cast.balanceInr - priceOf('medicine') - priceOf('screen') - priceOf('mirror'));
  assert.ok(!fixed.brokenMirror && !fixed.brokenPhone);
  assert.equal(buyItem(fixed, 'mechanic', 'mirror'), fixed);
});

test('meeting choices accrue wages plus one bonus and the fallback requires no phone', () => {
  const office = street({ zone: 'office', outfit: 'formal', arrivedAt: 548 });
  const done = completeTask(office, 'pitch');
  assert.equal(done.workedToday, 45);
  assert.equal(done.balanceInr, office.balanceInr);
  assert.equal(done.monthPay, Math.round(45 * JOB.wageInrPerMin) + 110);
  assert.equal(completeTask(done, 'notes'), done);
  assert.equal(available({ ...office, brokenPhone: true }, 'pitch'), false);
  assert.equal(completeTask({ ...office, brokenPhone: true }, 'notes').monthPay, Math.round(30 * JOB.wageInrPerMin) + 35);
  assert.equal(available({ ...office, minuteOfDay: 1070 }, 'notes'), false);
});

test('daily errands work at zero cash but cannot reverse game over', () => {
  const broke = street({ brokenPhone: true, balanceInr: -500 });
  assert.equal(available(broke, 'orders'), false);
  assert.equal(completeTask(broke, 'crates'), broke);
  const paid = completeTask({ ...broke, balanceInr: 0 }, 'crates');
  assert.equal(paid.balanceInr, 80);
  assert.equal(completeTask(paid, 'crates'), paid);
  assert.equal(available({ ...broke, brokenLeg: true }, 'crates'), false);
  assert.equal(available(advanceMinutes({ ...paid, health: 100, phase: 'sleeping' }, 1440), 'crates'), true);
});

test('the cough from the bench lasts through rest until medication is purchased', () => {
  const released = freed(resolveIncident(inside({ minuteOfDay: 1200 }), 'magistrate'));
  const broke = { ...released, balanceInr: 0 };
  assert.equal(buyItem(broke, 'clinic', 'medicine'), broke);
  const paid = completeTask(broke, 'crates');
  assert.equal(paid.balanceInr, 80);
  const rested = advanceMinutes({ ...paid, phase: 'sleeping', health: 88 }, 60);
  assert.equal(rested.health, 88);
  assert.ok(rested.needsMedicine);
  const treated = buyItem({ ...rested, phase: 'exploring' }, 'clinic', 'medicine');
  assert.equal(treated.needsMedicine, false);
  assert.equal(treated.health, 100);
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
  assert.equal(belted.balanceInr, 2000 - priceOf('belt'));
  assert.equal(belted.stock.mechanic.belt, 0);
  assert.equal(pushDestination(belted), null);
  assert.equal(pushDestination({ ...belted, petrolL: 0 }), 'petrol_pump');
  assert.equal(belted.brokenLamp, true);
  const lit = buyItem(belted, 'mechanic', 'lamp');
  assert.equal(lit.balanceInr, belted.balanceInr - priceOf('lamp'));
  assert.ok(!lit.brokenLamp && lit.brokenMirror);
});

test('in the first week an X-ray is a round sum, and no two people say the same', () => {
  const hit = (state: SimState): SimState => lucky(state, impact(state, 'pedestrian', 300, () => 1));
  const first = hit(street({ riding: true, day: 6 }));
  assert.equal(first.incident!.hospitalBill, 100);
  assert.equal(hit(street({ riding: true, day: 8 })).incident!.hospitalBill, HOSPITAL.fast);
  const second = hit({ ...first, riding: true, incident: null });
  assert.notEqual(incidentMenu(first)!.title, incidentMenu(second)!.title);
});
