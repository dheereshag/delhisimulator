import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceMinutes,
  applyNap,
  applySnooze,
  createInitialState,
  formatClock,
  getAqiMeta,
  getDayPhase,
} from './simulation.ts';

test('formatClock and day phase handle morning, noon, evening, and wraparound', () => {
  assert.equal(formatClock(0), '12:00 AM');
  assert.equal(formatClock(420), '7:00 AM');
  assert.equal(formatClock(720), '12:00 PM');
  assert.equal(formatClock(1385), '11:05 PM');
  assert.equal(formatClock(1440 + 45), '12:45 AM');

  assert.equal(getDayPhase(420), 'Subah');
  assert.equal(getDayPhase(780), 'Dopahar');
  assert.equal(getDayPhase(1080), 'Shaam');
  assert.equal(getDayPhase(1320), 'Raat');
});

test('advanceMinutes rolls over midnight and increments day', () => {
  const start = { ...createInitialState('Alarm'), minuteOfDay: 1435, day: 1 };
  const next = advanceMinutes(start, 10);
  assert.equal(next.day, 2);
  assert.equal(next.minuteOfDay, 5);
});

test('gully exposure raises AQI/temp and drains mood/health faster than room with fan', () => {
  const roomWithFan = {
    ...createInitialState('Wake'),
    zone: 'room' as const,
    devices: { fanOn: true, lightOn: false, roomDoorOpen: true, mainGateOpen: true },
  };
  const gully = {
    ...createInitialState('Wake'),
    zone: 'gully' as const,
  };

  const afterRoom = advanceMinutes(roomWithFan, 30);
  const afterGully = advanceMinutes(gully, 30);

  assert.ok(afterGully.aqi > afterRoom.aqi);
  assert.ok(afterGully.temperatureC > afterRoom.temperatureC);
  assert.ok(afterGully.health < afterRoom.health);
  assert.ok(afterGully.mood < afterRoom.mood);
  assert.ok(afterGully.energy < afterRoom.energy);
});

test('snooze advances 10 min, boosts energy slightly, lowers mood, and logs entry', () => {
  const initial = createInitialState('Alarm');
  const snoozed = applySnooze(initial, '10 min aur');
  assert.equal(snoozed.minuteOfDay, initial.minuteOfDay + 10);
  assert.equal(snoozed.snoozeCount, 1);
  assert.equal(snoozed.alarmRinging, false);
  assert.ok(snoozed.energy > initial.energy);
  assert.ok(snoozed.mood < initial.mood);
  assert.equal(snoozed.log[0]?.text, '10 min aur');
});

test('nap clamps vitals within 0..100 and restores energy', () => {
  const tired = { ...createInitialState('Wake'), energy: 95, hunger: 2, mood: 99 };
  const rested = applyNap(tired, 'Uth gaya');
  assert.equal(rested.minuteOfDay, tired.minuteOfDay + 25);
  assert.equal(rested.energy, 100);
  assert.equal(rested.hunger, 0);
  assert.equal(rested.mood, 100);
  assert.equal(rested.phase, 'exploring');
});

test('getAqiMeta maps Delhi thresholds cleanly', () => {
  assert.equal(getAqiMeta(380).label, 'Very Poor');
  assert.equal(getAqiMeta(414).label, 'Severe');
  assert.equal(getAqiMeta(250).label, 'Poor');
});
